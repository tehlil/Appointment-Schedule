import { Patient } from "@prisma/client";

export interface IPatientRepository {
  findById(id: string): Promise<Patient | null>;
  findByUserId(userId: string): Promise<Patient | null>;
  findAll(hospitalId: string, search?: string): Promise<Patient[]>;
  update(
    id: string,
    data: Partial<{
      medicalHistory: any;
      insuranceInfo: any;
      emergencyContact: any;
    }>
  ): Promise<Patient>;
  updateUserNames(userId: string, firstName: string, lastName: string): Promise<void>;
}
