import { Router } from "express";
import { QueueController } from "../controllers/QueueController";
import { authenticate, requireTenantAccess } from "../middlewares/AuthMiddleware";

const router = Router({ mergeParams: true });
const controller = new QueueController();

router.get("/", authenticate, requireTenantAccess, (req, res) => controller.getQueueDetails(req, res));
router.post("/join", authenticate, requireTenantAccess, (req, res) => controller.joinQueue(req, res));
router.put("/entries/:id/status", authenticate, (req, res) => controller.updateEntryStatus(req, res));

export default router;
