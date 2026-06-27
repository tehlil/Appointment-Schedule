import { Queue, QueueEntry, QueueEntryStatus, PriorityType } from "@prisma/client";

export interface IQueueRepository {
  findById(id: string): Promise<Queue | null>;
  
  findActiveQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue | null>;

  createQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue>;

  getEntries(queueId: string): Promise<QueueEntry[]>;

  getEntryById(id: string): Promise<QueueEntry | null>;

  createEntry(data: {
    queueId: string;
    appointmentId?: string | null;
    patientId: string;
    tokenNumber: number;
    priority: PriorityType;
    estimatedWait: number;
  }): Promise<QueueEntry>;

  updateEntry(
    id: string,
    data: Partial<{
      status: QueueEntryStatus;
      estimatedWait: number;
      tokenNumber: number;
      priority: PriorityType;
    }>
  ): Promise<QueueEntry>;

  updateEntryEstimatedWaitTimes(entries: Array<{ id: string; estimatedWait: number }>): Promise<void>;
}
