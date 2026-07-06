import { useState } from "react";
import { UserPlus, Search, RefreshCw, CheckCircle, ArrowRight, Play, SkipForward } from "lucide-react";

interface QueueEntry {
  id: string;
  tokenNumber: number;
  priority: string;
  status: string;
  estimatedWait: number;
  patient: {
    firstName: string;
    lastName: string;
    insuranceProvider?: string;
  };
}

export function ReceptionDashboard() {
  const [queue, setQueue] = useState<QueueEntry[]>([
    {
      id: "entry-1",
      tokenNumber: 101,
      priority: "NORMAL",
      status: "CALLING",
      estimatedWait: 0,
      patient: { firstName: "Bruce", lastName: "Wayne", insuranceProvider: "Wayne Care" }
    },
    {
      id: "entry-2",
      tokenNumber: 102,
      priority: "EMERGENCY",
      status: "WAITING",
      estimatedWait: 0,
      patient: { firstName: "Clark", lastName: "Kent", insuranceProvider: "Daily Planet Health" }
    },
    {
      id: "entry-3",
      tokenNumber: 103,
      priority: "PRIORITY",
      status: "WAITING",
      estimatedWait: 15,
      patient: { firstName: "Diana", lastName: "Prince", insuranceProvider: "Amazon Mutual" }
    }
  ]);

  const [search, setSearch] = useState("");
  const [newWalkIn, setNewWalkIn] = useState({ firstName: "", lastName: "", priority: "NORMAL" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [showToast, setShowToast] = useState(false);

  const handleRecalculate = () => {
    setIsRecalculating(true);
    setTimeout(() => {
      setQueue(recalculateWaitTimes([...queue]));
      setIsRecalculating(false);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    }, 600);
  };

  // Recalculate wait times client-side for dynamic rendering
  const recalculateWaitTimes = (entries: QueueEntry[]) => {
    const active = entries.filter(e => e.status === "WAITING" || e.status === "CALLING");
    const getWeight = (p: string) => (p === "EMERGENCY" ? 3 : p === "PRIORITY" ? 2 : 1);
    
    active.sort((a, b) => {
      // 1. Sort by status: CALLING comes before WAITING
      if (a.status === "CALLING" && b.status === "WAITING") return -1;
      if (a.status === "WAITING" && b.status === "CALLING") return 1;

      // 2. Sort by priority weight
      const wB = getWeight(b.priority);
      const wA = getWeight(a.priority);
      if (wB !== wA) return wB - wA;
      return a.tokenNumber - b.tokenNumber;
    });

    return entries.map(item => {
      const idx = active.findIndex(x => x.id === item.id);
      return {
        ...item,
        estimatedWait: idx !== -1 ? idx * 15 : 0
      };
    });
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    let updated = queue.map(entry => entry.id === id ? { ...entry, status: newStatus } : entry);
    updated = recalculateWaitTimes(updated);
    setQueue(updated);
  };

  const handleAddWalkIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWalkIn.firstName || !newWalkIn.lastName) return;

    setIsSubmitting(true);
    setTimeout(() => {
      const maxToken = queue.length > 0 ? Math.max(...queue.map(q => q.tokenNumber)) : 100;
      const entry: QueueEntry = {
        id: `entry-${queue.length + 1}`,
        tokenNumber: maxToken + 1,
        priority: newWalkIn.priority,
        status: "WAITING",
        estimatedWait: 0,
        patient: { firstName: newWalkIn.firstName, lastName: newWalkIn.lastName }
      };

      const updated = recalculateWaitTimes([...queue, entry]);
      setQueue(updated);
      setNewWalkIn({ firstName: "", lastName: "", priority: "NORMAL" });
      setIsSubmitting(false);
    }, 400);
  };

  const filteredQueue = queue.filter(e => 
    `${e.patient.firstName} ${e.patient.lastName}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      
      {/* Upper Status Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
            Walk-in Check-In & Queue Management
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Monitor daily check-ins, generate token numbers, and manage waiting room flows.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={handleRecalculate}
            disabled={isRecalculating}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-800 bg-slate-900/60 hover:bg-slate-800 disabled:opacity-50 text-slate-300 rounded-lg text-xs font-semibold transition"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRecalculating ? "animate-spin text-blue-400" : ""}`} />
            {isRecalculating ? "Recalculating..." : "Recalculate Wait Times"}
          </button>
        </div>
      </div>

      {/* Grid Dashboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left/Middle: Live Queue Table */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center gap-3 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5">
            <Search className="w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search check-ins by patient name..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent border-none outline-none focus:ring-0 text-sm text-slate-100 placeholder-slate-500 w-full"
            />
          </div>

          <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl backdrop-blur-md">
            <table className="w-full text-left border-collapse text-sm">
              <thead className="bg-slate-950/40 border-b border-slate-800 select-none text-slate-400">
                <tr>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold">Token</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold">Patient</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold">Priority</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold">Wait Time</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold">Status</th>
                  <th className="px-4 py-3 text-xs uppercase tracking-wider font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredQueue.length > 0 ? (
                  filteredQueue.map(item => (
                    <tr key={item.id} className="hover:bg-slate-800/10 transition-colors">
                      <td className="px-4 py-3.5 font-mono text-blue-400 font-bold">#{item.tokenNumber}</td>
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-200">
                          {item.patient.firstName} {item.patient.lastName}
                        </div>
                        {item.patient.insuranceProvider && (
                          <div className="text-[10px] text-slate-500 mt-0.5">{item.patient.insuranceProvider}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`
                          px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase
                          ${item.priority === "EMERGENCY" ? "bg-red-500/15 text-red-400 border border-red-500/20" : ""}
                          ${item.priority === "PRIORITY" ? "bg-amber-500/15 text-amber-400 border border-amber-500/20" : ""}
                          ${item.priority === "NORMAL" ? "bg-slate-800 text-slate-400" : ""}
                        `}>
                          {item.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-medium text-slate-300">
                        {item.status === "CALLING" ? (
                          <span className="text-blue-400 animate-pulse font-semibold">Calling now...</span>
                        ) : (
                          `${item.estimatedWait} mins`
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`
                          px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase
                          ${item.status === "CALLING" ? "bg-blue-600/15 text-blue-400" : ""}
                          ${item.status === "WAITING" ? "bg-slate-800 text-slate-400" : ""}
                          ${item.status === "COMPLETED" ? "bg-emerald-500/15 text-emerald-400" : ""}
                          ${item.status === "SKIPPED" ? "bg-slate-800/40 text-slate-600 line-through" : ""}
                        `}>
                          {item.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {item.status === "WAITING" && (
                            <button
                              onClick={() => handleStatusChange(item.id, "CALLING")}
                              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-blue-400 hover:bg-slate-800 transition"
                              title="Call Patient"
                            >
                              <Play className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {item.status === "CALLING" && (
                            <button
                              onClick={() => handleStatusChange(item.id, "COMPLETED")}
                              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-emerald-400 hover:bg-slate-800 transition"
                              title="Complete Consultation"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {(item.status === "WAITING" || item.status === "CALLING") && (
                            <button
                              onClick={() => handleStatusChange(item.id, "SKIPPED")}
                              className="p-1.5 rounded-lg border border-slate-800 bg-slate-900 text-slate-500 hover:bg-slate-800 transition"
                              title="Skip Patient"
                            >
                              <SkipForward className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} className="py-16 text-center text-slate-500">
                      No active patient check-ins found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Pane: Walk-In Form & Stats */}
        <div className="space-y-6">
          
          {/* Quick Add Walk-In Patient */}
          <div className="border border-slate-800 bg-slate-900 rounded-xl p-5 space-y-4 shadow-xl">
            <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
              <UserPlus className="w-4 h-4 text-blue-400" />
              <h3 className="font-semibold text-sm text-slate-200">Register Walk-In Patient</h3>
            </div>

            <form onSubmit={handleAddWalkIn} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">First Name</label>
                <input 
                  type="text" 
                  value={newWalkIn.firstName}
                  onChange={(e) => setNewWalkIn({ ...newWalkIn, firstName: e.target.value })}
                  placeholder="e.g. Selina"
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3.5 py-2 text-sm text-slate-100"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Last Name</label>
                <input 
                  type="text" 
                  value={newWalkIn.lastName}
                  onChange={(e) => setNewWalkIn({ ...newWalkIn, lastName: e.target.value })}
                  placeholder="e.g. Kyle"
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3.5 py-2 text-sm text-slate-100"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-slate-500 font-semibold uppercase tracking-wider">Priority Classification</label>
                <select
                  value={newWalkIn.priority}
                  onChange={(e) => setNewWalkIn({ ...newWalkIn, priority: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 hover:border-slate-700 focus:border-blue-600 focus:outline-none rounded-lg px-3 py-2 text-sm text-slate-300"
                >
                  <option value="NORMAL">Normal Check-in</option>
                  <option value="PRIORITY">Priority (Elderly/Infants)</option>
                  <option value="EMERGENCY">Emergency triage</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-xs uppercase tracking-wider py-2.5 rounded-lg transition shadow-lg shadow-blue-600/10"
              >
                {isSubmitting ? "Generating Token..." : <>Generate Token <ArrowRight className="w-3.5 h-3.5" /></>}
              </button>
            </form>
          </div>

          {/* Quick Statistics Widget */}
          <div className="border border-slate-800 bg-slate-900/50 rounded-xl p-5 space-y-3.5">
            <h3 className="font-semibold text-xs uppercase tracking-widest text-slate-500">Queue Metrics</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/40 text-center">
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Active Queue</span>
                <span className="text-xl font-bold text-slate-200 block mt-1">
                  {queue.filter(e => e.status === "WAITING" || e.status === "CALLING").length}
                </span>
              </div>
              <div className="bg-slate-950/40 p-3 rounded-lg border border-slate-800/40 text-center">
                <span className="text-[10px] text-slate-500 block uppercase font-semibold">Completed</span>
                <span className="text-xl font-bold text-slate-200 block mt-1">
                  {queue.filter(e => e.status === "COMPLETED").length}
                </span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 bg-emerald-950 border border-emerald-500/20 text-emerald-400 px-4 py-3 rounded-lg text-xs font-semibold shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-300">
          <CheckCircle className="w-4 h-4 text-emerald-400" />
          Queue wait times recalculated successfully!
        </div>
      )}
    </div>
  );
}
