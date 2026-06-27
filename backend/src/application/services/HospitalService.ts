import { Hospital, Department, Room } from "@prisma/client";
import { IHospitalRepository } from "../repositories/IHospitalRepository";
import { AppLogger } from "../../infrastructure/logger/Logger";

export class HospitalService {
  private hospitalRepo: IHospitalRepository;

  constructor(hospitalRepo: IHospitalRepository) {
    this.hospitalRepo = hospitalRepo;
  }

  public async getHospitalById(id: string): Promise<Hospital | null> {
    return await this.hospitalRepo.findById(id);
  }

  public async getHospitalByDomain(domain: string): Promise<Hospital | null> {
    return await this.hospitalRepo.findByDomain(domain);
  }

  public async getAllHospitals(): Promise<Hospital[]> {
    return await this.hospitalRepo.findAll();
  }

  public async createHospital(data: { name: string; address?: string; phone?: string; domain: string }): Promise<Hospital> {
    const existing = await this.hospitalRepo.findByDomain(data.domain);
    if (existing) {
      throw new Error("Hospital domain already registered");
    }
    AppLogger.info(`Creating hospital: ${data.name} (${data.domain})`);
    return await this.hospitalRepo.create(data);
  }

  public async updateHospital(id: string, data: Partial<{ name: string; address: string; phone: string; domain: string; isActive: boolean }>): Promise<Hospital> {
    AppLogger.info(`Updating hospital ID: ${id}`);
    return await this.hospitalRepo.update(id, data);
  }

  public async getDepartments(hospitalId: string): Promise<Department[]> {
    return await this.hospitalRepo.findDepartmentsByHospital(hospitalId);
  }

  public async createDepartment(hospitalId: string, data: { name: string; description?: string }): Promise<Department> {
    AppLogger.info(`Creating department: ${data.name} in Hospital: ${hospitalId}`);
    return await this.hospitalRepo.createDepartment(hospitalId, data);
  }

  public async getRooms(hospitalId: string): Promise<Room[]> {
    return await this.hospitalRepo.findRoomsByHospital(hospitalId);
  }

  public async getRoomsByDepartment(departmentId: string): Promise<Room[]> {
    return await this.hospitalRepo.findRoomsByDepartment(departmentId);
  }

  public async createRoom(hospitalId: string, departmentId: string, name: string): Promise<Room> {
    const dept = await this.hospitalRepo.findDepartmentById(departmentId);
    if (!dept || dept.hospitalId !== hospitalId) {
      throw new Error("Department not found or belongs to a different hospital");
    }
    AppLogger.info(`Creating Room: ${name} in Department: ${departmentId}`);
    return await this.hospitalRepo.createRoom(hospitalId, departmentId, name);
  }
}
