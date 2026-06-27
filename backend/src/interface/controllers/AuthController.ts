import { Request, Response } from "express";
import { AuthService } from "../../application/services/AuthService";
import { PrismaUserRepository } from "../../infrastructure/database/PrismaUserRepository";
import { loginSchema, registerSchema, refreshSchema } from "../validators/AuthValidator";
import { AppLogger } from "../../infrastructure/logger/Logger";

const userRepo = new PrismaUserRepository();
const authService = new AuthService(userRepo);

export class AuthController {
  /**
   * Register a new user profile.
   */
  public async register(req: Request, res: Response) {
    try {
      const validatedData = registerSchema.parse(req.body);
      
      // If registering a non-patient, verify that requester is authorized (HOSPITAL_ADMIN or SUPER_ADMIN)
      // For general registration (e.g. patients registering online), role defaults to PATIENT.
      if (validatedData.role !== "PATIENT") {
        if (!req.userId || (req.userRole !== "SUPER_ADMIN" && req.userRole !== "HOSPITAL_ADMIN")) {
          return res.status(403).json({
            error: "Forbidden",
            message: "Only administrators can register staff users"
          });
        }
      }

      const user = await authService.register(validatedData);
      
      return res.status(201).json({
        message: "Registration successful",
        user
      });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({
          error: "ValidationError",
          details: error.errors
        });
      }
      
      AppLogger.error("Registration controller failure", error);
      return res.status(400).json({
        error: "BadRequest",
        message: error.message || "Registration failed"
      });
    }
  }

  /**
   * Authenticate email and password, returning tokens.
   */
  public async login(req: Request, res: Response) {
    try {
      const credentials = loginSchema.parse(req.body);
      const result = await authService.login(credentials);
      
      return res.json({
        message: "Login successful",
        ...result
      });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({
          error: "ValidationError",
          details: error.errors
        });
      }
      
      AppLogger.warn("Failed login attempt", { email: req.body?.email, error: error.message });
      return res.status(401).json({
        error: "Unauthorized",
        message: error.message || "Invalid credentials"
      });
    }
  }

  /**
   * Refresh access and refresh tokens.
   */
  public async refresh(req: Request, res: Response) {
    try {
      const { refreshToken } = refreshSchema.parse(req.body);
      const tokens = await authService.refresh(refreshToken);
      
      return res.json({
        message: "Tokens refreshed successfully",
        ...tokens
      });
    } catch (error: any) {
      if (error.name === "ZodError") {
        return res.status(400).json({
          error: "ValidationError",
          details: error.errors
        });
      }
      
      AppLogger.warn("Token refresh failure", { error: error.message });
      return res.status(401).json({
        error: "Unauthorized",
        message: error.message || "Session refresh failed"
      });
    }
  }

  /**
   * Destroy user session refresh token.
   */
  public async logout(req: Request, res: Response) {
    try {
      const { refreshToken } = refreshSchema.parse(req.body);
      await authService.logout(refreshToken);
      
      return res.json({
        message: "Logout successful"
      });
    } catch (error: any) {
      AppLogger.error("Logout handler failure", error);
      return res.status(400).json({
        error: "BadRequest",
        message: "Logout failed"
      });
    }
  }
}
