import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Search, Calendar, Settings, ArrowRight, Activity, Stethoscope } from "lucide-react";

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  userRole: string;
}

interface CommandItem {
  title: string;
  category: string;
  action: () => void;
  icon: React.ReactNode;
}

export function CommandPalette({ isOpen, onClose, userRole }: CommandPaletteProps) {
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const commands: CommandItem[] = [
    {
      title: "Go to Dashboard",
      category: "Navigation",
      icon: <Activity className="w-4 h-4" />,
      action: () => { navigate("/dashboard"); onClose(); }
    },
    {
      title: "View Appointments Calendar",
      category: "Navigation",
      icon: <Calendar className="w-4 h-4" />,
      action: () => { navigate("/appointments"); onClose(); }
    },
    {
      title: "View Patient Queue",
      category: "Navigation",
      icon: <Activity className="w-4 h-4" />,
      action: () => { navigate("/queue"); onClose(); }
    },
    {
      title: "Manage Doctors Profiles",
      category: "Administration",
      icon: <Stethoscope className="w-4 h-4" />,
      action: () => { navigate("/doctors-staff"); onClose(); }
    },
    {
      title: "Settings & Configuration",
      category: "System",
      icon: <Settings className="w-4 h-4" />,
      action: () => { navigate("/settings"); onClose(); }
    }
  ];

  // Filter commands by search string and role permissions
  const allowedCategories = ["Navigation", "System"];
  if (["SUPER_ADMIN", "HOSPITAL_ADMIN"].includes(userRole)) {
    allowedCategories.push("Administration");
  }

  const filteredCommands = commands.filter(cmd => {
    const matchesRole = allowedCategories.includes(cmd.category);
    const matchesSearch = cmd.title.toLowerCase().includes(search.toLowerCase());
    return matchesRole && matchesSearch;
  });

  // Handle arrow keys navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
        }
      } else if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, selectedIndex, filteredCommands, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 px-4 bg-slate-950/80 backdrop-blur-sm">
      {/* Background closer */}
      <div className="fixed inset-0" onClick={onClose} />

      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[480px]">
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 border-b border-slate-800 h-14 bg-slate-950/40">
          <Search className="w-5 h-5 text-slate-500 flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            placeholder="Type a command or search..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setSelectedIndex(0); }}
            className="w-full h-full bg-transparent text-slate-100 placeholder-slate-500 focus:outline-none text-sm"
          />
          <button 
            onClick={onClose}
            className="text-[10px] bg-slate-800 text-slate-400 px-2 py-1 rounded font-mono hover:bg-slate-700"
          >
            ESC
          </button>
        </div>

        {/* Command Items List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {filteredCommands.length > 0 ? (
            <div className="space-y-1">
              {filteredCommands.map((cmd, idx) => {
                const isSelected = idx === selectedIndex;
                return (
                  <div
                    key={idx}
                    onClick={cmd.action}
                    className={`
                      flex items-center justify-between px-3 py-2.5 rounded-lg text-sm cursor-pointer transition-all duration-150
                      ${isSelected ? "bg-blue-600 text-white font-medium shadow-md shadow-blue-600/10" : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"}
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`p-1 rounded ${isSelected ? "bg-blue-500" : "bg-slate-800"}`}>
                        {cmd.icon}
                      </div>
                      <span>{cmd.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-[10px] font-medium tracking-wide uppercase px-1.5 py-0.5 rounded ${isSelected ? "bg-blue-500 text-white" : "bg-slate-800 text-slate-500"}`}>
                        {cmd.category}
                      </span>
                      {isSelected && <ArrowRight className="w-4 h-4 animate-pulse" />}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-12 text-center">
              <p className="text-slate-500 text-sm">No commands found matching "{search}"</p>
            </div>
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2 border-t border-slate-800 bg-slate-950/20 text-[10px] text-slate-500 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span>↑↓ to navigate</span>
            <span>↵ to select</span>
          </div>
          <span>QuantForge Command Menu v1.0</span>
        </div>
      </div>
    </div>
  );
}
