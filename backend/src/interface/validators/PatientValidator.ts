import { z } from "zod";

export const insuranceInfoSchema = z.object({
  provider: z.string().min(1, "Insurance provider is required"),
  policyNumber: z.string().min(1, "Policy number is required"),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expiry date must be in YYYY-MM-DD format").optional()
}).optional().nullable();

export const emergencyContactSchema = z.object({
  name: z.string().min(1, "Emergency contact name is required"),
  relationship: z.string().min(1, "Relationship is required"),
  phone: z.string().min(5, "Valid phone number is required")
}).optional().nullable();

export const updatePatientProfileSchema = z.object({
  firstName: z.string().min(1).optional(),
  lastName: z.string().min(1).optional(),
  medicalHistory: z.object({
    bloodType: z.string().optional(),
    allergies: z.array(z.string()).optional(),
    chronicConditions: z.array(z.string()).optional()
  }).optional().nullable(),
  insuranceInfo: insuranceInfoSchema,
  emergencyContact: emergencyContactSchema
});
