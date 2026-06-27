import { Doctor, AvailabilityRule } from "@prisma/client";

export interface IDoctorRepository {
  findById(id: string): Promise<Doctor | null>;
  findByUserId(userId: string): Promise<Doctor | null>;
  findAll(hospitalId: string, departmentId?: string): Promise<Doctor[]>;
  create(data: {
    userId: string;
    hospitalId: string;
    departmentId: string;
    specialization: string;
    qualifications: string;
    biography?: string;
  }): Promise<Doctor>;
  
  /**
   * Updates doctor fields. Supports OCC version check.
   */
  update(
    id: string,
    data: Partial<{
      specialization: string;
      qualifications: string;
      biography: string;
      isActive: boolean;
    }>,
    expectedVersion?: number
  ): Promise<Doctor>;

  getAvailabilityRules(doctorId: string): Promise<AvailabilityRule[]>;
  setAvailabilityRules(doctorId: string, rules: Array<{ dayOfWeek: number; startTime: string; endTime: string; isBlocked: boolean; reason?: string | null }>): Promise<void>;
}
