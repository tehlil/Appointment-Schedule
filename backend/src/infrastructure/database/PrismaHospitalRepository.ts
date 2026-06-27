import { Hospital, Department, Room } from "@prisma/client";
import { prisma } from "./PrismaClient";
import { IHospitalRepository } from "../../application/repositories/IHospitalRepository";

export class PrismaHospitalRepository implements IHospitalRepository {
  public async findById(id: string): Promise<Hospital | null> {
    return await prisma.hospital.findFirst({
      where: { id, deletedAt: null }
    });
  }

  public async findByDomain(domain: string): Promise<Hospital | null> {
    return await prisma.hospital.findFirst({
      where: { domain, deletedAt: null }
    });
  }

  public async findAll(): Promise<Hospital[]> {
    return await prisma.hospital.findMany({
      where: { deletedAt: null }
    });
  }

  public async create(data: { name: string; address?: string; phone?: string; domain: string }): Promise<Hospital> {
    return await prisma.hospital.create({
      data
    });
  }

  public async update(id: string, data: Partial<{ name: string; address: string; phone: string; domain: string; isActive: boolean }>): Promise<Hospital> {
    return await prisma.hospital.update({
      where: { id },
      data
    });
  }

  public async findDepartmentById(id: string): Promise<Department | null> {
    return await prisma.department.findFirst({
      where: { id, deletedAt: null }
    });
  }

  public async findDepartmentsByHospital(hospitalId: string): Promise<Department[]> {
    return await prisma.department.findMany({
      where: { hospitalId, deletedAt: null }
    });
  }

  public async createDepartment(hospitalId: string, data: { name: string; description?: string }): Promise<Department> {
    return await prisma.department.create({
      data: {
        hospitalId,
        ...data
      }
    });
  }

  public async findRoomsByHospital(hospitalId: string): Promise<Room[]> {
    return await prisma.room.findMany({
      where: { hospitalId, deletedAt: null }
    });
  }

  public async findRoomsByDepartment(departmentId: string): Promise<Room[]> {
    return await prisma.room.findMany({
      where: { departmentId, deletedAt: null }
    });
  }

  public async createRoom(hospitalId: string, departmentId: string, name: string): Promise<Room> {
    return await prisma.room.create({
      data: {
        hospitalId,
        departmentId,
        name
      }
    });
  }
}
