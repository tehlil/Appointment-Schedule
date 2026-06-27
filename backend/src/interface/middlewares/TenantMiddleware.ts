import { Request, Response, NextFunction } from "express";

// Extend Express Request interface to hold custom properties
declare global {
  namespace Express {
    interface Request {
      hospitalId?: string;
      userId?: string;
      userRole?: string;
    }
  }
}

/**
 * Middleware that extracts and validates the multi-tenant context (Hospital ID)
 * from the request headers or subdomains.
 */
export function tenantMiddleware(req: Request, _res: Response, next: NextFunction) {
  // Try to read tenant from X-Hospital-Id header (for internal/API requests)
  // or resolve it via subdomain/hostname (for browser requests)
  const headerTenantId = req.headers["x-hospital-id"] as string;
  
  if (headerTenantId) {
    req.hospitalId = headerTenantId;
    return next();
  }

  // Fallback: Check subdomain if domain-based routing is used
  // e.g. hospitalA.quantforgehealth.com -> hospitalA
  const host = req.headers.host || "";
  const parts = host.split(".");
  if (parts.length > 2) {
    const subdomain = parts[0];
    // In a real system, you would resolve the subdomain to hospitalId from a cache or DB
    // For now we will allow it, or set the subdomain string itself as a placeholder hospitalId
    if (subdomain !== "www" && subdomain !== "app") {
      req.hospitalId = subdomain;
      return next();
    }
  }

  // Some endpoints (like Super Admin endpoints, Auth Login, Email verification) do not require a tenant context upfront.
  // We don't block requests here; route-specific authorization guards will enforce tenant existence where required.
  next();
}
