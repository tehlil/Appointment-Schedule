import { Patient } from "@prisma/client";
import { IPatientRepository } from "../repositories/IPatientRepository";
import { AppLogger } from "../../infrastructure/logger/Logger";

export class PatientService {
  private patientRepo: IPatientRepository;

  constructor(patientRepo: IPatientRepository) {
    this.patientRepo = patientRepo;
  }

  public async getPatientById(id: string): Promise<Patient | null> {
    return await this.patientRepo.findById(id);
  }

  public async getPatientByUserId(userId: string): Promise<Patient | null> {
    return await this.patientRepo.findByUserId(userId);
  }

  public async getPatients(hospitalId: string, search?: string): Promise<Patient[]> {
    return await this.patientRepo.findAll(hospitalId, search);
  }

  public async updatePatientProfile(
    id: string,
    data: Partial<{
      firstName: string;
      lastName: string;
      medicalHistory: any;
      insuranceInfo: any;
      emergencyContact: any;
    }>
  ): Promise<Patient> {
    AppLogger.info(`Updating Patient profile ID: ${id}`);
    
    const patient = await this.patientRepo.findById(id);
    if (!patient) {
      throw new Error("Patient not found");
    }

    // If first name or last name is updated, update the user account record too
    if (data.firstName || data.lastName) {
      const patientUser = (patient as any).user || {};
      const updatedFirstName = data.firstName !== undefined ? data.firstName : patientUser.firstName;
      const updatedLastName = data.lastName !== undefined ? data.lastName : patientUser.lastName;
      await this.patientRepo.updateUserNames(patient.userId, updatedFirstName, updatedLastName);
    }

    return await this.patientRepo.update(id, {
      medicalHistory: data.medicalHistory,
      insuranceInfo: data.insuranceInfo,
      emergencyContact: data.emergencyContact
    });
  }
}
