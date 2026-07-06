import { Queue, QueueEntry, QueueEntryStatus, PriorityType } from "@prisma/client";
import { IQueueRepository } from "../repositories/IQueueRepository";
import { DomainEvents } from "../../domain/events/EventDispatcher";
import { QueueUpdatedEvent } from "../../domain/events/QueueEvents";
import { AppLogger } from "../../infrastructure/logger/Logger";
import { prisma } from "../../infrastructure/database/PrismaClient";

export class QueueService {
  private queueRepo: IQueueRepository;

  constructor(queueRepo: IQueueRepository) {
    this.queueRepo = queueRepo;
  }

  public async getQueueById(id: string): Promise<Queue | null> {
    return await this.queueRepo.findById(id);
  }

  public async getActiveQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue | null> {
    return await this.queueRepo.findActiveQueue(hospitalId, departmentId, doctorId, date);
  }

  /**
   * Enrolls a patient in the daily queue (handles appointments and walk-ins).
   */
  public async joinQueue(data: {
    hospitalId: string;
    departmentId: string;
    doctorId: string | null;
    patientId: string;
    appointmentId?: string | null;
    priority: PriorityType;
  }): Promise<QueueEntry> {
    const today = new Date();
    AppLogger.info(`Patient ${data.patientId} joining queue in department ${data.departmentId}`);

    const entry = await prisma.$transaction(async (tx) => {
      // 1. Fetch or create the active queue for today
      const normalizedDate = new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      let queue = await tx.queue.findFirst({
        where: {
          hospitalId: data.hospitalId,
          departmentId: data.departmentId,
          doctorId: data.doctorId,
          date: normalizedDate
        },
        include: { entries: true }
      });

      if (!queue) {
        queue = await tx.queue.create({
          data: {
            hospitalId: data.hospitalId,
            departmentId: data.departmentId,
            doctorId: data.doctorId,
            date: normalizedDate,
            status: true
          },
          include: { entries: true }
        });
      }

      // 2. Generate next token number (e.g. max token + 1, starts at 101)
      const tokenNumbers = queue.entries.map(e => e.tokenNumber);
      const nextToken = tokenNumbers.length > 0 ? Math.max(...tokenNumbers) + 1 : 101;

      // 3. Create initial entry with a placeholder wait time (0)
      const newEntry = await tx.queueEntry.create({
        data: {
          queueId: queue.id,
          appointmentId: data.appointmentId || null,
          patientId: data.patientId,
          tokenNumber: nextToken,
          priority: data.priority,
          estimatedWait: 0,
          status: QueueEntryStatus.WAITING
        },
        include: { patient: { include: { user: true } } }
      });

      return newEntry;
    });

    // 4. Recalculate estimated wait times for all patients in queue based on priority
    await this.recalculateQueueWaitTimes(entry.queueId);

    // Retrieve fresh queue and entry details
    const freshEntry = await this.queueRepo.getEntryById(entry.id);
    const freshQueue = await this.queueRepo.findById(entry.queueId);

    if (freshQueue && freshEntry) {
      await DomainEvents.dispatch(new QueueUpdatedEvent(data.hospitalId, freshQueue, freshEntry.id, freshEntry.status));
    }

    return freshEntry || entry;
  }

  /**
   * Transition queue entry statuses (WAITING -> CALLING -> IN_CONSULTATION -> COMPLETED/SKIPPED)
   * and recalculates subsequent wait times.
   */
  public async updateEntryStatus(id: string, status: QueueEntryStatus): Promise<QueueEntry> {
    AppLogger.info(`Transitioning queue entry ${id} to status ${status}`);

    const entry = await this.queueRepo.getEntryById(id);
    if (!entry) {
      throw new Error("Queue entry not found");
    }

    const updated = await this.queueRepo.updateEntry(id, { status });

    // Recalculate wait times for remaining waiting patients in the queue
    await this.recalculateQueueWaitTimes(entry.queueId);

    const freshQueue = await this.queueRepo.findById(entry.queueId);
    if (freshQueue) {
      await DomainEvents.dispatch(new QueueUpdatedEvent(freshQueue.hospitalId, freshQueue, id, status));
    }

    return updated;
  }

  /**
   * Recalculates estimated wait times for all waiting or calling entries in a queue.
   * Emergency priorities are placed first, then priority patients, then normal check-ins.
   */
  private async recalculateQueueWaitTimes(queueId: string): Promise<void> {
    const entries = await this.queueRepo.getEntries(queueId);
    
    // Filter active entries (those waiting or being called)
    const activeEntries = entries.filter(e => 
      e.status === QueueEntryStatus.WAITING || e.status === QueueEntryStatus.CALLING
    );

    // Sort by priority (EMERGENCY = 3, PRIORITY = 2, NORMAL = 1) descending,
    // then by tokenNumber ascending
    const getPriorityWeight = (p: PriorityType): number => {
      if (p === PriorityType.EMERGENCY) return 3;
      if (p === PriorityType.PRIORITY) return 2;
      return 1;
    };

    activeEntries.sort((a, b) => {
      // 1. Sort by status: CALLING comes before WAITING
      if (a.status === QueueEntryStatus.CALLING && b.status === QueueEntryStatus.WAITING) return -1;
      if (a.status === QueueEntryStatus.WAITING && b.status === QueueEntryStatus.CALLING) return 1;

      // 2. Sort by priority weight
      const weightA = getPriorityWeight(a.priority);
      const weightB = getPriorityWeight(b.priority);
      if (weightB !== weightA) {
        return weightB - weightA;
      }
      return a.tokenNumber - b.tokenNumber;
    });

    const averageConsultationMinutes = 15;
    const updates = activeEntries.map((entry, index) => {
      return {
        id: entry.id,
        estimatedWait: index * averageConsultationMinutes
      };
    });

    await this.queueRepo.updateEntryEstimatedWaitTimes(updates);
  }
}
