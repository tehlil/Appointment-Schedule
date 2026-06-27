import { Request, Response } from "express";
import { PatientService } from "../../application/services/PatientService";
import { PrismaPatientRepository } from "../../infrastructure/database/PrismaPatientRepository";
import { updatePatientProfileSchema } from "../validators/PatientValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";

const patientRepo = new PrismaPatientRepository();
const patientService = new PatientService(patientRepo);

export class PatientController {
  public async getPatientsList(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      // Restrict listing patients to staff roles (HOSPITAL_ADMIN, RECEPTIONIST, DOCTOR, NURSE, SUPER_ADMIN)
      const allowedRoles = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"];
      if (!allowedRoles.includes(req.userRole || "")) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied" });
      }

      const searchQuery = req.query.search as string;
      const patients = await patientService.getPatients(hospitalId, searchQuery);

      // Strip passwords
      const safePatients = patients.map(p => {
        const { user } = p as any;
        if (user) {
          const { passwordHash: _, ...safeUser } = user;
          return { ...p, user: safeUser };
        }
        return p;
      });

      return res.json(safePatients);
    } catch (error: any) {
      AppLogger.error("PatientsList controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async getPatientDetails(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const patient = await patientService.getPatientById(id);
      
      if (!patient) {
        return res.status(404).json({ error: "NotFound", message: "Patient profile not found" });
      }

      // Multi-tenant check
      if (req.userRole !== "SUPER_ADMIN" && patient.hospitalId !== req.hospitalId) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied" });
      }

      // Restrict access to own profile unless staff member
      const isOwnProfile = req.userId === patient.userId;
      const isStaff = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"].includes(req.userRole || "");

      if (!isOwnProfile && !isStaff) {
        return res.status(403).json({ error: "Forbidden", message: "You do not have permission to view this patient details" });
      }

      // Strip password
      const { user } = patient as any;
      if (user) {
        const { passwordHash: _, ...safeUser } = user;
        (patient as any).user = safeUser;
      }

      return res.json(patient);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async updatePatient(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const validatedData = updatePatientProfileSchema.parse(req.body);

      const patient = await patientService.getPatientById(id);
      if (!patient) {
        return res.status(404).json({ error: "NotFound", message: "Patient profile not found" });
      }

      // Authorization: patient can update own details, receptionist/admin can update
      const isOwnProfile = req.userId === patient.userId;
      const isAuthorizedStaff = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST"].includes(req.userRole || "");

      if (!isOwnProfile && !isAuthorizedStaff) {
        return res.status(403).json({ error: "Forbidden", message: "You do not have permission to edit this patient profile" });
      }

      const updatedPatient = await patientService.updatePatientProfile(id, validatedData);
      
      // Strip password
      const { user } = updatedPatient as any;
      if (user) {
        const { passwordHash: _, ...safeUser } = user;
        (updatedPatient as any).user = safeUser;
      }

      return res.json(updatedPatient);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("UpdatePatient controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }
}
