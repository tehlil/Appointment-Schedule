import { Request, Response } from "express";
import { HospitalService } from "../../application/services/HospitalService";
import { PrismaHospitalRepository } from "../../infrastructure/database/PrismaHospitalRepository";
import { createHospitalSchema, updateHospitalSchema, createDepartmentSchema, createRoomSchema } from "../validators/HospitalValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";

const hospitalRepo = new PrismaHospitalRepository();
const hospitalService = new HospitalService(hospitalRepo);

export class HospitalController {
  public async getHospitalDetails(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      
      // Multi-tenant check: user cannot fetch details of other hospitals unless Super Admin
      if (req.userRole !== "SUPER_ADMIN" && req.hospitalId !== hospitalId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access to other hospital data is denied"
        });
      }

      const hospital = await hospitalService.getHospitalById(hospitalId);
      if (!hospital) {
        return res.status(404).json({
          error: "NotFound",
          message: "Hospital not found"
        });
      }

      return res.json(hospital);
    } catch (error: any) {
      AppLogger.error("HospitalDetails controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async getHospitalsList(req: Request, res: Response) {
    try {
      // Only Super Admins can list all hospitals
      if (req.userRole !== "SUPER_ADMIN") {
        if (req.hospitalId) {
          // Fallback: Return only the user's hospital in a list
          const hospital = await hospitalService.getHospitalById(req.hospitalId);
          return res.json(hospital ? [hospital] : []);
        }
        return res.status(403).json({
          error: "Forbidden",
          message: "Only Super Admins can list all hospitals"
        });
      }

      const hospitals = await hospitalService.getAllHospitals();
      return res.json(hospitals);
    } catch (error: any) {
      AppLogger.error("HospitalsList controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async createHospital(req: Request, res: Response) {
    try {
      if (req.userRole !== "SUPER_ADMIN") {
        return res.status(403).json({
          error: "Forbidden",
          message: "Only Super Admins can create new hospitals"
        });
      }

      const validatedData = createHospitalSchema.parse(req.body);
      const hospital = await hospitalService.createHospital(validatedData);
      return res.status(201).json(hospital);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async updateHospital(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;

      if (req.userRole !== "SUPER_ADMIN" && req.hospitalId !== hospitalId) {
        return res.status(403).json({
          error: "Forbidden",
          message: "Access denied"
        });
      }

      const validatedData = updateHospitalSchema.parse(req.body);
      const hospital = await hospitalService.updateHospital(hospitalId, validatedData);
      return res.json(hospital);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async getDepartmentsList(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      const departments = await hospitalService.getDepartments(hospitalId);
      return res.json(departments);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async createDepartment(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      const validatedData = createDepartmentSchema.parse(req.body);
      
      const department = await hospitalService.createDepartment(hospitalId, validatedData);
      return res.status(201).json(department);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async getRoomsList(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      const rooms = await hospitalService.getRooms(hospitalId);
      return res.json(rooms);
    } catch (error: any) {
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async createRoom(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId;
      const { name, departmentId } = createRoomSchema.parse(req.body);

      const room = await hospitalService.createRoom(hospitalId, departmentId, name);
      return res.status(201).json(room);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }
}
