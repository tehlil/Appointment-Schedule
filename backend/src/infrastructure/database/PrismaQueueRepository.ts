import { Queue, QueueEntry, QueueEntryStatus, PriorityType } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IQueueRepository } from "../../application/repositories/IQueueRepository";

export class PrismaQueueRepository implements IQueueRepository {
  public async findById(id: string): Promise<Queue | null> {
    return await prisma.queue.findUnique({
      where: { id },
      include: { entries: { include: { patient: { include: { user: true } } } } }
    });
  }

  public async findActiveQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue | null> {
    // Normalize date to YYYY-MM-DD
    const normalizedDate = new Date(date.getTime());
    normalizedDate.setHours(0, 0, 0, 0);

    return await prisma.queue.findFirst({
      where: {
        hospitalId,
        departmentId,
        doctorId,
        date: normalizedDate
      },
      include: { entries: { include: { patient: { include: { user: true } } } } }
    });
  }

  public async createQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue> {
    const normalizedDate = new Date(date.getTime());
    normalizedDate.setHours(0, 0, 0, 0);

    return await prisma.queue.create({
      data: {
        hospitalId,
        departmentId,
        doctorId,
        date: normalizedDate,
        status: true
      },
      include: { entries: true }
    });
  }

  public async getEntries(queueId: string): Promise<QueueEntry[]> {
    return await prisma.queueEntry.findMany({
      where: { queueId },
      orderBy: { tokenNumber: "asc" },
      include: { patient: { include: { user: true } } }
    });
  }

  public async getEntryById(id: string): Promise<QueueEntry | null> {
    return await prisma.queueEntry.findUnique({
      where: { id },
      include: { queue: true, patient: { include: { user: true } } }
    });
  }

  public async createEntry(data: {
    queueId: string;
    appointmentId?: string | null;
    patientId: string;
    tokenNumber: number;
    priority: PriorityType;
    estimatedWait: number;
  }): Promise<QueueEntry> {
    return await prisma.queueEntry.create({
      data: {
        queueId: data.queueId,
        appointmentId: data.appointmentId || null,
        patientId: data.patientId,
        tokenNumber: data.tokenNumber,
        priority: data.priority,
        estimatedWait: data.estimatedWait,
        status: QueueEntryStatus.WAITING
      },
      include: { patient: { include: { user: true } } }
    });
  }

  public async updateEntry(
    id: string,
    data: Partial<{
      status: QueueEntryStatus;
      estimatedWait: number;
      tokenNumber: number;
      priority: PriorityType;
    }>
  ): Promise<QueueEntry> {
    return await prisma.queueEntry.update({
      where: { id },
      data,
      include: { patient: { include: { user: true } } }
    });
  }

  public async updateEntryEstimatedWaitTimes(entries: Array<{ id: string; estimatedWait: number }>): Promise<void> {
    // Perform bulk updates in transaction
    await prisma.$transaction(
      entries.map(entry =>
        prisma.queueEntry.update({
          where: { id: entry.id },
          data: { estimatedWait: entry.estimatedWait }
        })
      )
    );
  }
}
