import { Router } from "express";
import { AuthController } from "../controllers/AuthController";
import { authenticate } from "../middlewares/AuthMiddleware";

const router = Router();
const controller = new AuthController();

// Public auth endpoints
router.post("/register", (req, res) => controller.register(req, res));
router.post("/login", (req, res) => controller.login(req, res));
router.post("/refresh", (req, res) => controller.refresh(req, res));
router.post("/logout", (req, res) => controller.logout(req, res));

// Authenticated helper to verify token session status
router.get("/me", authenticate, (req, res) => {
  res.json({
    userId: req.userId,
    role: req.userRole,
    hospitalId: req.hospitalId
  });
});

export default router;
