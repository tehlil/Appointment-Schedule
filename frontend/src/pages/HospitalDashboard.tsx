import { TrendingUp, Users, Calendar, AlertTriangle, ArrowUpRight, BarChart3 } from "lucide-react";

export function HospitalDashboard() {
  
  // Hardcoded statistics for representation
  const stats = [
    { label: "Total Appointments", value: "1,240", change: "+12.3%", positive: true, icon: <Calendar className="w-5 h-5 text-blue-400" /> },
    { label: "Check-in Rate", value: "94.2%", change: "+2.1%", positive: true, icon: <Users className="w-5 h-5 text-emerald-400" /> },
    { label: "Cancellations", value: "48", change: "-4.5%", positive: true, icon: <AlertTriangle className="w-5 h-5 text-red-400" /> },
    { label: "Utilization Index", value: "87.8%", change: "+6.4%", positive: true, icon: <BarChart3 className="w-5 h-5 text-violet-400" /> }
  ];

  // SVG Chart: Booking Volume Over Time (Hourly / Daily)
  // Let's create a beautiful linear gradient line chart using SVG paths!
  const lineData = [10, 25, 45, 30, 60, 50, 75, 90, 85, 110];
  const chartWidth = 500;
  const chartHeight = 150;
  
  // Calculate points
  const points = lineData.map((val, idx) => {
    const x = (idx / (lineData.length - 1)) * chartWidth;
    const y = chartHeight - (val / 120) * chartHeight;
    return `${x},${y}`;
  }).join(" ");

  // Create area path ending at bottom corners
  const areaPoints = `0,${chartHeight} ${points} ${chartWidth},${chartHeight}`;

  // SVG Bar Chart: Doctor utilization rate
  const barData = [
    { dept: "Cardiology", rate: 92 },
    { dept: "Pediatrics", rate: 78 },
    { dept: "Orthopedics", rate: 85 },
    { dept: "General Med", rate: 95 },
    { dept: "Neurology", rate: 64 }
  ];

  return (
    <div className="space-y-8">
      
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
          Hospital Performance Dashboard
        </h2>
        <p className="text-slate-500 text-sm mt-1">
          Aggregated analytics, department utilization metrics, and daily patient logs.
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((item, idx) => (
          <div key={idx} className="border border-slate-800 bg-slate-900/60 rounded-xl p-5 shadow-xl flex items-center justify-between gap-4 backdrop-blur-md">
            <div className="space-y-1.5">
              <span className="text-xs text-slate-500 font-semibold uppercase tracking-wider">{item.label}</span>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-slate-100">{item.value}</span>
                <span className="text-[10px] font-semibold text-emerald-400 font-mono flex items-center gap-0.5">
                  <ArrowUpRight className="w-3 h-3" /> {item.change}
                </span>
              </div>
            </div>
            <div className="p-3 bg-slate-950/40 rounded-lg border border-slate-800/40">
              {item.icon}
            </div>
          </div>
        ))}
      </div>

      {/* Grid of Custom SVG Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* SVG Area Line Chart: Bookings Trends */}
        <div className="border border-slate-800 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-semibold text-sm text-slate-200">Patient Booking Trends</h3>
              <p className="text-xs text-slate-500 mt-0.5">Aggregate weekly appointment flow velocity</p>
            </div>
            <span className="flex items-center gap-1 text-[10px] text-blue-400 font-semibold px-2 py-0.5 rounded bg-blue-500/10 border border-blue-500/20">
              <TrendingUp className="w-3 h-3" /> Booking Index
            </span>
          </div>

          <div className="w-full h-44 flex items-end">
            <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full h-full overflow-visible">
              <defs>
                <linearGradient id="gradient-area" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity="0.4" />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {/* Grid lines */}
              <line x1="0" y1="37" x2={chartWidth} y2="37" stroke="#1e293b" strokeDasharray="3,3" />
              <line x1="0" y1="75" x2={chartWidth} y2="75" stroke="#1e293b" strokeDasharray="3,3" />
              <line x1="0" y1="112" x2={chartWidth} y2="112" stroke="#1e293b" strokeDasharray="3,3" />
              
              {/* Area path */}
              <polygon points={areaPoints} fill="url(#gradient-area)" />
              {/* Line path */}
              <polyline points={points} fill="none" stroke="#3b82f6" strokeWidth="2.5" />
            </svg>
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-600 px-1">
            <span>Monday</span>
            <span>Wednesday</span>
            <span>Friday</span>
            <span>Sunday</span>
          </div>
        </div>

        {/* SVG Custom Bar Chart: Doctor utilization rate */}
        <div className="border border-slate-800 bg-slate-900 rounded-xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-semibold text-sm text-slate-200">Department Utilization Rate</h3>
              <p className="text-xs text-slate-500 mt-0.5">Average clinic room / doctor load factors</p>
            </div>
            <span className="text-[10px] text-slate-500 font-semibold px-2 py-0.5 bg-slate-950 rounded">
              Active Session
            </span>
          </div>

          <div className="space-y-4 py-1">
            {barData.map((item, idx) => (
              <div key={idx} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-slate-300">{item.dept}</span>
                  <span className="font-semibold font-mono text-blue-400">{item.rate}%</span>
                </div>
                {/* Custom Bar lane */}
                <div className="w-full h-2.5 bg-slate-950 border border-slate-800/60 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-600 to-indigo-500 rounded-full" 
                    style={{ width: `${item.rate}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>

      {/* Bottom Log list: Recent Audit Trail */}
      <div className="border border-slate-800 bg-slate-900/40 rounded-xl overflow-hidden shadow-xl">
        <div className="px-6 py-4 bg-slate-950/20 border-b border-slate-800">
          <h3 className="font-semibold text-sm text-slate-200">Clinic Security Audit Trail</h3>
        </div>
        <div className="p-4 space-y-3">
          <div className="text-xs flex items-center justify-between border-b border-slate-800/40 pb-3">
            <span className="text-slate-300">USER_SIGN_IN: receptionist@quantforge.com</span>
            <span className="font-mono text-slate-500">2026-06-27 15:42:04</span>
          </div>
          <div className="text-xs flex items-center justify-between border-b border-slate-800/40 pb-3">
            <span className="text-slate-300">APPOINTMENT_CREATE: Patient Arthur Dent booking confirmed by system waitlist Promotion</span>
            <span className="font-mono text-slate-500">2026-06-27 15:39:15</span>
          </div>
          <div className="text-xs flex items-center justify-between">
            <span className="text-slate-300">DOCTOR_DELAY_DECLARED: Doctor Gregory House declared 15 min delay alert</span>
            <span className="font-mono text-slate-500">2026-06-27 15:35:10</span>
          </div>
        </div>
      </div>

    </div>
  );
}
