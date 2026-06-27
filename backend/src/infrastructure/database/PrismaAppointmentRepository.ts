import { Appointment, AppointmentStatus } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IAppointmentRepository } from "../../application/repositories/IAppointmentRepository";

export class PrismaAppointmentRepository implements IAppointmentRepository {
  public async findById(id: string): Promise<Appointment | null> {
    return await prisma.appointment.findFirst({
      where: { id, deletedAt: null },
      include: { patient: { include: { user: true } }, doctor: { include: { user: true } }, room: true }
    });
  }

  public async findAll(filters: {
    hospitalId: string;
    doctorId?: string;
    patientId?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<Appointment[] > {
    return await prisma.appointment.findMany({
      where: {
        hospitalId: filters.hospitalId,
        doctorId: filters.doctorId || undefined,
        patientId: filters.patientId || undefined,
        startTime: filters.startDate ? { gte: filters.startDate } : undefined,
        endTime: filters.endDate ? { lte: filters.endDate } : undefined,
        deletedAt: null
      },
      include: {
        patient: { include: { user: true } },
        doctor: { include: { user: true } },
        room: true
      },
      orderBy: { startTime: "asc" }
    });
  }

  public async create(data: {
    hospitalId: string;
    departmentId: string;
    patientId: string;
    doctorId: string;
    roomId?: string | null;
    startTime: Date;
    endTime: Date;
    type: any; // Type matches enum AppointmentType
    notes?: string | null;
    meetingLink?: string | null;
  }): Promise<Appointment> {
    return await prisma.appointment.create({
      data: {
        ...data,
        version: 1
      }
    });
  }

  public async update(
    id: string,
    data: Partial<{
      status: any; // Matches enum AppointmentStatus
      startTime: Date;
      endTime: Date;
      notes: string | null;
      roomId: string | null;
      meetingLink: string | null;
    }>,
    expectedVersion?: number
  ): Promise<Appointment> {
    if (expectedVersion !== undefined) {
      try {
        const updated = await prisma.appointment.update({
          where: {
            id,
            version: expectedVersion
          },
          data: {
            ...data,
            version: { increment: 1 }
          }
        });
        return updated;
      } catch (error: any) {
        if (error.code === "P2025") {
          throw new Error("ConcurrencyConflict: The appointment record has been modified by another process. Please reload and try again.");
        }
        throw error;
      }
    }

    return await prisma.appointment.update({
      where: { id },
      data
    });
  }

  public async findOverlapping(
    doctorId: string,
    startTime: Date,
    endTime: Date,
    excludeId?: string
  ): Promise<Appointment[]> {
    return await prisma.appointment.findMany({
      where: {
        doctorId,
        id: excludeId ? { not: excludeId } : undefined,
        status: {
          not: AppointmentStatus.CANCELLED
        },
        startTime: {
          lt: endTime
        },
        endTime: {
          gt: startTime
        },
        deletedAt: null
      }
    });
  }
}
