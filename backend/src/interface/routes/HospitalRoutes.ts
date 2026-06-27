import { Router } from "express";
import { HospitalController } from "../controllers/HospitalController";
import { authenticate, requireRoles, requireTenantAccess } from "../middlewares/AuthMiddleware";
import { Role } from "@prisma/client";

const router = Router();
const controller = new HospitalController();

// 1. Hospital CRUD
router.get("/", authenticate, (req, res) => controller.getHospitalsList(req, res));
router.post("/", authenticate, requireRoles([Role.SUPER_ADMIN]), (req, res) => controller.createHospital(req, res));
router.get("/:hospitalId", authenticate, requireTenantAccess, (req, res) => controller.getHospitalDetails(req, res));
router.put("/:hospitalId", authenticate, requireRoles([Role.SUPER_ADMIN, Role.HOSPITAL_ADMIN]), requireTenantAccess, (req, res) => controller.updateHospital(req, res));

// 2. Department routes
router.get("/:hospitalId/departments", authenticate, requireTenantAccess, (req, res) => controller.getDepartmentsList(req, res));
router.post("/:hospitalId/departments", authenticate, requireRoles([Role.SUPER_ADMIN, Role.HOSPITAL_ADMIN]), requireTenantAccess, (req, res) => controller.createDepartment(req, res));

// 3. Room routes
router.get("/:hospitalId/rooms", authenticate, requireTenantAccess, (req, res) => controller.getRoomsList(req, res));
router.post("/:hospitalId/rooms", authenticate, requireRoles([Role.SUPER_ADMIN, Role.HOSPITAL_ADMIN]), requireTenantAccess, (req, res) => controller.createRoom(req, res));

export default router;
