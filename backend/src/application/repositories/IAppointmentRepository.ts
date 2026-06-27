import { Appointment } from "@prisma/client";

export interface IAppointmentRepository {
  findById(id: string): Promise<Appointment | null>;
  
  findAll(filters: {
    hospitalId: string;
    doctorId?: string;
    patientId?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<Appointment[]>;

  create(data: {
    hospitalId: string;
    departmentId: string;
    patientId: string;
    doctorId: string;
    roomId?: string | null;
    startTime: Date;
    endTime: Date;
    type: string;
    notes?: string | null;
    meetingLink?: string | null;
  }): Promise<Appointment>;

  update(
    id: string,
    data: Partial<{
      status: string;
      startTime: Date;
      endTime: Date;
      notes: string | null;
      roomId: string | null;
      meetingLink: string | null;
    }>,
    expectedVersion?: number
  ): Promise<Appointment>;

  /**
   * Find any active appointments overlapping the given time range for a doctor.
   */
  findOverlapping(
    doctorId: string,
    startTime: Date,
    endTime: Date,
    excludeId?: string
  ): Promise<Appointment[]>;
}
