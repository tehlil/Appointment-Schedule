import React, { useState } from "react";
import { Clock, Play, CheckCircle, Clipboard, AlertTriangle, Send, Calendar } from "lucide-react";

interface PatientConsultation {
  id: string;
  name: string;
  age: number;
  gender: string;
  symptoms: string;
  tokenNumber: number;
}

export function DoctorDashboard() {
  const [currentPatient, setCurrentPatient] = useState<PatientConsultation | null>({
    id: "pat-1",
    name: "Arthur Dent",
    age: 42,
    gender: "Male",
    symptoms: "Mild headache, insomnia, questions about pan-galactic gargle blasters.",
    tokenNumber: 104
  });

  const [waitlistCount, setWaitlistCount] = useState(4);
  const [consultationNotes, setConsultationNotes] = useState("");
  const [isDelaying, setIsDelaying] = useState(false);
  const [delayTime, setDelayTime] = useState("15");
  const [activeTab, setActiveTab] = useState<"consultation" | "schedule">("consultation");

  const [scheduleToday] = useState([
    { id: "appt-1", patientName: "Bruce Wayne", time: "09:30 AM", status: "CONFIRMED" },
    { id: "appt-2", patientName: "Diana Prince", time: "10:15 AM", status: "CONFIRMED" },
    { id: "appt-3", patientName: "Clark Kent", time: "11:00 AM", status: "PENDING" }
  ]);

  const handleFinishConsultation = () => {
    // Complete patient logic
    console.log("Saving notes:", consultationNotes);
    alert("Consultation notes saved. Advancing to next patient.");
    setCurrentPatient(null);
    setConsultationNotes("");
    setWaitlistCount(prev => Math.max(0, prev - 1));
  };

  const handleTriggerDelay = (e: React.FormEvent) => {
    e.preventDefault();
    setIsDelaying(true);
    setTimeout(() => {
      alert(`Delay of ${delayTime} minutes declared. SMS/Email notifications dispatched to all upcoming patients.`);
      setIsDelaying(false);
    }, 500);
  };

  return (
    <div className="space-y-6">
      
      {/* Top Banner Context */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Clinical Consultation Console
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Accept check-ins, record electronic health notes, and manage schedule alerts.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex rounded-lg border border-slate-800 bg-slate-950/40 p-1">
          <button
            onClick={() => setActiveTab("consultation")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition ${activeTab === "consultation" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
          >
            Consultation
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition ${activeTab === "schedule" ? "bg-blue-600 text-white" : "text-slate-400 hover:text-slate-200"}`}
          >
            Daily Schedule
          </button>
        </div>
      </div>

      {activeTab === "consultation" ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Main: Active Patient consultation */}
          <div className="lg:col-span-2 space-y-6">
            {currentPatient ? (
              <div className="border border-slate-800 bg-slate-900 rounded-xl overflow-hidden shadow-xl">
                
                {/* Patient Profile Card */}
                <div className="p-6 border-b border-slate-800 bg-slate-950/20 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-blue-600/10 border border-blue-500/20 flex items-center justify-center font-bold text-blue-400">
                      #{currentPatient.tokenNumber}
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-100">{currentPatient.name}</h3>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {currentPatient.age} Yrs old • {currentPatient.gender}
                      </p>
                    </div>
                  </div>

                  <span className="flex items-center gap-1 text-xs text-emerald-400 font-semibold px-3 py-1 rounded-full border border-emerald-500/10 bg-emerald-500/5 animate-pulse">
                    <Clock className="w-3.5 h-3.5" /> In Consultation
                  </span>
                </div>

                {/* Consultation Details */}
                <div className="p-6 space-y-5">
                  <div className="space-y-1.5">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">Reported Symptoms</h4>
                    <p className="text-sm text-slate-300 bg-slate-950/40 p-3 rounded-lg border border-slate-800/40">
                      {currentPatient.symptoms}
                    </p>
                  </div>

                  {/* Consultation Notes entry */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-widest">EHR Notes / Recommendations</h4>
                    <textarea
                      rows={6}
                      value={consultationNotes}
                      onChange={(e) => setConsultationNotes(e.target.value)}
                      placeholder="Diagnoses, prescriptions, and recommended follow-up periods..."
                      className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-4 py-3 text-sm text-slate-200"
                    />
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-6 py-4 border-t border-slate-800 bg-slate-950/20 flex items-center justify-between">
                  <button 
                    onClick={() => { if (confirm("Skip patient?")) setCurrentPatient(null); }}
                    className="px-4 py-2 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg text-xs font-semibold transition"
                  >
                    Skip & Hold
                  </button>
                  <button
                    onClick={handleFinishConsultation}
                    className="flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs uppercase tracking-wider px-4 py-2.5 rounded-lg transition shadow-lg shadow-emerald-600/10"
                  >
                    <CheckCircle className="w-4 h-4" /> Save & Next Patient
                  </button>
                </div>

              </div>
            ) : (
              <div className="border border-dashed border-slate-800 rounded-xl p-16 text-center space-y-4">
                <Clipboard className="w-12 h-12 text-slate-600 mx-auto" />
                <h3 className="text-slate-400 font-bold text-lg">No patient in consultation</h3>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">
                  Ready to fetch next patient in the queue? {waitlistCount} patients are waiting in the lobby.
                </p>
                <button
                  onClick={() => setCurrentPatient({
                    id: "pat-2",
                    name: "Arthur Dent",
                    age: 42,
                    gender: "Male",
                    symptoms: "Checkup session.",
                    tokenNumber: 105
                  })}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs uppercase tracking-wider rounded-lg transition inline-flex items-center gap-1.5 shadow-lg shadow-blue-600/10"
                >
                  <Play className="w-4 h-4" /> Call Next Patient
                </button>
              </div>
            )}
          </div>

          {/* Right Pane: Declaring delays & Stats */}
          <div className="space-y-6">
            
            {/* Declare delay */}
            <div className="border border-slate-800 bg-slate-900 rounded-xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <h3 className="font-semibold text-sm text-slate-200">Declare Consult Delay</h3>
              </div>

              <p className="text-xs text-slate-500">
                Filing a delay automatically notifies all patients scheduled for this session and pushes back their estimated arrival times.
              </p>

              <form onSubmit={handleTriggerDelay} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Delay Duration</label>
                  <select
                    value={delayTime}
                    onChange={(e) => setDelayTime(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3 py-2 text-sm text-slate-300"
                  >
                    <option value="15">15 Minutes Late</option>
                    <option value="30">30 Minutes Late</option>
                    <option value="45">45 Minutes Late</option>
                    <option value="60">1 Hour Late</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={isDelaying}
                  className="w-full flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-slate-950 font-bold text-xs uppercase tracking-wider py-2.5 rounded-lg transition shadow-lg shadow-amber-600/10"
                >
                  <Send className="w-3.5 h-3.5" /> {isDelaying ? "Declaring..." : "Dispatch Alerts"}
                </button>
              </form>
            </div>

            {/* Waiting list index */}
            <div className="border border-slate-800 bg-slate-900/40 rounded-xl p-5 space-y-3.5">
              <h3 className="font-semibold text-xs uppercase tracking-widest text-slate-500">Current Queue Depth</h3>
              <div className="flex items-center justify-between p-3 rounded-lg bg-slate-950/30 border border-slate-800/40">
                <span className="text-xs text-slate-400">Waiting in room</span>
                <span className="text-lg font-bold text-blue-400 font-mono">{waitlistCount} Patients</span>
              </div>
            </div>

          </div>

        </div>
      ) : (
        /* Schedule Tab */
        <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl max-w-4xl mx-auto">
          <div className="px-6 py-4 bg-slate-950/20 border-b border-slate-800 flex items-center gap-2">
            <Calendar className="w-4 h-4 text-blue-400" />
            <h3 className="font-semibold text-sm text-slate-200">Appointments Schedule - Today</h3>
          </div>
          <div className="divide-y divide-slate-800/60">
            {scheduleToday.map(appt => (
              <div key={appt.id} className="p-4 flex items-center justify-between hover:bg-slate-800/10 transition-colors">
                <div>
                  <p className="font-semibold text-slate-200">{appt.patientName}</p>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">{appt.time}</p>
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${appt.status === "CONFIRMED" ? "bg-blue-600/15 text-blue-400" : "bg-slate-800 text-slate-400"}`}>
                  {appt.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
