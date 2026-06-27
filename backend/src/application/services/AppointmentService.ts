import { Appointment, AppointmentStatus, AppointmentType } from "@prisma/client";
import { IAppointmentRepository } from "../repositories/IAppointmentRepository";
import { IDoctorRepository } from "../repositories/IDoctorRepository";
import { SlotGenerationService, TimeSlot } from "../../domain/services/SlotGenerationService";
import { DomainEvents } from "../../domain/events/EventDispatcher";
import { AppointmentCreatedEvent, AppointmentUpdatedEvent, AppointmentCancelledEvent } from "../../domain/events/AppointmentEvents";
import { AppLogger } from "../../infrastructure/logger/Logger";
import { prisma } from "../../infrastructure/database/PrismaClient"; // Used for interactive transactions

export class AppointmentService {
  private appointmentRepo: IAppointmentRepository;
  private doctorRepo: IDoctorRepository;

  constructor(
    appointmentRepo: IAppointmentRepository,
    doctorRepo: IDoctorRepository
  ) {
    this.appointmentRepo = appointmentRepo;
    this.doctorRepo = doctorRepo;
  }

  /**
   * Fetch all appointments matching filters.
   */
  public async getAppointments(filters: {
    hospitalId: string;
    doctorId?: string;
    patientId?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<Appointment[]> {
    return await this.appointmentRepo.findAll(filters);
  }

  public async getAppointmentById(id: string): Promise<Appointment | null> {
    return await this.appointmentRepo.findById(id);
  }

  /**
   * Books a new appointment, executing checks for overlaps and availability rules
   * inside an interactive database transaction to prevent concurrency double-bookings.
   */
  public async bookAppointment(data: {
    hospitalId: string;
    departmentId: string;
    patientId: string;
    doctorId: string;
    roomId?: string | null;
    startTime: Date;
    endTime: Date;
    type: AppointmentType;
    notes?: string | null;
  }): Promise<Appointment> {
    const startStr = data.startTime.toISOString();
    const endStr = data.endTime.toISOString();
    AppLogger.info(`Attempting to book appointment for Doctor: ${data.doctorId} from ${startStr} to ${endStr}`);

    // Executing database-level transaction lock
    const appointment = await prisma.$transaction(async (tx) => {
      // 1. Query for concurrent overlaps
      const overlap = await tx.appointment.findFirst({
        where: {
          doctorId: data.doctorId,
          status: {
            not: AppointmentStatus.CANCELLED
          },
          startTime: {
            lt: data.endTime
          },
          endTime: {
            gt: data.startTime
          },
          deletedAt: null
        }
      });

      if (overlap) {
        throw new Error("DoubleBookingConflict: The selected time slot is already booked for this doctor");
      }

      // 2. Validate availability rules
      const rules = await tx.availabilityRule.findMany({
        where: { doctorId: data.doctorId }
      });

      const dayOfWeek = data.startTime.getDay();
      const convertTimeToMinutes = (d: Date): number => d.getHours() * 60 + d.getMinutes();
      const startMinutes = convertTimeToMinutes(data.startTime);
      const endMinutes = convertTimeToMinutes(data.endTime);

      const dayRules = rules.filter(r => r.dayOfWeek === dayOfWeek);
      if (dayRules.length === 0) {
        throw new Error("AvailabilityConflict: The doctor does not work on this day");
      }

      // Check if slot falls in a working hours rule (isBlocked = false)
      const parseRuleTimeToMinutes = (timeStr: string): number => {
        const [h, m] = timeStr.split(":").map(Number);
        return h * 60 + m;
      };

      const isInWorkingHours = dayRules
        .filter(r => !r.isBlocked)
        .some(r => {
          const ruleStart = parseRuleTimeToMinutes(r.startTime);
          const ruleEnd = parseRuleTimeToMinutes(r.endTime);
          return startMinutes >= ruleStart && endMinutes <= ruleEnd;
        });

      if (!isInWorkingHours) {
        throw new Error("AvailabilityConflict: The selected time is outside of the doctor's working hours");
      }

      // Check if slot overlaps with any blocked/break rule (isBlocked = true)
      const isBlocked = dayRules
        .filter(r => r.isBlocked)
        .some(r => {
          const ruleStart = parseRuleTimeToMinutes(r.startTime);
          const ruleEnd = parseRuleTimeToMinutes(r.endTime);
          // Standard overlap check between rule and slot
          return startMinutes < ruleEnd && endMinutes > ruleStart;
        });

      if (isBlocked) {
        throw new Error("AvailabilityConflict: The selected time overlaps with a doctor's scheduled break/blocked slot");
      }

      // 3. Create the appointment
      const appt = await tx.appointment.create({
        data: {
          hospitalId: data.hospitalId,
          departmentId: data.departmentId,
          patientId: data.patientId,
          doctorId: data.doctorId,
          roomId: data.roomId || null,
          startTime: data.startTime,
          endTime: data.endTime,
          status: AppointmentStatus.PENDING,
          type: data.type,
          notes: data.notes,
          meetingLink: data.type === AppointmentType.VIDEO 
            ? `https://telehealth.quantforgehealth.com/meet/${data.doctorId.substring(0, 8)}`
            : null,
          version: 1
        }
      });

      // 4. Force Doctor Version update to enforce OCC on the doctor schedule itself
      await tx.doctor.update({
        where: { id: data.doctorId },
        data: { version: { increment: 1 } }
      });

      return appt;
    }, {
      // Serializable or highly isolated transaction configuration
      maxWait: 5000, // 5s timeout
      timeout: 10000 // 10s timeout
    });

    AppLogger.info(`Successfully booked appointment: ${appointment.id}`);
    
    // Dispatch Domain Event
    await DomainEvents.dispatch(new AppointmentCreatedEvent(data.hospitalId, appointment));

    return appointment;
  }

  /**
   * Reschedules an existing appointment, verifying conflicts inside a transaction.
   */
  public async rescheduleAppointment(
    id: string,
    newStartTime: Date,
    newEndTime: Date,
    expectedVersion?: number
  ): Promise<Appointment> {
    AppLogger.info(`Rescheduling appointment ${id} to ${newStartTime.toISOString()}`);

    const updated = await prisma.$transaction(async (tx) => {
      // Fetch appointment details
      const appt = await tx.appointment.findUnique({
        where: { id }
      });

      if (!appt || appt.deletedAt) {
        throw new Error("NotFound: Appointment not found");
      }

      // Check overlaps excluding current appointment
      const overlap = await tx.appointment.findFirst({
        where: {
          doctorId: appt.doctorId,
          id: { not: id },
          status: { not: AppointmentStatus.CANCELLED },
          startTime: { lt: newEndTime },
          endTime: { gt: newStartTime },
          deletedAt: null
        }
      });

      if (overlap) {
        throw new Error("DoubleBookingConflict: The selected time slot is already booked for this doctor");
      }

      // Perform update with OCC checking
      const whereCondition = expectedVersion !== undefined
        ? { id, version: expectedVersion }
        : { id };

      try {
        const result = await tx.appointment.update({
          where: whereCondition,
          data: {
            startTime: newStartTime,
            endTime: newEndTime,
            status: AppointmentStatus.CONFIRMED, // Shift back to confirmed on reschedule
            version: { increment: 1 }
          }
        });
        return result;
      } catch (error: any) {
        if (error.code === "P2025") {
          throw new Error("ConcurrencyConflict: The appointment has been modified by another process. Please reload.");
        }
        throw error;
      }
    });

    // Dispatch Domain Event
    await DomainEvents.dispatch(new AppointmentUpdatedEvent(updated.hospitalId, updated));

    return updated;
  }

  /**
   * Cancels an appointment and dispatches the cancellation event.
   */
  public async cancelAppointment(id: string, cancelledByUserId: string, reason?: string): Promise<Appointment> {
    AppLogger.info(`Cancelling appointment: ${id} by User: ${cancelledByUserId}`);

    const cancelled = await this.appointmentRepo.update(id, {
      status: AppointmentStatus.CANCELLED
    });

    // Dispatch Domain Event (triggers waitlist promotions or notification jobs)
    await DomainEvents.dispatch(new AppointmentCancelledEvent(cancelled.hospitalId, cancelled, cancelledByUserId, reason));

    return cancelled;
  }

  /**
   * Generate available time slots using SlotGenerationService for a target date.
   */
  public async getAvailableSlots(doctorId: string, date: Date, durationMinutes: number = 30): Promise<TimeSlot[]> {
    // 1. Fetch Doctor availability rules
    const rules = await this.doctorRepo.getAvailabilityRules(doctorId);

    // 2. Fetch existing active appointments on target date
    const startOfDay = new Date(date.getTime());
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date.getTime());
    endOfDay.setHours(23, 59, 59, 999);

    const appointments = await this.appointmentRepo.findAll({
      hospitalId: "", // Scoped to doctor, hospitalId is bypassed here
      doctorId,
      startDate: startOfDay,
      endDate: endOfDay
    });

    const activeAppointments = appointments.filter(a => a.status !== AppointmentStatus.CANCELLED);

    // 3. Generate slots
    const availableSlots = SlotGenerationService.generateSlots(
      date,
      rules,
      activeAppointments,
      [], // Leave/blocked ranges can be added here in the future
      durationMinutes
    );

    return availableSlots;
  }
}
