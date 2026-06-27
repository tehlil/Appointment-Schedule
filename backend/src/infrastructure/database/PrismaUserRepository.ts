import { User, RefreshToken } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IUserRepository } from "../../application/repositories/IUserRepository";
import { RegisterInput } from "../../interface/validators/AuthValidator";

export class PrismaUserRepository implements IUserRepository {
  public async findByEmail(email: string): Promise<User | null> {
    return await prisma.user.findFirst({
      where: {
        email,
        deletedAt: null
      }
    });
  }

  public async findById(id: string): Promise<User | null> {
    return await prisma.user.findFirst({
      where: {
        id,
        deletedAt: null
      }
    });
  }

  public async create(data: RegisterInput & { passwordHash: string }): Promise<User> {
    // If patient, we also create their Patient record automatically in transaction!
    // This is clean and ensures database integrity.
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          passwordHash: data.passwordHash,
          firstName: data.firstName,
          lastName: data.lastName,
          role: data.role,
          hospitalId: data.hospitalId,
        }
      });

      if (data.role === "PATIENT" && data.hospitalId) {
        await tx.patient.create({
          data: {
            userId: user.id,
            hospitalId: data.hospitalId,
            medicalHistory: {},
            insuranceInfo: {},
            emergencyContact: {}
          }
        });
      }

      return user;
    });
  }

  public async saveRefreshToken(userId: string, token: string, expiresAt: Date): Promise<RefreshToken> {
    return await prisma.refreshToken.create({
      data: {
        userId,
        token,
        expiresAt
      }
    });
  }

  public async findRefreshToken(token: string): Promise<RefreshToken | null> {
    return await prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true }
    });
  }

  public async deleteRefreshToken(token: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { token }
    });
  }

  public async deleteUserRefreshTokens(userId: string): Promise<void> {
    await prisma.refreshToken.deleteMany({
      where: { userId }
    });
  }
}
