import React, { useState } from "react";
import { Calendar, Clock, Sparkles, FileText, CheckCircle, ShieldAlert, ArrowRight } from "lucide-react";

export function PatientDashboard() {
  const [appointments, setAppointments] = useState([
    { id: "appt-1", doctorName: "Dr. Gregory House", department: "General Med", date: "June 28, 2026", time: "10:30 AM", type: "IN_PERSON", status: "CONFIRMED" }
  ]);

  const [bookingStep, setBookingStep] = useState<"form" | "confirm">("form");
  const [formData, setFormData] = useState({ department: "General Medicine", doctor: "Dr. Gregory House", date: "2026-06-28", slot: "10:30 AM" });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Hardcoded mockup slots
  const availableSlots = ["09:00 AM", "09:30 AM", "10:00 AM", "10:30 AM", "11:00 AM", "02:30 PM", "03:00 PM"];

  const handleBook = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      const appt = {
        id: `appt-${appointments.length + 1}`,
        doctorName: formData.doctor,
        department: formData.department,
        date: formData.date,
        time: formData.slot,
        type: "IN_PERSON",
        status: "CONFIRMED"
      };
      setAppointments([...appointments, appt]);
      setBookingStep("confirm");
      setIsSubmitting(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      
      {/* Welcome banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent flex items-center gap-2">
            Welcome Back <Sparkles className="w-5 h-5 text-blue-500" />
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Book consultations, monitor active slot waitlists, and review prescription files.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left: Quick Booking Form */}
        <div className="lg:col-span-2 space-y-6">
          
          {bookingStep === "form" ? (
            <div className="border border-slate-800 bg-slate-900 rounded-xl p-6 space-y-5 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <Calendar className="w-4 h-4 text-blue-400" />
                <h3 className="font-semibold text-sm text-slate-200">Schedule Consultation</h3>
              </div>

              <form onSubmit={handleBook} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Department</label>
                    <select
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3 py-2 text-sm text-slate-300"
                    >
                      <option value="General Medicine">General Medicine</option>
                      <option value="Cardiology">Cardiology</option>
                      <option value="Pediatrics">Pediatrics</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Clinician</label>
                    <select
                      value={formData.doctor}
                      onChange={(e) => setFormData({ ...formData, doctor: e.target.value })}
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3 py-2 text-sm text-slate-300"
                    >
                      <option value="Dr. Gregory House">Dr. Gregory House</option>
                      <option value="Dr. Stephen Strange">Dr. Stephen Strange</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Consultation Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3.5 py-2 text-sm text-slate-100"
                  />
                </div>

                {/* Available Slots pills card */}
                <div className="space-y-2">
                  <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider block">Available Slots</label>
                  <div className="flex flex-wrap gap-2">
                    {availableSlots.map(slot => {
                      const isSelected = formData.slot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setFormData({ ...formData, slot })}
                          className={`
                            px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wide border transition-all duration-150
                            ${isSelected 
                              ? "bg-blue-600 border-blue-500 text-white shadow shadow-blue-600/10" 
                              : "border-slate-800 bg-slate-950/40 text-slate-400 hover:border-slate-700 hover:text-slate-200"}
                          `}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider py-3 rounded-lg transition shadow-lg shadow-blue-600/10"
                >
                  {isSubmitting ? "Booking Appointment..." : <>Confirm Appointment Booking <ArrowRight className="w-3.5 h-3.5" /></>}
                </button>
              </form>
            </div>
          ) : (
            /* Confirm Screen */
            <div className="border border-slate-800 bg-slate-900 rounded-xl p-8 text-center space-y-4 shadow-xl">
              <div className="w-12 h-12 rounded-full bg-emerald-600/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mx-auto">
                <CheckCircle className="w-6 h-6" />
              </div>
              <h3 className="text-slate-100 font-bold text-lg">Booking Confirmed!</h3>
              <p className="text-sm text-slate-400 max-w-sm mx-auto">
                Your appointment with {formData.doctor} has been scheduled successfully for {formData.date} at {formData.slot}.
              </p>
              <button
                onClick={() => setBookingStep("form")}
                className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold transition"
              >
                Schedule Another
              </button>
            </div>
          )}

          {/* Active Appointments list */}
          <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl">
            <div className="px-6 py-4 bg-slate-950/20 border-b border-slate-800">
              <h3 className="font-semibold text-sm text-slate-200">Scheduled Appointments</h3>
            </div>
            <div className="divide-y divide-slate-800/60">
              {appointments.map(appt => (
                <div key={appt.id} className="p-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-800/10 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-blue-600/10 text-blue-400 border border-blue-500/20">
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-200">{appt.doctorName}</p>
                      <p className="text-xs text-slate-500">{appt.department} • {appt.date} at {appt.time}</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold tracking-wider bg-emerald-500/15 text-emerald-400 border border-emerald-500/10">
                    {appt.status}
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

        {/* Right Pane: Waitlist & Insurance widget */}
        <div className="space-y-6">
          
          {/* Waitlist status panel */}
          <div className="border border-slate-800 bg-slate-900 rounded-xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <ShieldAlert className="w-4 h-4 text-blue-400" />
              <h3 className="font-semibold text-sm text-slate-200">My Waitlist Status</h3>
            </div>
            
            <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/40 flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-slate-300">Dr. Stephen Strange</p>
                <p className="text-[10px] text-slate-500 mt-0.5">Cardiology Preferred</p>
              </div>
              <span className="px-2 py-0.5 bg-blue-500/10 text-blue-400 border border-blue-500/20 rounded text-[9px] font-semibold uppercase tracking-wider">
                Position #3
              </span>
            </div>
          </div>

          {/* Insurance Profile summary */}
          <div className="border border-slate-800 bg-slate-900/40 rounded-xl p-5 space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <FileText className="w-4 h-4 text-slate-400" />
              <h3 className="font-semibold text-sm text-slate-200">Insurance & EHR Details</h3>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between border-b border-slate-800/30 pb-2">
                <span className="text-slate-500">Provider</span>
                <span className="font-semibold text-slate-300">Wayne Care Elite</span>
              </div>
              <div className="flex justify-between border-b border-slate-800/30 pb-2">
                <span className="text-slate-500">Policy Number</span>
                <span className="font-semibold text-slate-300 font-mono">#WC-908-11A</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Deductible Limit</span>
                <span className="font-semibold text-slate-300 font-mono">$250.00</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
