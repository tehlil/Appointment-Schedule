import { Request, Response } from "express";
import { AppointmentService } from "../../application/services/AppointmentService";
import { PrismaAppointmentRepository } from "../../infrastructure/database/PrismaAppointmentRepository";
import { PrismaDoctorRepository } from "../../infrastructure/database/PrismaDoctorRepository";
import { bookAppointmentSchema, rescheduleAppointmentSchema, queryAvailableSlotsSchema } from "../validators/AppointmentValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";
import { prisma } from "../../infrastructure/database/PrismaClient";

const appointmentRepo = new PrismaAppointmentRepository();
const doctorRepo = new PrismaDoctorRepository();
const appointmentService = new AppointmentService(appointmentRepo, doctorRepo);

export class AppointmentController {
  public async getAppointmentsList(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      const doctorId = req.query.doctorId as string;
      const patientId = req.query.patientId as string;
      const startDateStr = req.query.startDate as string;
      const endDateStr = req.query.endDate as string;

      const filters = {
        hospitalId,
        doctorId,
        patientId,
        startDate: startDateStr ? new Date(startDateStr) : undefined,
        endDate: endDateStr ? new Date(endDateStr) : undefined
      };

      // Authorization check: Patients can only view their own appointments
      if (req.userRole === "PATIENT") {
        // Find the patient profile linked to this user
        const patientRecord = await prisma.patient.findUnique({
          where: { userId: req.userId }
        });
        if (!patientRecord || (patientId && patientId !== patientRecord.id)) {
          return res.status(403).json({ error: "Forbidden", message: "You can only access your own appointments" });
        }
        filters.patientId = patientRecord.id;
      }

      const appointments = await appointmentService.getAppointments(filters);
      return res.json(appointments);
    } catch (error: any) {
      AppLogger.error("AppointmentsList controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async getAppointmentDetails(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const appointment = await appointmentService.getAppointmentById(id);
      
      if (!appointment) {
        return res.status(404).json({ error: "NotFound", message: "Appointment not found" });
      }

      // Verify tenant context
      if (req.userRole !== "SUPER_ADMIN" && appointment.hospitalId !== req.hospitalId) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied" });
      }

      // Verify patient access
      if (req.userRole === "PATIENT") {
        const patientRecord = await prisma.patient.findUnique({
          where: { userId: req.userId }
        });
        if (!patientRecord || appointment.patientId !== patientRecord.id) {
          return res.status(403).json({ error: "Forbidden", message: "Access denied to other patient's appointment" });
        }
      }

      return res.json(appointment);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async bookAppointment(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      // Automatically fill patient ID if user is a PATIENT
      let requestData = { ...req.body, hospitalId };
      if (req.userRole === "PATIENT") {
        const patientRecord = await prisma.patient.findUnique({
          where: { userId: req.userId }
        });
        if (!patientRecord) {
          return res.status(403).json({ error: "Forbidden", message: "Patient profile missing" });
        }
        requestData.patientId = patientRecord.id;
      }

      const validatedData = bookAppointmentSchema.parse(requestData);

      const appointment = await appointmentService.bookAppointment({
        hospitalId: validatedData.hospitalId,
        departmentId: validatedData.departmentId,
        patientId: validatedData.patientId,
        doctorId: validatedData.doctorId,
        roomId: validatedData.roomId,
        startTime: new Date(validatedData.startTime),
        endTime: new Date(validatedData.endTime),
        type: validatedData.type,
        notes: validatedData.notes
      });

      return res.status(201).json(appointment);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      if (error.message.startsWith("DoubleBookingConflict")) {
        return res.status(409).json({ error: "Conflict", message: error.message });
      }
      if (error.message.startsWith("AvailabilityConflict")) {
        return res.status(422).json({ error: "UnprocessableEntity", message: error.message });
      }
      AppLogger.error("Book appointment controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async rescheduleAppointment(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = rescheduleAppointmentSchema.parse(req.body);

      // Fetch appointment to check permissions
      const appt = await appointmentService.getAppointmentById(id);
      if (!appt) {
        return res.status(404).json({ error: "NotFound", message: "Appointment not found" });
      }

      // Check permission: Patient owns, or staff
      if (req.userRole === "PATIENT") {
        const patientRecord = await prisma.patient.findUnique({
          where: { userId: req.userId }
        });
        if (!patientRecord || appt.patientId !== patientRecord.id) {
          return res.status(403).json({ error: "Forbidden", message: "You cannot reschedule this appointment" });
        }
      } else {
        const allowedRoles = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST"];
        if (!allowedRoles.includes(req.userRole || "")) {
          return res.status(403).json({ error: "Forbidden", message: "Access denied" });
        }
      }

      // Expected version for OCC
      const versionHeader = req.headers["x-expected-version"] || req.body.version;
      const expectedVersion = versionHeader ? parseInt(versionHeader as string, 10) : undefined;

      const updated = await appointmentService.rescheduleAppointment(
        id,
        new Date(validatedData.startTime),
        new Date(validatedData.endTime),
        expectedVersion
      );

      return res.json(updated);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      if (error.message.startsWith("DoubleBookingConflict")) {
        return res.status(409).json({ error: "Conflict", message: error.message });
      }
      if (error.message.startsWith("ConcurrencyConflict")) {
        return res.status(409).json({ error: "Conflict", message: error.message });
      }
      AppLogger.error("Reschedule appointment controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async cancelAppointment(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      const appt = await appointmentService.getAppointmentById(id);
      if (!appt) {
        return res.status(404).json({ error: "NotFound", message: "Appointment not found" });
      }

      // Check permission: Patient owns, or staff
      if (req.userRole === "PATIENT") {
        const patientRecord = await prisma.patient.findUnique({
          where: { userId: req.userId }
        });
        if (!patientRecord || appt.patientId !== patientRecord.id) {
          return res.status(403).json({ error: "Forbidden", message: "You cannot cancel this appointment" });
        }
      }

      const cancelled = await appointmentService.cancelAppointment(id, req.userId || "system", reason);
      return res.json(cancelled);
    } catch (error: any) {
      AppLogger.error("Cancel appointment controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async getAvailableSlots(req: Request, res: Response) {
    try {
      const { doctorId, date, duration } = queryAvailableSlotsSchema.parse(req.query);
      const slots = await appointmentService.getAvailableSlots(doctorId, new Date(date), duration);
      return res.json(slots);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("GetAvailableSlots controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }
}
