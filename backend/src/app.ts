import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import dotenv from "dotenv";
import { RedisService } from "./infrastructure/cache/RedisService";
import { AppLogger } from "./infrastructure/logger/Logger";
import { tenantMiddleware } from "./interface/middlewares/TenantMiddleware";
import authRouter from "./interface/routes/AuthRoutes";
import hospitalRouter from "./interface/routes/HospitalRoutes";
import doctorRouter from "./interface/routes/DoctorRoutes";
import patientRouter from "./interface/routes/PatientRoutes";
import appointmentRouter from "./interface/routes/AppointmentRoutes";
import queueRouter from "./interface/routes/QueueRoutes";
import notificationRouter from "./interface/routes/NotificationRoutes";
import { prisma } from "./infrastructure/database/PrismaClient";

dotenv.config();

const app = express();

// 1. Global Middlewares
app.use(cors());
app.use(express.json());
app.use(tenantMiddleware);

// Request logger middleware
app.use((req: Request, _res: Response, next: NextFunction) => {
  AppLogger.info(`HTTP ${req.method} ${req.url}`, {
    method: req.method,
    url: req.url,
    ip: req.ip,
    hospitalId: req.hospitalId
  });
  next();
});

// 2. Health Endpoint
app.get("/health", async (_req: Request, res: Response) => {
  const healthCheck: Record<string, any> = {
    status: "UP",
    timestamp: new Date().toISOString(),
    services: {
      server: "UP"
    }
  };

  // Check Database connection
  try {
    await prisma.$queryRaw`SELECT 1`;
    healthCheck.services.database = "UP";
  } catch (error) {
    healthCheck.status = "DOWN";
    healthCheck.services.database = "DOWN";
    AppLogger.error("Healthcheck: Database connection failed", error);
  }

  // Check Redis connection
  try {
    const redisClient = RedisService.getClient();
    const redisPing = await redisClient.ping();
    healthCheck.services.redis = redisPing === "PONG" ? "UP" : "DOWN";
    if (redisPing !== "PONG") {
      healthCheck.status = "DOWN";
    }
  } catch (error) {
    healthCheck.status = "DOWN";
    healthCheck.services.redis = "DOWN";
    AppLogger.error("Healthcheck: Redis connection failed", error);
  }

  const statusCode = healthCheck.status === "UP" ? 200 : 503;
  res.status(statusCode).json(healthCheck);
});

// 3. Simple routes for testing foundation
app.get("/api/v1", (req: Request, res: Response) => {
  res.json({
    message: "Healthcare Appointment Scheduling API",
    version: "1.0.0",
    tenantContext: req.hospitalId || "Global (No Tenant)"
  });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/hospitals", hospitalRouter);
app.use("/api/v1/hospitals/:hospitalId/doctors", doctorRouter);
app.use("/api/v1/hospitals/:hospitalId/patients", patientRouter);
app.use("/api/v1/hospitals/:hospitalId/appointments", appointmentRouter);
app.use("/api/v1/doctors", doctorRouter);
app.use("/api/v1/patients", patientRouter);
app.use("/api/v1/appointments", appointmentRouter);
app.use("/api/v1/hospitals/:hospitalId/queues", queueRouter);
app.use("/api/v1/queues", queueRouter);
app.use("/api/v1/notifications", notificationRouter);

// 4. Error Handling Middleware
app.use((err: Error, req: Request, res: Response, _next: NextFunction) => {
  AppLogger.error("Unhandled API error occurred", err, {
    method: req.method,
    url: req.url
  });

  res.status(500).json({
    error: "InternalServerError",
    message: process.env.NODE_ENV === "production" ? "An unexpected error occurred" : err.message
  });
});

export { app, prisma };
