import { useState } from "react";
import { Routes, Route, Link, useNavigate } from "react-router-dom";
import { DashboardLayout } from "./components/layout/DashboardLayout";
import { DashboardHub } from "./pages/DashboardHub";
import { Calendar } from "./components/ui/Calendar";
import { ReceptionDashboard } from "./pages/ReceptionDashboard";
import { ArrowRight, ShieldCheck, Stethoscope, Users, UserCog, CalendarPlus, BellRing, Database } from "lucide-react";

interface UserProfile {
  firstName: string;
  lastName: string;
  email: string;
  role: string;
  hospitalName: string;
}

const DEFAULT_USER: UserProfile = {
  firstName: "Bruce",
  lastName: "Wayne",
  email: "bruce@waynecorp.com",
  role: "HOSPITAL_ADMIN",
  hospitalName: "Gotham Memorial Hospital"
};

function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Hero section */}
      <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-4xl mx-auto space-y-6 pt-20">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-500/30 bg-blue-500/10 text-blue-400 text-sm font-medium">
          <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
          QuantForge Health Ecosystem
        </div>
        
        <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-500 bg-clip-text text-transparent">
          Healthcare Appointment Scheduling Platform
        </h1>
        
        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto">
          An enterprise-grade, multi-tenant scheduling engine designed for modern clinical prediction, patient queues, and automated follow-ups.
        </p>

        <div className="flex flex-wrap justify-center gap-4 pt-6">
          <Link 
            to="/login"
            className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 font-semibold transition-all duration-200 shadow-lg shadow-blue-600/20"
          >
            Access Platform
          </Link>
          <a 
            href="#features"
            className="px-6 py-3 rounded-lg border border-slate-800 bg-slate-900/50 hover:bg-slate-900 text-slate-300 font-semibold transition-all duration-200"
          >
            Explore Capabilities
          </a>
        </div>
      </div>

      {/* Features Section */}
      <section id="features" className="max-w-6xl mx-auto px-6 py-20 border-t border-slate-900 space-y-12">
        <div className="text-center space-y-3">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Platform Capabilities
          </h2>
          <p className="text-slate-500 text-sm max-w-lg mx-auto">
            Engineered with high concurrency protections, real-time wait telemetry, and clean design systems.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="border border-slate-900 bg-slate-900/20 p-6 rounded-xl space-y-3">
            <div className="p-2 w-10 h-10 rounded-lg bg-blue-600/10 border border-blue-500/20 text-blue-400">
              <CalendarPlus className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-slate-200">Interactive Booking</h3>
            <p className="text-xs text-slate-500">
              Optimistic concurrency controls and PostgreSQL transactional block locks stop doctor slot overlaps.
            </p>
          </div>

          <div className="border border-slate-900 bg-slate-900/20 p-6 rounded-xl space-y-3">
            <div className="p-2 w-10 h-10 rounded-lg bg-emerald-600/10 border border-emerald-500/20 text-emerald-400">
              <BellRing className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-slate-200">Triage Queue Flow</h3>
            <p className="text-xs text-slate-500">
              Recalculates wait times dynamically using Emergency/Priority check-in preemption weights.
            </p>
          </div>

          <div className="border border-slate-900 bg-slate-900/20 p-6 rounded-xl space-y-3">
            <div className="p-2 w-10 h-10 rounded-lg bg-purple-600/10 border border-purple-500/20 text-purple-400">
              <Database className="w-6 h-6" />
            </div>
            <h3 className="font-semibold text-slate-200">Multi-Tenant Isolation</h3>
            <p className="text-xs text-slate-500">
              Separated logical schemas guard patient data integrity across independent hospital tenants.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

interface LoginPageProps {
  onLogin: (user: UserProfile) => void;
}

function LoginPage({ onLogin }: LoginPageProps) {
  const navigate = useNavigate();

  const handleDemoLogin = (role: string, name: { first: string; last: string }, email: string) => {
    onLogin({
      firstName: name.first,
      lastName: name.last,
      email,
      role,
      hospitalName: "Gotham Memorial Hospital"
    });
    navigate("/dashboard");
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-slate-950 p-4">
      <div className="w-full max-w-md bg-slate-900/50 border border-slate-800 rounded-xl p-8 backdrop-blur-xl space-y-6">
        <div className="text-center space-y-1.5">
          <h2 className="text-3xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Access Account
          </h2>
          <p className="text-xs text-slate-500 uppercase tracking-widest font-mono">QuantForge Health</p>
        </div>

        {/* Demo Roles selector */}
        <div className="space-y-3 bg-slate-950/40 border border-slate-800/60 p-4 rounded-lg">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4 text-blue-500" /> Choose a Demo Role
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => handleDemoLogin("HOSPITAL_ADMIN", { first: "Bruce", last: "Wayne" }, "admin@gotham.org")}
              className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-between transition"
            >
              Admin Console <ArrowRight className="w-3 h-3 text-slate-500" />
            </button>
            <button
              onClick={() => handleDemoLogin("DOCTOR", { first: "Gregory", last: "House" }, "house@gotham.org")}
              className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-between transition"
            >
              Doctor Console <ArrowRight className="w-3 h-3 text-slate-500" />
            </button>
            <button
              onClick={() => handleDemoLogin("RECEPTIONIST", { first: "Selina", last: "Kyle" }, "reception@gotham.org")}
              className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-between transition"
            >
              Receptionist <ArrowRight className="w-3 h-3 text-slate-500" />
            </button>
            <button
              onClick={() => handleDemoLogin("PATIENT", { first: "Arthur", last: "Dent" }, "arthur@earth.org")}
              className="px-3 py-2 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center justify-between transition"
            >
              Patient App <ArrowRight className="w-3 h-3 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Regular Login divider */}
        <div className="relative flex items-center justify-center py-2">
          <div className="absolute inset-x-0 h-px bg-slate-800"></div>
          <span className="relative px-3 bg-slate-950 text-slate-600 text-[10px] uppercase font-bold tracking-widest">or sign in with password</span>
        </div>

        {/* Mock Credentials inputs */}
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Hospital Domain / ID</label>
            <input 
              type="text" 
              placeholder="e.g. gotham-memorial" 
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 focus:ring-0"
              defaultValue="gotham-memorial"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Email Address</label>
            <input 
              type="email" 
              placeholder="name@gotham.org" 
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 focus:ring-0"
              defaultValue="admin@gotham.org"
            />
          </div>
          <div>
            <label className="block text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Password</label>
            <input 
              type="password" 
              placeholder="••••••••" 
              className="w-full px-4 py-2.5 bg-slate-950 border border-slate-800 rounded-lg text-slate-100 placeholder-slate-600 text-sm focus:outline-none focus:border-blue-500 focus:ring-0"
              defaultValue="password"
            />
          </div>
          <button 
            onClick={() => handleDemoLogin("HOSPITAL_ADMIN", { first: "Bruce", last: "Wayne" }, "admin@gotham.org")}
            className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold text-xs uppercase tracking-widest transition-colors duration-200 shadow-lg shadow-blue-600/10"
          >
            Sign In
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const [user, setUser] = useState<UserProfile>(DEFAULT_USER);

  // Hardcoded mockup appointments
  const mockAppointments = [
    { 
      id: "appt-100", 
      patientName: "Arthur Dent", 
      doctorName: "Dr. Gregory House", 
      startTime: new Date(new Date().setHours(10, 0, 0)), 
      endTime: new Date(new Date().setHours(11, 0, 0)), 
      status: "CONFIRMED", 
      type: "IN_PERSON" 
    },
    { 
      id: "appt-101", 
      patientName: "Clark Kent", 
      doctorName: "Dr. Gregory House", 
      startTime: new Date(new Date().setHours(11, 30, 0)), 
      endTime: new Date(new Date().setHours(12, 30, 0)), 
      status: "PENDING", 
      type: "IN_PERSON" 
    }
  ];

  // Hardcoded mockup patients registry
  const mockPatients = [
    { id: "pat-1", name: "Arthur Dent", email: "arthur@earth.org", insurance: "Wayne Care Elite", policy: "#WC-908-11A" },
    { id: "pat-2", name: "Clark Kent", email: "clark@dailyplanet.com", insurance: "Daily Planet Health", policy: "#DP-442-99Z" },
    { id: "pat-3", name: "Bruce Wayne", email: "bruce@waynecorp.com", insurance: "Wayne Care Elite", policy: "#WC-001-00X" },
    { id: "pat-4", name: "Diana Prince", email: "diana@amazon.org", insurance: "Amazon Mutual", policy: "#AM-100-22Y" }
  ];

  // Hardcoded mockup doctors management list
  const mockDoctors = [
    { id: "doc-1", name: "Dr. Gregory House", department: "General Medicine", status: "Active", availability: "Mon - Fri (09:00 - 17:00)" },
    { id: "doc-2", name: "Dr. Stephen Strange", department: "Cardiology", status: "On Leave", availability: "Tue - Thu (10:00 - 16:00)" }
  ];

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage onLogin={setUser} />} />
      
      {/* Dashboard viewport wrap routes */}
      <Route path="/dashboard" element={
        <DashboardLayout user={user}>
          <DashboardHub userRole={user.role} />
        </DashboardLayout>
      } />

      <Route path="/appointments" element={
        <DashboardLayout user={user}>
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Interactive Appointments Scheduler
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                View scheduling lanes, query doctor availability rules, and edit consultation intervals.
              </p>
            </div>
            <Calendar 
              appointments={mockAppointments}
              onSelectSlot={(start, end) => alert(`Requesting slot booking: ${start.toLocaleTimeString()} to ${end.toLocaleTimeString()}`)}
              onSelectAppointment={(id) => alert(`Opening details card for Appointment ID: ${id}`)}
            />
          </div>
        </DashboardLayout>
      } />

      <Route path="/queue" element={
        <DashboardLayout user={user}>
          <ReceptionDashboard />
        </DashboardLayout>
      } />

      {/* Patient Registry route */}
      <Route path="/patients-staff" element={
        <DashboardLayout user={user}>
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-5">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Patient Registry Database
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Manage clinical patient profiles, contact listings, and active policy coverages.
              </p>
            </div>

            <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-950/40 border-b border-slate-800 text-slate-400 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Patient Name</th>
                    <th className="px-4 py-3">Email Address</th>
                    <th className="px-4 py-3">Insurance Provider</th>
                    <th className="px-4 py-3">Policy Number</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {mockPatients.map(pat => (
                    <tr key={pat.id} className="hover:bg-slate-800/10 transition-colors">
                      <td className="px-4 py-3.5 font-semibold text-slate-200 flex items-center gap-2">
                        <Users className="w-4 h-4 text-blue-500" />
                        {pat.name}
                      </td>
                      <td className="px-4 py-3.5 text-slate-400">{pat.email}</td>
                      <td className="px-4 py-3.5 text-slate-300">{pat.insurance}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-400 text-xs">{pat.policy}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </DashboardLayout>
      } />

      {/* Doctor Management route */}
      <Route path="/doctors-staff" element={
        <DashboardLayout user={user}>
          <div className="space-y-6">
            <div className="border-b border-slate-800 pb-5">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Clinicians & Staff Directories
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Establish working shifts, assign consultation departments, and track availability statuses.
              </p>
            </div>

            <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl">
              <table className="w-full text-left border-collapse text-sm">
                <thead className="bg-slate-950/40 border-b border-slate-800 text-slate-400 font-semibold">
                  <tr>
                    <th className="px-4 py-3">Doctor</th>
                    <th className="px-4 py-3">Department</th>
                    <th className="px-4 py-3">Standard Shift Hours</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {mockDoctors.map(doc => (
                    <tr key={doc.id} className="hover:bg-slate-800/10 transition-colors">
                      <td className="px-4 py-3.5 font-semibold text-slate-200 flex items-center gap-2">
                        <Stethoscope className="w-4 h-4 text-blue-500" />
                        {doc.name}
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">{doc.department}</td>
                      <td className="px-4 py-3.5 text-slate-400 font-mono text-xs">{doc.availability}</td>
                      <td className="px-4 py-3.5">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${doc.status === "Active" ? "bg-emerald-500/15 text-emerald-400" : "bg-red-500/15 text-red-400"}`}>
                          {doc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </DashboardLayout>
      } />

      {/* Profile Settings route */}
      <Route path="/settings" element={
        <DashboardLayout user={user}>
          <div className="space-y-6 max-w-2xl">
            <div className="border-b border-slate-800 pb-5">
              <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
                Profile & System Settings
              </h2>
              <p className="text-slate-500 text-sm mt-1">
                Configure account preferences, notification parameters, and multi-tenant parameters.
              </p>
            </div>

            <div className="border border-slate-800 bg-slate-900 rounded-xl p-6 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <UserCog className="w-4 h-4 text-blue-400" />
                <h3 className="font-semibold text-sm text-slate-200">Account Credentials</h3>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 font-semibold uppercase">First Name</label>
                  <input
                    type="text"
                    defaultValue={user.firstName}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none"
                    disabled
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-500 font-semibold uppercase">Last Name</label>
                  <input
                    type="text"
                    defaultValue={user.lastName}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none"
                    disabled
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold uppercase">Email Address</label>
                <input
                  type="email"
                  defaultValue={user.email}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-200 focus:outline-none"
                  disabled
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-slate-500 font-semibold uppercase">Current Role</label>
                <input
                  type="text"
                  defaultValue={user.role.replace("_", " ")}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-slate-400 focus:outline-none uppercase font-mono text-xs"
                  disabled
                />
              </div>
            </div>
          </div>
        </DashboardLayout>
      } />

      <Route path="*" element={
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-100">
          <h1 className="text-4xl font-bold mb-4">404 - Page Not Found</h1>
          <Link to="/" className="text-blue-500 hover:underline">Return Home</Link>
        </div>
      } />
    </Routes>
  );
}
