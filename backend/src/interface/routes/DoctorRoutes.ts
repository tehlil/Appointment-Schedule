import { Router } from "express";
import { DoctorController } from "../controllers/DoctorController";
import { authenticate, requireRoles, requireTenantAccess } from "../middlewares/AuthMiddleware";
import { Role } from "@prisma/client";

const router = Router({ mergeParams: true }); // Merge params to access hospitalId from parent route if mounted nested
const controller = new DoctorController();

// Lists all doctors for a hospital
router.get("/", authenticate, requireTenantAccess, (req, res) => controller.getDoctorsList(req, res));

// Admin creates a Doctor user and profile
router.post("/", authenticate, requireRoles([Role.SUPER_ADMIN, Role.HOSPITAL_ADMIN]), requireTenantAccess, (req, res) => controller.createDoctor(req, res));

// Profile details
router.get("/:id", authenticate, (req, res) => controller.getDoctorDetails(req, res));
router.put("/:id", authenticate, (req, res) => controller.updateDoctor(req, res));

// Availability Rule configurations
router.get("/:id/availability", authenticate, (req, res) => controller.getDoctorAvailability(req, res));
router.post("/:id/availability", authenticate, (req, res) => controller.setDoctorAvailability(req, res));

export default router;
