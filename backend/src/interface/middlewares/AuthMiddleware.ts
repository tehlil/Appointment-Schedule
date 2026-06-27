import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { Role } from "@prisma/client";
import { AppLogger } from "../../infrastructure/logger/Logger";

interface TokenPayload {
  sub: string;
  email: string;
  role: Role;
  hospitalId?: string;
}

/**
 * Main authentication middleware to verify the access token.
 */
export function authenticate(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({
      error: "Unauthorized",
      message: "Access token is missing or invalid"
    });
    return;
  }

  const token = authHeader.split(" ")[1];
  const accessSecret = process.env.JWT_ACCESS_SECRET || "dev_access_token_secret_12345";

  try {
    const decoded = jwt.verify(token, accessSecret) as TokenPayload;
    
    req.userId = decoded.sub;
    req.userRole = decoded.role;
    
    // Inject hospitalId tenant context from token claims if present
    if (decoded.hospitalId) {
      req.hospitalId = decoded.hospitalId;
    }

    next();
  } catch (error) {
    AppLogger.warn("Access token verification failed", { error: error instanceof Error ? error.message : error });
    res.status(401).json({
      error: "Unauthorized",
      message: "Access token is expired or invalid"
    });
    return;
  }
}

/**
 * RBAC middleware to restrict access to specific roles.
 */
export function requireRoles(allowedRoles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.userId || !req.userRole) {
      res.status(401).json({
        error: "Unauthorized",
        message: "Authentication required"
      });
      return;
    }

    const hasRole = allowedRoles.includes(req.userRole as Role);
    if (!hasRole) {
      AppLogger.warn(`RBAC access denied for user ${req.userId} (Role: ${req.userRole})`);
      res.status(403).json({
        error: "Forbidden",
        message: "You do not have permission to access this resource"
      });
      return;
    }

    next();
  };
}

/**
 * Tenant Isolation Guard middleware.
 * Ensures the authenticated user only accesses resources within their own hospital,
 * unless they are a SUPER_ADMIN who has global bypass access.
 *
 * Usage example:
 * app.get('/api/v1/hospitals/:hospitalId/appointments', authenticate, requireTenantAccess, controller)
 */
export function requireTenantAccess(req: Request, res: Response, next: NextFunction) {
  if (!req.userId || !req.userRole) {
    res.status(401).json({
      error: "Unauthorized",
      message: "Authentication required"
    });
    return;
  }

  // Super Admin can access all tenants
  if (req.userRole === Role.SUPER_ADMIN) {
    next();
    return;
  }

  // Get hospitalId from route parameter or query parameter or body
  const routeHospitalId = req.params.hospitalId || req.query.hospitalId as string || req.body.hospitalId;

  // If a specific hospital ID is targeted, verify it matches the user's hospital context
  if (routeHospitalId && req.hospitalId && routeHospitalId !== req.hospitalId) {
    AppLogger.warn(`Tenant leakage blocked: User ${req.userId} from hospital ${req.hospitalId} attempted to access hospital ${routeHospitalId}`);
    res.status(403).json({
      error: "Forbidden",
      message: "Access denied. Multi-tenant isolation violation."
    });
    return;
  }

  // Ensure request hospital context is set to user's tenant context
  if (!req.hospitalId) {
    res.status(403).json({
      error: "Forbidden",
      message: "Access denied. Hospital context is missing."
    });
    return;
  }

  next();
}
