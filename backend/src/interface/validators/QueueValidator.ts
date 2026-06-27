import { z } from "zod";
import { PriorityType, QueueEntryStatus } from "@prisma/client";

export const joinQueueSchema = z.object({
  hospitalId: z.string().uuid("Invalid hospital ID"),
  departmentId: z.string().uuid("Invalid department ID"),
  doctorId: z.string().uuid("Invalid doctor ID").optional().nullable(),
  patientId: z.string().uuid("Invalid patient ID"),
  appointmentId: z.string().uuid("Invalid appointment ID").optional().nullable(),
  priority: z.nativeEnum(PriorityType).default(PriorityType.NORMAL)
});

export const updateQueueStatusSchema = z.object({
  status: z.nativeEnum(QueueEntryStatus)
});
