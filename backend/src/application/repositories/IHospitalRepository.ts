import { Hospital, Department, Room } from "@prisma/client";

export interface IHospitalRepository {
  findById(id: string): Promise<Hospital | null>;
  findByDomain(domain: string): Promise<Hospital | null>;
  findAll(): Promise<Hospital[]>;
  create(data: { name: string; address?: string; phone?: string; domain: string }): Promise<Hospital>;
  update(id: string, data: Partial<{ name: string; address: string; phone: string; domain: string; isActive: boolean }>): Promise<Hospital>;
  
  findDepartmentById(id: string): Promise<Department | null>;
  findDepartmentsByHospital(hospitalId: string): Promise<Department[]>;
  createDepartment(hospitalId: string, data: { name: string; description?: string }): Promise<Department>;
  
  findRoomsByHospital(hospitalId: string): Promise<Room[]>;
  findRoomsByDepartment(departmentId: string): Promise<Room[]>;
  createRoom(hospitalId: string, departmentId: string, name: string): Promise<Room>;
}
