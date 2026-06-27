import { Patient } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IPatientRepository } from "../../application/repositories/IPatientRepository";

export class PrismaPatientRepository implements IPatientRepository {
  public async findById(id: string): Promise<Patient | null> {
    return await prisma.patient.findFirst({
      where: { id, deletedAt: null },
      include: { user: true }
    });
  }

  public async findByUserId(userId: string): Promise<Patient | null> {
    return await prisma.patient.findFirst({
      where: { userId, deletedAt: null },
      include: { user: true }
    });
  }

  public async findAll(hospitalId: string, search?: string): Promise<Patient[]> {
    return await prisma.patient.findMany({
      where: {
        hospitalId,
        deletedAt: null,
        user: search
          ? {
              OR: [
                { firstName: { contains: search, mode: "insensitive" } },
                { lastName: { contains: search, mode: "insensitive" } },
                { email: { contains: search, mode: "insensitive" } }
              ]
            }
          : undefined
      },
      include: { user: true }
    });
  }

  public async update(
    id: string,
    data: Partial<{
      medicalHistory: any;
      insuranceInfo: any;
      emergencyContact: any;
    }>
  ): Promise<Patient> {
    return await prisma.patient.update({
      where: { id },
      data: {
        medicalHistory: data.medicalHistory !== undefined ? data.medicalHistory : undefined,
        insuranceInfo: data.insuranceInfo !== undefined ? data.insuranceInfo : undefined,
        emergencyContact: data.emergencyContact !== undefined ? data.emergencyContact : undefined
      },
      include: { user: true }
    });
  }

  public async updateUserNames(userId: string, firstName: string, lastName: string): Promise<void> {
    await prisma.user.update({
      where: { id: userId },
      data: {
        firstName,
        lastName
      }
    });
  }
}
