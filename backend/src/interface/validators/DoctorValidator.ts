import { z } from "zod";

export const updateDoctorProfileSchema = z.object({
  specialization: z.string().min(2, "Specialization is required").optional(),
  qualifications: z.string().min(2, "Qualifications are required").optional(),
  biography: z.string().optional(),
  isActive: z.boolean().optional()
});

export const availabilityRuleSchema = z.object({
  dayOfWeek: z.number().min(0).max(6, "Day of week must be between 0 (Sunday) and 6 (Saturday)"),
  startTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Start time must be in HH:MM format"),
  endTime: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "End time must be in HH:MM format"),
  isBlocked: z.boolean().default(false),
  reason: z.string().optional().nullable()
});

export const setDoctorAvailabilitySchema = z.object({
  rules: z.array(availabilityRuleSchema)
});
