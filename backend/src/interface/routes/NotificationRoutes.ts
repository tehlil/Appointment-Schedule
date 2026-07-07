import { Router } from "express";
import { NotificationController } from "../controllers/NotificationController";
import { authenticate } from "../middlewares/AuthMiddleware";

const router = Router();
const controller = new NotificationController();

router.get("/", authenticate, (req, res) => controller.getNotifications(req, res));
router.put("/:id/read", authenticate, (req, res) => controller.markAsRead(req, res));

export default router;
