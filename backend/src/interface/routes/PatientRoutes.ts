import { Router } from "express";
import { PatientController } from "../controllers/PatientController";
import { authenticate, requireTenantAccess } from "../middlewares/AuthMiddleware";

const router = Router({ mergeParams: true });
const controller = new PatientController();

// Staff queries patients list
router.get("/", authenticate, requireTenantAccess, (req, res) => controller.getPatientsList(req, res));

// Profile details and updates
router.get("/:id", authenticate, (req, res) => controller.getPatientDetails(req, res));
router.put("/:id", authenticate, (req, res) => controller.updatePatient(req, res));

export default router;
