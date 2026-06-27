import { PrismaClient, Role, AppointmentStatus, AppointmentType, QueueEntryStatus, PriorityType, WaitlistStatus } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Starting database seeding...");

  // Clear existing data (in order of dependencies)
  await prisma.auditLog.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.queueEntry.deleteMany();
  await prisma.queue.deleteMany();
  await prisma.waitlistEntry.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.availabilityRule.deleteMany();
  await prisma.room.deleteMany();
  await prisma.doctor.deleteMany();
  await prisma.patient.deleteMany();
  await prisma.refreshToken.deleteMany();
  await prisma.user.deleteMany();
  await prisma.department.deleteMany();
  await prisma.hospital.deleteMany();

  console.log("Database cleared.");

  // Password hashes
  const defaultPasswordHash = await bcrypt.hash("Password123!", 10);

  // 1. Create Super Admin User (No Hospital context)
  const superAdmin = await prisma.user.create({
    data: {
      email: "superadmin@quantforgehealth.com",
      passwordHash: defaultPasswordHash,
      firstName: "Alex",
      lastName: "Mercer",
      role: Role.SUPER_ADMIN,
      isEmailVerified: true
    }
  });
  console.log(`Seeded Super Admin: ${superAdmin.email}`);

  // 2. Create Hospital Tenants
  const hospitalA = await prisma.hospital.create({
    data: {
      name: "St. Jude Research Hospital",
      address: "262 Danny Thomas Place, Memphis, TN",
      phone: "+1 (901) 595-3300",
      domain: "stjude.quantforgehealth.com",
      isActive: true
    }
  });

  const hospitalB = await prisma.hospital.create({
    data: {
      name: "Metro General Clinic",
      address: "1001 Health Sciences Dr, Los Angeles, CA",
      phone: "+1 (323) 409-1000",
      domain: "metro.quantforgehealth.com",
      isActive: true
    }
  });
  console.log("Seeded Hospitals.");

  // 3. Create Departments for Hospital A
  const cardioDeptA = await prisma.department.create({
    data: {
      hospitalId: hospitalA.id,
      name: "Cardiology",
      description: "Heart and cardiovascular care center"
    }
  });

  const pedsDeptA = await prisma.department.create({
    data: {
      hospitalId: hospitalA.id,
      name: "Pediatrics",
      description: "Children's health and wellness specialist clinic"
    }
  });

  // Create Departments for Hospital B
  const generalDeptB = await prisma.department.create({
    data: {
      hospitalId: hospitalB.id,
      name: "General Medicine",
      description: "Primary care, health screenings, and preventative medicine"
    }
  });
  console.log("Seeded Departments.");

  // 4. Create Consultation Rooms
  const roomCardio1 = await prisma.room.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: cardioDeptA.id,
      name: "Cardiology Suite A"
    }
  });

  const roomPeds1 = await prisma.room.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: pedsDeptA.id,
      name: "Pediatrics Room 101"
    }
  });

  const roomGeneral1 = await prisma.room.create({
    data: {
      hospitalId: hospitalB.id,
      departmentId: generalDeptB.id,
      name: "Examination Room 1"
    }
  });
  console.log("Seeded Consultation Rooms.");

  // 5. Create Staff Users
  // Hospital A Admin
  const adminUserA = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "admin@stjude.org",
      passwordHash: defaultPasswordHash,
      firstName: "Sarah",
      lastName: "Connor",
      role: Role.HOSPITAL_ADMIN,
      isEmailVerified: true
    }
  });

  // Hospital A Receptionist
  const receptionistUserA = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "reception@stjude.org",
      passwordHash: defaultPasswordHash,
      firstName: "Pam",
      lastName: "Beesly",
      role: Role.RECEPTIONIST,
      isEmailVerified: true
    }
  });

  // Hospital B Admin
  const adminUserB = await prisma.user.create({
    data: {
      hospitalId: hospitalB.id,
      email: "admin@metroclinic.org",
      passwordHash: defaultPasswordHash,
      firstName: "Michael",
      lastName: "Scott",
      role: Role.HOSPITAL_ADMIN,
      isEmailVerified: true
    }
  });
  console.log("Seeded Admin and Receptionist staff users.");

  // 6. Create Doctor Users and Profiles
  // Doctor A1 (Cardiology - St. Jude)
  const doctorUserA1 = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "house@stjude.org",
      passwordHash: defaultPasswordHash,
      firstName: "Gregory",
      lastName: "House",
      role: Role.DOCTOR,
      isEmailVerified: true
    }
  });

  const doctorA1 = await prisma.doctor.create({
    data: {
      userId: doctorUserA1.id,
      hospitalId: hospitalA.id,
      departmentId: cardioDeptA.id,
      specialization: "Interventional Cardiology",
      qualifications: "MD, Board Certified in Cardiovascular Disease",
      biography: "Dr. House specializes in complex cardiovascular diagnostics and interventional procedures.",
      isActive: true
    }
  });

  // Doctor A2 (Pediatrics - St. Jude)
  const doctorUserA2 = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "shepherd@stjude.org",
      passwordHash: defaultPasswordHash,
      firstName: "Derek",
      lastName: "Shepherd",
      role: Role.DOCTOR,
      isEmailVerified: true
    }
  });

  const doctorA2 = await prisma.doctor.create({
    data: {
      userId: doctorUserA2.id,
      hospitalId: hospitalA.id,
      departmentId: pedsDeptA.id,
      specialization: "Pediatric Neurology",
      qualifications: "MD, Fellowship in Pediatric Neurosurgery",
      biography: "Dr. Shepherd is a world-renowned specialist in childhood neurological disorders.",
      isActive: true
    }
  });

  // Doctor B1 (General Medicine - Metro)
  const doctorUserB1 = await prisma.user.create({
    data: {
      hospitalId: hospitalB.id,
      email: "grey@metroclinic.org",
      passwordHash: defaultPasswordHash,
      firstName: "Meredith",
      lastName: "Grey",
      role: Role.DOCTOR,
      isEmailVerified: true
    }
  });

  const doctorB1 = await prisma.doctor.create({
    data: {
      userId: doctorUserB1.id,
      hospitalId: hospitalB.id,
      departmentId: generalDeptB.id,
      specialization: "Family Medicine",
      qualifications: "MD, Board Certified in General Medicine",
      biography: "Dr. Grey is dedicated to providing comprehensive family healthcare.",
      isActive: true
    }
  });
  console.log("Seeded Doctors.");

  // 7. Seed Availability Rules for Doctors
  const addAvailabilityRules = async (doctorId: string) => {
    // Standard Mon-Fri 09:00 - 17:00 availability
    const rules = [];
    for (let day = 1; day <= 5; day++) {
      rules.push(
        prisma.availabilityRule.create({
          data: {
            doctorId,
            dayOfWeek: day,
            startTime: "09:00",
            endTime: "12:00",
            isBlocked: false
          }
        }),
        // Lunch Break
        prisma.availabilityRule.create({
          data: {
            doctorId,
            dayOfWeek: day,
            startTime: "12:00",
            endTime: "13:00",
            isBlocked: true,
            reason: "Lunch Break"
          }
        }),
        prisma.availabilityRule.create({
          data: {
            doctorId,
            dayOfWeek: day,
            startTime: "13:00",
            endTime: "17:00",
            isBlocked: false
          }
        })
      );
    }
    await Promise.all(rules);
  };

  await addAvailabilityRules(doctorA1.id);
  await addAvailabilityRules(doctorA2.id);
  await addAvailabilityRules(doctorB1.id);
  console.log("Seeded Doctor Availability Rules.");

  // 8. Create Patient Users and Profiles
  // Patient A1 (St. Jude)
  const patientUserA1 = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "john.doe@gmail.com",
      passwordHash: defaultPasswordHash,
      firstName: "John",
      lastName: "Doe",
      role: Role.PATIENT,
      isEmailVerified: true
    }
  });

  const patientA1 = await prisma.patient.create({
    data: {
      userId: patientUserA1.id,
      hospitalId: hospitalA.id,
      medicalHistory: {
        bloodType: "O+",
        allergies: ["Penicillin"],
        chronicConditions: ["Hypertension"]
      },
      insuranceInfo: {
        provider: "Blue Cross Blue Shield",
        policyNumber: "BCBS-987654321",
        expiryDate: "2027-12-31"
      },
      emergencyContact: {
        name: "Jane Doe",
        relationship: "Spouse",
        phone: "+1 (901) 555-0199"
      }
    }
  });

  // Patient A2 (St. Jude)
  const patientUserA2 = await prisma.user.create({
    data: {
      hospitalId: hospitalA.id,
      email: "bruce.wayne@waynecorp.com",
      passwordHash: defaultPasswordHash,
      firstName: "Bruce",
      lastName: "Wayne",
      role: Role.PATIENT,
      isEmailVerified: true
    }
  });

  const patientA2 = await prisma.patient.create({
    data: {
      userId: patientUserA2.id,
      hospitalId: hospitalA.id,
      medicalHistory: {
        bloodType: "A-",
        allergies: [],
        chronicConditions: ["Insomnia"]
      },
      insuranceInfo: {
        provider: "Wayne Mutual",
        policyNumber: "W-000000001",
        expiryDate: "2030-01-01"
      },
      emergencyContact: {
        name: "Alfred Pennyworth",
        relationship: "Guardian",
        phone: "+1 (901) 555-0100"
      }
    }
  });
  console.log("Seeded Patients.");

  // 9. Seed Appointments
  const today = new Date();
  const getFutureDate = (days: number, hours: number, minutes: number = 0): Date => {
    const d = new Date(today);
    d.setDate(d.getDate() + days);
    d.setHours(hours, minutes, 0, 0);
    return d;
  };

  const appt1 = await prisma.appointment.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: cardioDeptA.id,
      patientId: patientA1.id,
      doctorId: doctorA1.id,
      roomId: roomCardio1.id,
      startTime: getFutureDate(1, 10), // Tomorrow 10:00 AM
      endTime: getFutureDate(1, 10, 30), // Tomorrow 10:30 AM
      status: AppointmentStatus.CONFIRMED,
      type: AppointmentType.IN_PERSON,
      notes: "Routine checkup for hypertension management."
    }
  });

  const appt2 = await prisma.appointment.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: pedsDeptA.id,
      patientId: patientA2.id,
      doctorId: doctorA2.id,
      roomId: roomPeds1.id,
      startTime: getFutureDate(2, 14), // In 2 days, 2:00 PM
      endTime: getFutureDate(2, 14, 30),
      status: AppointmentStatus.PENDING,
      type: AppointmentType.VIDEO,
      meetingLink: "https://telehealth.quantforgehealth.com/meet/stj-peds-derek",
      notes: "Follow-up neurology screening review."
    }
  });
  console.log("Seeded Appointments.");

  // 10. Seed Queues & Walk-ins
  // Create an active queue for Doctor A1 (Cardiology) for today
  const cardioQueue = await prisma.queue.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: cardioDeptA.id,
      doctorId: doctorA1.id,
      date: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
      status: true
    }
  });

  // Queue entry for patient A1
  await prisma.queueEntry.create({
    data: {
      queueId: cardioQueue.id,
      appointmentId: appt1.id, // Pre-scheduled appointment
      patientId: patientA1.id,
      tokenNumber: 101,
      status: QueueEntryStatus.WAITING,
      priority: PriorityType.NORMAL,
      estimatedWait: 15
    }
  });

  // Walk-in entry for patient A2 (No appointment ID)
  await prisma.queueEntry.create({
    data: {
      queueId: cardioQueue.id,
      patientId: patientA2.id,
      tokenNumber: 102,
      status: QueueEntryStatus.WAITING,
      priority: PriorityType.PRIORITY,
      estimatedWait: 30
    }
  });
  console.log("Seeded Queues and entries.");

  // 11. Seed Waitlist Entries
  await prisma.waitlistEntry.create({
    data: {
      hospitalId: hospitalA.id,
      departmentId: cardioDeptA.id,
      patientId: patientA1.id,
      doctorId: doctorA1.id,
      preferredStartTime: getFutureDate(1, 9),
      preferredEndTime: getFutureDate(1, 12),
      priority: 2,
      status: WaitlistStatus.PENDING
    }
  });
  console.log("Seeded Waitlist entries.");

  // 12. Seed Audit Logs
  await prisma.auditLog.create({
    data: {
      hospitalId: hospitalA.id,
      userId: adminUserA.id,
      action: "DOCTOR_SCHEDULE_UPDATED",
      details: {
        doctorId: doctorA1.id,
        updatedFields: ["availabilityRules"]
      },
      ipAddress: "192.168.1.50"
    }
  });

  await prisma.auditLog.create({
    data: {
      hospitalId: hospitalA.id,
      userId: receptionistUserA.id,
      action: "APPOINTMENT_CREATED",
      details: {
        appointmentId: appt1.id,
        patientId: patientA1.id,
        doctorId: doctorA1.id
      },
      ipAddress: "192.168.1.62"
    }
  });
  console.log("Seeded Audit Logs.");

  console.log("Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error("Error during database seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
