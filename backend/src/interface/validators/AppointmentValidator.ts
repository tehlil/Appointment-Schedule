import { z } from "zod";
import { AppointmentType } from "@prisma/client";

export const bookAppointmentSchema = z.object({
  hospitalId: z.string().uuid("Invalid hospital ID"),
  departmentId: z.string().uuid("Invalid department ID"),
  patientId: z.string().uuid("Invalid patient ID"),
  doctorId: z.string().uuid("Invalid doctor ID"),
  roomId: z.string().uuid("Invalid room ID").optional().nullable(),
  startTime: z.string().datetime("Start time must be a valid ISO datetime string"),
  endTime: z.string().datetime("End time must be a valid ISO datetime string"),
  type: z.nativeEnum(AppointmentType).default(AppointmentType.IN_PERSON),
  notes: z.string().optional().nullable()
});

export const rescheduleAppointmentSchema = z.object({
  startTime: z.string().datetime("Start time must be a valid ISO datetime string"),
  endTime: z.string().datetime("End time must be a valid ISO datetime string"),
  version: z.number().int("Version must be an integer").optional()
});

export const queryAvailableSlotsSchema = z.object({
  doctorId: z.string().uuid("Invalid doctor ID"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"),
  duration: z.string().regex(/^\d+$/, "Duration must be an integer").optional().transform(val => val ? parseInt(val, 10) : 30)
});
