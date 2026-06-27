import { Router } from "express";
import { AppointmentController } from "../controllers/AppointmentController";
import { authenticate, requireTenantAccess } from "../middlewares/AuthMiddleware";

const router = Router({ mergeParams: true });
const controller = new AppointmentController();

// Slots discovery (Publicly queryable or authenticated)
router.get("/slots", authenticate, (req, res) => controller.getAvailableSlots(req, res));

// Appointments CRUD
router.get("/", authenticate, requireTenantAccess, (req, res) => controller.getAppointmentsList(req, res));
router.post("/", authenticate, requireTenantAccess, (req, res) => controller.bookAppointment(req, res));

router.get("/:id", authenticate, (req, res) => controller.getAppointmentDetails(req, res));
router.put("/:id/reschedule", authenticate, (req, res) => controller.rescheduleAppointment(req, res));
router.put("/:id/cancel", authenticate, (req, res) => controller.cancelAppointment(req, res));

export default router;
