import { Doctor, AvailabilityRule } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IDoctorRepository } from "../../application/repositories/IDoctorRepository";

export class PrismaDoctorRepository implements IDoctorRepository {
  public async findById(id: string): Promise<Doctor | null> {
    return await prisma.doctor.findFirst({
      where: { id, deletedAt: null },
      include: { user: true, department: true }
    });
  }

  public async findByUserId(userId: string): Promise<Doctor | null> {
    return await prisma.doctor.findFirst({
      where: { userId, deletedAt: null },
      include: { user: true, department: true }
    });
  }

  public async findAll(hospitalId: string, departmentId?: string): Promise<Doctor[]> {
    return await prisma.doctor.findMany({
      where: {
        hospitalId,
        departmentId: departmentId || undefined,
        deletedAt: null
      },
      include: { user: true, department: true }
    });
  }

  public async create(data: {
    userId: string;
    hospitalId: string;
    departmentId: string;
    specialization: string;
    qualifications: string;
    biography?: string;
  }): Promise<Doctor> {
    return await prisma.doctor.create({
      data: {
        userId: data.userId,
        hospitalId: data.hospitalId,
        departmentId: data.departmentId,
        specialization: data.specialization,
        qualifications: data.qualifications,
        biography: data.biography,
        version: 1
      }
    });
  }

  public async update(
    id: string,
    data: Partial<{
      specialization: string;
      qualifications: string;
      biography: string;
      isActive: boolean;
    }>,
    expectedVersion?: number
  ): Promise<Doctor> {
    // If expectedVersion is provided, apply OCC checking!
    if (expectedVersion !== undefined) {
      try {
        const updated = await prisma.doctor.update({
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
        // Prisma throws P2025 when record to update is not found (meaning either ID doesn't exist or version mismatch)
        if (error.code === "P2025") {
          throw new Error("ConcurrencyConflict: The doctor record has been modified by another process. Please reload and try again.");
        }
        throw error;
      }
    }

    // Default update without version checking
    return await prisma.doctor.update({
      where: { id },
      data
    });
  }

  public async getAvailabilityRules(doctorId: string): Promise<AvailabilityRule[]> {
    return await prisma.availabilityRule.findMany({
      where: { doctorId },
      orderBy: [
        { dayOfWeek: "asc" },
        { startTime: "asc" }
      ]
    });
  }

  public async setAvailabilityRules(
    doctorId: string,
    rules: Array<{ dayOfWeek: number; startTime: string; endTime: string; isBlocked: boolean; reason?: string | null }>
  ): Promise<void> {
    // Replace all existing availability rules with the new set inside a transaction
    await prisma.$transaction([
      prisma.availabilityRule.deleteMany({
        where: { doctorId }
      }),
      prisma.availabilityRule.createMany({
        data: rules.map(rule => ({
          doctorId,
          dayOfWeek: rule.dayOfWeek,
          startTime: rule.startTime,
          endTime: rule.endTime,
          isBlocked: rule.isBlocked,
          reason: rule.reason
        }))
      })
    ]);
  }
}
