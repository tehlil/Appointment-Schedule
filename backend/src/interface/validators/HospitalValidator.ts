import { z } from "zod";

export const createHospitalSchema = z.object({
  name: z.string().min(2, "Hospital name is required"),
  address: z.string().optional(),
  phone: z.string().optional(),
  domain: z.string().min(3, "Domain name is required").toLowerCase()
});

export const updateHospitalSchema = createHospitalSchema.partial();

export const createDepartmentSchema = z.object({
  name: z.string().min(2, "Department name is required"),
  description: z.string().optional()
});

export const updateDepartmentSchema = createDepartmentSchema.partial();

export const createRoomSchema = z.object({
  name: z.string().min(1, "Room name is required"),
  departmentId: z.string().uuid("Invalid department ID")
});
