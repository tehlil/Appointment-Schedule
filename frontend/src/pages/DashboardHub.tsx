import { HospitalDashboard } from "./HospitalDashboard";
import { ReceptionDashboard } from "./ReceptionDashboard";
import { DoctorDashboard } from "./DoctorDashboard";
import { PatientDashboard } from "./PatientDashboard";

interface DashboardHubProps {
  userRole: string;
}

export function DashboardHub({ userRole }: DashboardHubProps) {
  if (userRole === "SUPER_ADMIN" || userRole === "HOSPITAL_ADMIN") {
    return <HospitalDashboard />;
  }

  if (userRole === "RECEPTIONIST") {
    return <ReceptionDashboard />;
  }

  if (userRole === "DOCTOR" || userRole === "NURSE") {
    return <DoctorDashboard />;
  }

  // Default fallback is Patient Dashboard
  return <PatientDashboard />;
}
