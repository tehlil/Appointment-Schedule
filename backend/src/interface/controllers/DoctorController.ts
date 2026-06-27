import { Request, Response } from "express";
import { DoctorService } from "../../application/services/DoctorService";
import { PrismaDoctorRepository } from "../../infrastructure/database/PrismaDoctorRepository";
import { AuthService } from "../../application/services/AuthService";
import { PrismaUserRepository } from "../../infrastructure/database/PrismaUserRepository";
import { updateDoctorProfileSchema, setDoctorAvailabilitySchema } from "../validators/DoctorValidator";
import { registerSchema } from "../validators/AuthValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";
import { Role } from "@prisma/client";

const doctorRepo = new PrismaDoctorRepository();
const doctorService = new DoctorService(doctorRepo);
const userRepo = new PrismaUserRepository();
const authService = new AuthService(userRepo);

export class DoctorController {
  public async getDoctorsList(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      const departmentId = req.query.departmentId as string;
      const doctors = await doctorService.getDoctors(hospitalId, departmentId);
      
      // Strip password hashes from nested user objects if present
      const safeDoctors = doctors.map(d => {
        const { user } = d as any;
        if (user) {
          const { passwordHash: _, ...safeUser } = user;
          return { ...d, user: safeUser };
        }
        return d;
      });

      return res.json(safeDoctors);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async getDoctorDetails(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const doctor = await doctorService.getDoctorById(id);
      
      if (!doctor) {
        return res.status(404).json({ error: "NotFound", message: "Doctor profile not found" });
      }

      // Verify tenant isolation
      if (req.userRole !== "SUPER_ADMIN" && doctor.hospitalId !== req.hospitalId) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied" });
      }

      // Strip password
      const { user } = doctor as any;
      if (user) {
        const { passwordHash: _, ...safeUser } = user;
        (doctor as any).user = safeUser;
      }

      return res.json(doctor);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  /**
   * Registers a User with role DOCTOR and creates their Doctor profile in one transaction.
   */
  public async createDoctor(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      
      // Enforce Zod registration inputs (defaults to DOCTOR role check)
      const registerData = registerSchema.parse({
        ...req.body,
        hospitalId,
        role: Role.DOCTOR
      });

      const { specialization, qualifications, biography } = req.body;
      if (!specialization || !qualifications) {
        return res.status(400).json({
          error: "ValidationError",
          message: "Specialization and qualifications are required to build a doctor profile"
        });
      }

      // 1. Create User via auth service
      const user = await authService.register(registerData);

      // 2. Create Doctor profile linked to user
      const doctor = await doctorService.createDoctorProfile({
        userId: user.id,
        hospitalId,
        departmentId: req.body.departmentId,
        specialization,
        qualifications,
        biography
      });

      return res.status(201).json({
        message: "Doctor profile created successfully",
        doctor: {
          ...doctor,
          user
        }
      });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("Create doctor profile failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async updateDoctor(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = updateDoctorProfileSchema.parse(req.body);

      // Retrieve doctor profile to verify tenant context
      const doctor = await doctorService.getDoctorById(id);
      if (!doctor) {
        return res.status(404).json({ error: "NotFound", message: "Doctor profile not found" });
      }

      // Authorization guard: Doctors can update their own, Hospital Admin can update, Super Admin can update
      const isOwnProfile = req.userId === doctor.userId;
      const isAdminOfTenant = req.userRole === "HOSPITAL_ADMIN" && req.hospitalId === doctor.hospitalId;
      const isSuperAdmin = req.userRole === "SUPER_ADMIN";

      if (!isOwnProfile && !isAdminOfTenant && !isSuperAdmin) {
        return res.status(403).json({ error: "Forbidden", message: "You do not have permission to edit this profile" });
      }

      // Retrieve expected version for Optimistic Concurrency Control
      // Read from custom header or body
      const versionHeader = req.headers["x-expected-version"] || req.body.version;
      const expectedVersion = versionHeader ? parseInt(versionHeader as string, 10) : undefined;

      const updatedDoctor = await doctorService.updateDoctorProfile(id, validatedData, expectedVersion);
      return res.json(updatedDoctor);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      if (error.message.startsWith("ConcurrencyConflict")) {
        return res.status(409).json({ error: "Conflict", message: error.message });
      }
      AppLogger.error("Update doctor profile failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async getDoctorAvailability(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const rules = await doctorService.getAvailability(id);
      return res.json(rules);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async setDoctorAvailability(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const doctor = await doctorService.getDoctorById(id);
      if (!doctor) {
        return res.status(404).json({ error: "NotFound", message: "Doctor not found" });
      }

      // Authorization guard: Only the doctor themselves or their Hospital Admin can change schedules
      const isOwnProfile = req.userId === doctor.userId;
      const isAdminOfTenant = req.userRole === "HOSPITAL_ADMIN" && req.hospitalId === doctor.hospitalId;
      const isSuperAdmin = req.userRole === "SUPER_ADMIN";

      if (!isOwnProfile && !isAdminOfTenant && !isSuperAdmin) {
        return res.status(403).json({ error: "Forbidden", message: "You do not have permission to modify this doctor's availability" });
      }

      const { rules } = setDoctorAvailabilitySchema.parse(req.body);
      await doctorService.setAvailability(id, rules);
      
      return res.json({ message: "Doctor availability schedules updated successfully" });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("Set doctor availability failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }
}
