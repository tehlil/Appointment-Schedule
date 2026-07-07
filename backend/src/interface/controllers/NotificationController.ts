import { Request, Response } from "express";
import { prisma } from "../../infrastructure/database/PrismaClient";
import { AppLogger } from "../../infrastructure/logger/Logger";

export class NotificationController {
  public async getNotifications(req: Request, res: Response) {
    try {
      const userId = req.userId;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized", message: "User context is required" });
      }

      // Query database for recent notifications associated with this user
      const notifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        take: 20 // Limit to last 20 notifications
      });

      return res.json(notifications);
    } catch (error: any) {
      AppLogger.error("GetNotifications controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }

  public async markAsRead(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const updated = await prisma.notification.update({
        where: { id },
        data: { status: "READ" } // Status transition to READ
      });
      return res.json(updated);
    } catch (error: any) {
      AppLogger.error("MarkAsRead controller failure", error);
      return res.status(500).json({ error: "InternalServerError", message: error.message });
    }
  }
}
