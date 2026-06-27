import { Doctor, AvailabilityRule } from "@prisma/client";
import { IDoctorRepository } from "../repositories/IDoctorRepository";
import { AppLogger } from "../../infrastructure/logger/Logger";

export class DoctorService {
  private doctorRepo: IDoctorRepository;

  constructor(doctorRepo: IDoctorRepository) {
    this.doctorRepo = doctorRepo;
  }

  public async getDoctorById(id: string): Promise<Doctor | null> {
    return await this.doctorRepo.findById(id);
  }

  public async getDoctorByUserId(userId: string): Promise<Doctor | null> {
    return await this.doctorRepo.findByUserId(userId);
  }

  public async getDoctors(hospitalId: string, departmentId?: string): Promise<Doctor[]> {
    return await this.doctorRepo.findAll(hospitalId, departmentId);
  }

  public async createDoctorProfile(data: {
    userId: string;
    hospitalId: string;
    departmentId: string;
    specialization: string;
    qualifications: string;
    biography?: string;
  }): Promise<Doctor> {
    AppLogger.info(`Creating Doctor profile for User: ${data.userId}`);
    return await this.doctorRepo.create(data);
  }

  public async updateDoctorProfile(
    id: string,
    data: Partial<{
      specialization: string;
      qualifications: string;
      biography: string;
      isActive: boolean;
    }>,
    expectedVersion?: number
  ): Promise<Doctor> {
    AppLogger.info(`Updating Doctor profile: ${id}`, { expectedVersion });
    return await this.doctorRepo.update(id, data, expectedVersion);
  }

  public async getAvailability(doctorId: string): Promise<AvailabilityRule[]> {
    return await this.doctorRepo.getAvailabilityRules(doctorId);
  }

  public async setAvailability(
    doctorId: string,
    rules: Array<{
      dayOfWeek: number;
      startTime: string;
      endTime: string;
      isBlocked: boolean;
      reason?: string | null;
    }>
  ): Promise<void> {
    AppLogger.info(`Configuring availability rules for Doctor: ${doctorId}`);
    await this.doctorRepo.setAvailabilityRules(doctorId, rules);
  }
}
