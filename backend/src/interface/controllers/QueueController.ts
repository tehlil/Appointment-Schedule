import { Request, Response } from "express";
import { QueueService } from "../../application/services/QueueService";
import { PrismaQueueRepository } from "../../infrastructure/database/PrismaQueueRepository";
import { joinQueueSchema, updateQueueStatusSchema } from "../validators/QueueValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";

const queueRepo = new PrismaQueueRepository();
const queueService = new QueueService(queueRepo);

export class QueueController {
  public async getQueueDetails(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      const departmentId = req.query.departmentId as string;
      const doctorId = req.query.doctorId as string;
      
      if (!departmentId) {
        return res.status(400).json({ error: "BadRequest", message: "Department ID is required" });
      }

      const date = req.query.date ? new Date(req.query.date as string) : new Date();
      const queue = await queueService.getActiveQueue(hospitalId, departmentId, doctorId || null, date);
      
      if (!queue) {
        return res.status(404).json({ error: "NotFound", message: "No active queue found for this day" });
      }

      return res.json(queue);
    } catch (error: any) {
      AppLogger.error("GetQueueDetails controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async joinQueue(req: Request, res: Response) {
    try {
      const hospitalId = req.params.hospitalId || req.hospitalId;
      if (!hospitalId) {
        return res.status(400).json({ error: "BadRequest", message: "Hospital context is required" });
      }

      const validatedData = joinQueueSchema.parse({
        ...req.body,
        hospitalId
      });

      const entry = await queueService.joinQueue({
        hospitalId: validatedData.hospitalId,
        departmentId: validatedData.departmentId,
        doctorId: validatedData.doctorId ?? null,
        patientId: validatedData.patientId,
        appointmentId: validatedData.appointmentId ?? null,
        priority: validatedData.priority
      });
      return res.status(201).json(entry);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("JoinQueue controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }

  public async updateEntryStatus(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = updateQueueStatusSchema.parse(req.body);

      // Only staff roles are allowed to transition patient queue status
      const allowedRoles = ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"];
      if (!allowedRoles.includes(req.userRole || "")) {
        return res.status(403).json({ error: "Forbidden", message: "Access denied. Only clinical staff can manage queues." });
      }

      const updated = await queueService.updateEntryStatus(id, status);
      return res.json(updated);
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({ error: "ValidationError", details: error.errors });
      }
      AppLogger.error("UpdateEntryStatus controller failure", error);
      return res.status(400).json({ error: "BadRequest", message: error.message });
    }
  }
}
