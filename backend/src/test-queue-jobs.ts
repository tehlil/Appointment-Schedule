// 1. Mock BullMQ require cache to prevent connecting to a local Redis server during testing
const mockQueueInstance = {
  add: async (_name: string, data: any, _opts: any) => {
    console.log(`[BullMQ Mock Queue] Job '${_name}' queued asynchronously. Data:`, data);
    return { id: `job-${Math.random().toString(36).substring(7)}` };
  },
  close: async () => {},
  on: () => {}
};

const mockWorkerInstance = {
  close: async () => {},
  on: () => {}
};

require.cache[require.resolve("bullmq")] = {
  id: require.resolve("bullmq"),
  filename: require.resolve("bullmq"),
  loaded: true,
  path: "",
  paths: [],
  children: [],
  exports: {
    Queue: function() { return mockQueueInstance; },
    Worker: function() { return mockWorkerInstance; }
  }
} as any;

// 2. Standard Imports
import { QueueService } from "./application/services/QueueService";
import { IQueueRepository } from "./application/repositories/IQueueRepository";
import { Queue, QueueEntry, QueueEntryStatus, PriorityType } from "@prisma/client";
import { DomainEvents } from "./domain/events/EventDispatcher";
import { registerEventHandlers } from "./application/services/EventHandlers";
import { AppointmentCancelledEvent } from "./domain/events/AppointmentEvents";
import { Appointment, AppointmentStatus, AppointmentType } from "@prisma/client";
import { prisma } from "./infrastructure/database/PrismaClient";

// Shared mock database arrays
const mockQueues: any[] = [];
const mockEntries: any[] = [];

// Decouple tests from live Postgres DB by mocking prisma.$transaction and prisma.notification
(prisma as any).notification = {
  create: async (args: any) => {
    const d = args.data;
    return {
      id: `notification-${Math.random().toString(36).substring(7)}`,
      userId: d.userId,
      hospitalId: d.hospitalId,
      type: d.type,
      title: d.title,
      message: d.message,
      status: "PENDING",
      sentAt: null,
      createdAt: new Date()
    };
  }
};

(prisma as any).$transaction = async (callback: (tx: any) => Promise<any>) => {
  const txMock = {
    queue: {
      findFirst: async (args: any) => {
        const w = args.where;
        const q = mockQueues.find(x => 
          x.hospitalId === w.hospitalId &&
          x.departmentId === w.departmentId &&
          x.doctorId === w.doctorId &&
          x.date.getTime() === w.date.getTime()
        );
        if (!q) return null;
        return {
          ...q,
          entries: mockEntries.filter(e => e.queueId === q.id)
        };
      },
      create: async (args: any) => {
        const d = args.data;
        const q = {
          id: `queue-${mockQueues.length + 1}`,
          hospitalId: d.hospitalId,
          departmentId: d.departmentId,
          doctorId: d.doctorId,
          date: d.date,
          status: d.status,
          entries: []
        };
        mockQueues.push(q);
        return q;
      }
    },
    queueEntry: {
      create: async (args: any) => {
        const d = args.data;
        const entry = {
          id: `entry-${mockEntries.length + 1}`,
          queueId: d.queueId,
          appointmentId: d.appointmentId,
          patientId: d.patientId,
          tokenNumber: d.tokenNumber,
          priority: d.priority,
          estimatedWait: d.estimatedWait,
          status: d.status,
          patient: {
            id: d.patientId,
            userId: d.patientId,
            user: {
              firstName: "Mock",
              lastName: "Patient"
            }
          }
        };
        mockEntries.push(entry);
        
        // Push into queue entries reference
        const queue = mockQueues.find(q => q.id === d.queueId);
        if (queue) {
          queue.entries.push(entry);
        }
        return entry;
      }
    }
  };
  return await callback(txMock);
};

// Mock Queue Repository using the same shared database arrays
class MockQueueRepository implements IQueueRepository {
  public async findById(id: string): Promise<Queue | null> {
    const q = mockQueues.find(x => x.id === id);
    if (!q) return null;
    return {
      ...q,
      entries: mockEntries.filter(e => e.queueId === id)
    } as any;
  }

  public async findActiveQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue | null> {
    const norm = new Date(date.getTime());
    norm.setHours(0, 0, 0, 0);

    const q = mockQueues.find(x => 
      x.hospitalId === hospitalId &&
      x.departmentId === departmentId &&
      x.doctorId === doctorId &&
      x.date.getTime() === norm.getTime()
    );

    if (!q) return null;
    return {
      ...q,
      entries: mockEntries.filter(e => e.queueId === q.id)
    } as any;
  }

  public async createQueue(
    hospitalId: string,
    departmentId: string,
    doctorId: string | null,
    date: Date
  ): Promise<Queue> {
    const norm = new Date(date.getTime());
    norm.setHours(0, 0, 0, 0);

    const q: Queue = {
      id: `queue-${mockQueues.length + 1}`,
      hospitalId,
      departmentId,
      doctorId,
      date: norm,
      status: true,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    mockQueues.push(q);
    return q;
  }

  public async getEntries(queueId: string): Promise<QueueEntry[]> {
    return mockEntries.filter(e => e.queueId === queueId);
  }

  public async getEntryById(id: string): Promise<QueueEntry | null> {
    const entry = mockEntries.find(e => e.id === id);
    if (!entry) return null;
    return {
      ...entry,
      queue: mockQueues.find(q => q.id === entry.queueId)
    } as any;
  }

  public async createEntry(data: {
    queueId: string;
    appointmentId?: string | null;
    patientId: string;
    tokenNumber: number;
    priority: PriorityType;
    estimatedWait: number;
  }): Promise<QueueEntry> {
    const entry: QueueEntry = {
      id: `entry-${mockEntries.length + 1}`,
      queueId: data.queueId,
      appointmentId: data.appointmentId || null,
      patientId: data.patientId,
      tokenNumber: data.tokenNumber,
      status: QueueEntryStatus.WAITING,
      priority: data.priority,
      estimatedWait: data.estimatedWait,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    mockEntries.push(entry);
    return entry;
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
    const index = mockEntries.findIndex(e => e.id === id);
    if (index === -1) throw new Error("Entry not found");
    mockEntries[index] = {
      ...mockEntries[index],
      ...data,
      updatedAt: new Date()
    };
    return mockEntries[index];
  }

  public async updateEntryEstimatedWaitTimes(updates: Array<{ id: string; estimatedWait: number }>): Promise<void> {
    for (const update of updates) {
      const idx = mockEntries.findIndex(e => e.id === update.id);
      if (idx !== -1) {
        mockEntries[idx].estimatedWait = update.estimatedWait;
      }
    }
  }
}

async function runTests() {
  console.log("=========================================");
  console.log("Running Queue & Job Dispatcher Tests...");
  console.log("=========================================");

  const mockQueueRepo = new MockQueueRepository();
  const queueService = new QueueService(mockQueueRepo);

  registerEventHandlers();

  // Test 1: Join Queue Wait time Calculations
  console.log("Test 1: Adding NORMAL priority patient to queue...");
  const entry1 = await queueService.joinQueue({
    hospitalId: "hosp-1",
    departmentId: "dept-cardio",
    doctorId: "doc-house",
    patientId: "patient-john",
    priority: PriorityType.NORMAL
  });
  
  console.log(`Patient John checked in. Token: ${entry1.tokenNumber}, Estimated Wait: ${entry1.estimatedWait} mins`);
  if (entry1.estimatedWait === 0) {
    console.log("✅ First patient has 0 minutes wait. Correct.");
  } else {
    throw new Error("❌ Normal priority wait time calculation failed.");
  }

  console.log("Test 2: Adding SECOND normal priority patient...");
  const entry2 = await queueService.joinQueue({
    hospitalId: "hosp-1",
    departmentId: "dept-cardio",
    doctorId: "doc-house",
    patientId: "patient-bruce",
    priority: PriorityType.NORMAL
  });
  console.log(`Patient Bruce checked in. Token: ${entry2.tokenNumber}, Estimated Wait: ${entry2.estimatedWait} mins`);
  if (entry2.estimatedWait === 15) {
    console.log("✅ Second patient has 15 minutes wait. Correct.");
  } else {
    throw new Error("❌ Second normal priority wait calculation failed.");
  }

  // 3. Test Priority Preemption Wait calculations
  console.log("Test 3: Checking in an EMERGENCY patient...");
  const entry3 = await queueService.joinQueue({
    hospitalId: "hosp-1",
    departmentId: "dept-cardio",
    doctorId: "doc-house",
    patientId: "patient-emergency",
    priority: PriorityType.EMERGENCY
  });
  console.log(`Emergency Patient checked in. Token: ${entry3.tokenNumber}, Estimated Wait: ${entry3.estimatedWait} mins`);
  
  const johnUpdated = await mockQueueRepo.getEntryById(entry1.id);
  const bruceUpdated = await mockQueueRepo.getEntryById(entry2.id);
  console.log(`Patient John recalculated wait: ${johnUpdated?.estimatedWait} mins`);
  console.log(`Patient Bruce recalculated wait: ${bruceUpdated?.estimatedWait} mins`);
  
  if (entry3.estimatedWait === 0 && johnUpdated?.estimatedWait === 15 && bruceUpdated?.estimatedWait === 30) {
    console.log("✅ Emergency priority preemption wait time updates correct! Emergency = 0m, John = 15m, Bruce = 30m.");
  } else {
    throw new Error("❌ Priority queue wait preemption failed.");
  }

  // 4. Test Event handler routing (mocked dispatch)
  console.log("Test 4: Simulating Appointment Cancelled event to trigger waitlist promotion job...");
  const dummyAppointment: Appointment = {
    id: "appt-12345",
    hospitalId: "hosp-1",
    departmentId: "dept-cardio",
    patientId: "patient-john",
    doctorId: "doc-house",
    roomId: "room-1",
    startTime: new Date(),
    endTime: new Date(),
    status: AppointmentStatus.CONFIRMED,
    type: AppointmentType.IN_PERSON,
    notes: "",
    meetingLink: "",
    version: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null
  };

  // Dispatch Appointment Cancelled event
  const cancelEvent = new AppointmentCancelledEvent("hosp-1", dummyAppointment, "user-admin", "Patient request");
  await DomainEvents.dispatch(cancelEvent);
  console.log("✅ AppointmentCancelledEvent dispatched successfully. Queued handlers processed.");

  console.log("=========================================");
  console.log("🎉 All Queue & Event Handler Unit Tests Passed!");
  console.log("=========================================");
  
  // Explicit exit since workers are loaded and keeping thread open
  process.exit(0);
}

runTests().catch(err => {
  console.error("Test runner encountered error:", err);
  process.exit(1);
});
