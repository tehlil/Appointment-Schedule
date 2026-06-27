import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";

interface AppointmentItem {
  id: string;
  patientName: string;
  doctorName: string;
  startTime: Date;
  endTime: Date;
  status: string;
  type: string;
}

interface CalendarProps {
  appointments: AppointmentItem[];
  onSelectSlot: (start: Date, end: Date) => void;
  onSelectAppointment: (id: string) => void;
}

export function Calendar({ appointments, onSelectSlot, onSelectAppointment }: CalendarProps) {
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [currentDate, setCurrentDate] = useState<Date>(new Date());

  const hours = Array.from({ length: 9 }, (_, i) => i + 9); // 09:00 to 17:00 (9 hours)

  // Navigate dates
  const handlePrev = () => {
    const next = new Date(currentDate.getTime());
    if (view === "day") next.setDate(currentDate.getDate() - 1);
    else if (view === "week") next.setDate(currentDate.getDate() - 7);
    else next.setMonth(currentDate.getMonth() - 1);
    setCurrentDate(next);
  };

  const handleNext = () => {
    const next = new Date(currentDate.getTime());
    if (view === "day") next.setDate(currentDate.getDate() + 1);
    else if (view === "week") next.setDate(currentDate.getDate() + 7);
    else next.setMonth(currentDate.getMonth() + 1);
    setCurrentDate(next);
  };

  // Get start of week date
  const getStartOfWeek = (date: Date): Date => {
    const temp = new Date(date.getTime());
    const day = temp.getDay();
    const diff = temp.getDate() - day + (day === 0 ? -6 : 1); // Monday start
    temp.setDate(diff);
    temp.setHours(0, 0, 0, 0);
    return temp;
  };

  // Generate 7 days of week
  const getWeekDays = (): Date[] => {
    const start = getStartOfWeek(currentDate);
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start.getTime());
      d.setDate(start.getDate() + i);
      return d;
    });
  };

  const weekDays = getWeekDays();

  // Helper to format date string
  const formatDateHeader = (): string => {
    if (view === "day") {
      return currentDate.toLocaleDateString("en-US", { weekday: "long", month: "short", day: "numeric", year: "numeric" });
    }
    if (view === "week") {
      const start = weekDays[0].toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const end = weekDays[6].toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
      return `${start} – ${end}`;
    }
    return currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  };

  // Check if dates match
  const isSameDay = (d1: Date, d2: Date): boolean => {
    return d1.getFullYear() === d2.getFullYear() &&
           d1.getMonth() === d2.getMonth() &&
           d1.getDate() === d2.getDate();
  };

  // Check if an appointment overlaps with a specific day and hour range
  const getAppointmentsForTime = (day: Date, hour: number): AppointmentItem[] => {
    return appointments.filter(appt => {
      const isDay = isSameDay(new Date(appt.startTime), day);
      const apptHour = new Date(appt.startTime).getHours();
      return isDay && apptHour === hour;
    });
  };

  return (
    <div className="w-full bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[700px] backdrop-blur-xl">
      {/* Header controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 border-b border-slate-800 bg-slate-950/20">
        <div className="flex items-center gap-2">
          <button 
            onClick={handlePrev}
            className="p-2 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-semibold text-sm w-44 text-center select-none text-slate-200">
            {formatDateHeader()}
          </span>
          <button 
            onClick={handleNext}
            className="p-2 rounded-lg border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-100 transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button 
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 rounded-lg border border-slate-800 hover:bg-slate-800 text-xs font-medium text-slate-300 transition-colors ml-2"
          >
            Today
          </button>
        </div>

        {/* View toggle */}
        <div className="flex rounded-lg border border-slate-800 bg-slate-950/40 p-1">
          {(["day", "week", "month"] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`
                px-3 py-1.5 rounded-md text-xs font-semibold uppercase tracking-wider transition-all duration-150
                ${view === v ? "bg-blue-600 text-white shadow" : "text-slate-400 hover:text-slate-200"}
              `}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Grid calendar lane */}
      <div className="flex-1 overflow-y-auto min-h-0 bg-slate-900/10">
        
        {/* Weekly Time Grid View */}
        {view === "week" && (
          <div className="grid grid-cols-8 divide-x divide-slate-800 border-b border-slate-800 min-w-[700px] h-full">
            
            {/* Hour labels column */}
            <div className="col-span-1 divide-y divide-slate-800/40 select-none bg-slate-950/10">
              <div className="h-12 border-b border-slate-800 flex items-center justify-center text-[10px] text-slate-500 font-semibold tracking-wider uppercase">
                Time
              </div>
              {hours.map(hour => (
                <div key={hour} className="h-16 pr-2 text-right text-[10px] font-mono text-slate-500 pt-2">
                  {hour.toString().padStart(2, "0")}:00
                </div>
              ))}
            </div>

            {/* Days columns */}
            {weekDays.map((day, idx) => {
              const isToday = isSameDay(day, new Date());
              return (
                <div key={idx} className="col-span-1 flex flex-col divide-y divide-slate-800/40">
                  {/* Header Day */}
                  <div className={`h-12 border-b border-slate-800 flex flex-col items-center justify-center p-1 bg-slate-950/5 ${isToday ? "bg-blue-500/5 text-blue-400 border-b-2 border-b-blue-500" : ""}`}>
                    <span className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">
                      {day.toLocaleDateString("en-US", { weekday: "short" })}
                    </span>
                    <span className={`text-sm font-semibold mt-0.5 ${isToday ? "text-blue-400" : "text-slate-300"}`}>
                      {day.getDate()}
                    </span>
                  </div>

                  {/* Hour blocks */}
                  {hours.map(hour => {
                    const cellAppointments = getAppointmentsForTime(day, hour);
                    return (
                      <div 
                        key={hour} 
                        className="h-16 relative hover:bg-slate-800/20 group cursor-pointer transition-colors"
                        onClick={() => {
                          const start = new Date(day.getTime());
                          start.setHours(hour, 0, 0, 0);
                          const end = new Date(day.getTime());
                          end.setHours(hour + 1, 0, 0, 0);
                          onSelectSlot(start, end);
                        }}
                      >
                        {/* Hover Quick Add Action */}
                        <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity p-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white">
                          <Plus className="w-3.5 h-3.5" />
                        </div>

                        {/* Rendering appointments cards inside cells */}
                        {cellAppointments.map(appt => (
                          <div
                            key={appt.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectAppointment(appt.id);
                            }}
                            className={`
                              absolute inset-x-1 top-1 bottom-1 rounded-lg p-1.5 text-[10px] font-medium leading-tight flex flex-col justify-between overflow-hidden shadow border border-blue-500/20 transition-transform hover:scale-[1.02] active:scale-95
                              ${appt.status === "CONFIRMED" ? "bg-blue-950/60 text-blue-300" : "bg-amber-950/60 text-amber-300 border-amber-500/20"}
                            `}
                          >
                            <p className="font-semibold truncate">{appt.patientName}</p>
                            <p className="text-[9px] text-slate-400 truncate">{appt.doctorName}</p>
                            <span className="text-[8px] opacity-75 mt-0.5 font-mono truncate">
                              {new Date(appt.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* Daily View layout */}
        {view === "day" && (
          <div className="grid grid-cols-4 divide-x divide-slate-800 border-b border-slate-800 h-full">
            <div className="col-span-1 pr-4 py-4 space-y-4">
              <div className="text-center bg-slate-950/20 p-4 rounded-xl border border-slate-800/40">
                <p className="text-xs uppercase tracking-widest text-slate-500 font-semibold">Active view</p>
                <h3 className="text-xl font-bold text-slate-100 mt-2">Single Day Grid</h3>
                <p className="text-xs text-slate-500 mt-2">Provides dense listing details for targeted consultations.</p>
              </div>
            </div>
            
            <div className="col-span-3 divide-y divide-slate-800/50 flex flex-col p-4 overflow-y-auto">
              <h4 className="text-sm font-semibold border-b border-slate-800 pb-2 mb-4 text-slate-400">Consultation Lane</h4>
              {hours.map(hour => {
                const cellAppointments = getAppointmentsForTime(currentDate, hour);
                return (
                  <div key={hour} className="flex gap-4 py-3 border-b border-slate-800/30 group">
                    <span className="w-16 text-xs text-slate-500 font-mono pt-1 text-right">{hour.toString().padStart(2, "0")}:00</span>
                    <div className="flex-1 flex flex-wrap gap-2">
                      {cellAppointments.length > 0 ? (
                        cellAppointments.map(appt => (
                          <div 
                            key={appt.id}
                            onClick={() => onSelectAppointment(appt.id)}
                            className="bg-blue-950/50 border border-blue-500/20 p-2.5 rounded-lg text-xs w-60 hover:border-blue-500 cursor-pointer transition-colors"
                          >
                            <p className="font-semibold">{appt.patientName}</p>
                            <p className="text-slate-400 mt-0.5">Doctor: {appt.doctorName}</p>
                            <p className="text-[10px] text-slate-500 mt-1 font-mono">
                              {new Date(appt.startTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} - 
                              {new Date(appt.endTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                            </p>
                          </div>
                        ))
                      ) : (
                        <button
                          onClick={() => {
                            const start = new Date(currentDate.getTime());
                            start.setHours(hour, 0, 0, 0);
                            const end = new Date(currentDate.getTime());
                            end.setHours(hour + 1, 0, 0, 0);
                            onSelectSlot(start, end);
                          }}
                          className="text-xs text-slate-600 hover:text-blue-500 border border-dashed border-slate-800 hover:border-blue-500/40 hover:bg-blue-600/5 px-4 py-2 rounded-lg flex items-center gap-1.5 transition-all"
                        >
                          <Plus className="w-3.5 h-3.5" /> Book Slot
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Monthly View fallback */}
        {view === "month" && (
          <div className="p-8 text-center space-y-4">
            <h4 className="text-lg font-bold">Monthly Schedule Grid</h4>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Provides aggregated clinic scheduling maps. Standard day view is recommended for micro-slot configurations.
            </p>
            <button 
              onClick={() => setView("week")}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold shadow"
            >
              Switch to Week View
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
