import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { 
  LayoutDashboard, 
  CalendarDays, 
  Users, 
  Bell, 
  Search, 
  LogOut, 
  Settings, 
  Menu, 
  X,
  Stethoscope,
  Activity
} from "lucide-react";
import { CommandPalette } from "../ui/CommandPalette";

interface SidebarItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: string[];
}

interface DashboardLayoutProps {
  children: React.ReactNode;
  user: {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
    hospitalName?: string;
  };
}

export function DashboardLayout({ children, user }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await fetch("/api/v1/notifications");
        if (response.ok) {
          const data = await response.json();
          if (data && data.length > 0) {
            setNotifications(data);
            return;
          }
        }
      } catch (error) {
        console.error("Failed to fetch notifications from backend, using mock notifications instead.");
      }
      
      // Fallback mocks
      setNotifications([
        {
          id: "notif-1",
          title: "Patient Checked In",
          message: "Bruce Wayne checked in for General Medicine.",
          createdAt: new Date(Date.now() - 120000).toISOString() // 2 mins ago
        },
        {
          id: "notif-2",
          title: "Upcoming Sync complete",
          message: "Doctor Gregory House calendar synced with Google Calendar.",
          createdAt: new Date(Date.now() - 900000).toISOString() // 15 mins ago
        }
      ]);
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, []);

  const sidebarItems: SidebarItem[] = [
    {
      label: "Dashboard",
      path: "/dashboard",
      icon: <LayoutDashboard className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE", "PATIENT"]
    },
    {
      label: "Appointments",
      path: "/appointments",
      icon: <CalendarDays className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE", "PATIENT"]
    },
    {
      label: "Patient Queue",
      path: "/queue",
      icon: <Activity className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"]
    },
    {
      label: "Doctor Management",
      path: "/doctors-staff",
      icon: <Stethoscope className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN"]
    },
    {
      label: "Patient Registry",
      path: "/patients-staff",
      icon: <Users className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE"]
    },
    {
      label: "Profile Settings",
      path: "/settings",
      icon: <Settings className="w-5 h-5" />,
      roles: ["SUPER_ADMIN", "HOSPITAL_ADMIN", "RECEPTIONIST", "DOCTOR", "NURSE", "PATIENT"]
    }
  ];

  const filteredItems = sidebarItems.filter(item => item.roles.includes(user.role));

  const handleLogout = () => {
    // Clear mock tokens and navigate to login
    navigate("/login");
  };

  // Keyboard shortcut listener for Command Palette (Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setIsCommandPaletteOpen(prev => !prev);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-950 text-slate-100 font-sans">
      
      {/* 1. Command Palette Modal */}
      <CommandPalette 
        isOpen={isCommandPaletteOpen} 
        onClose={() => setIsCommandPaletteOpen(false)} 
        userRole={user.role} 
      />

      {/* 2. Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* 3. Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 flex flex-col w-64 border-r border-slate-800 bg-slate-900/40 backdrop-blur-xl transition-transform duration-300 lg:translate-x-0 lg:static lg:z-auto lg:bg-slate-900/20
        ${isSidebarOpen ? "translate-x-0" : "-translate-x-full"}
      `}>
        {/* Brand Header */}
        <div className="flex items-center justify-between h-16 px-6 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-600 font-bold text-white text-lg">
              Q
            </div>
            <span className="font-semibold text-lg tracking-tight bg-gradient-to-r from-white to-slate-400 bg-clip-text text-transparent">
              QuantForge Health
            </span>
          </div>
          <button 
            className="lg:hidden text-slate-400 hover:text-white"
            onClick={() => setIsSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Badge Info */}
        <div className="px-6 py-4 border-b border-slate-800 bg-slate-950/20">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center border border-slate-700 font-medium text-blue-400">
              {user.firstName[0]}{user.lastName[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate text-slate-100">{user.firstName} {user.lastName}</p>
              <p className="text-xs text-slate-500 uppercase tracking-widest font-mono mt-0.5">{user.role.replace("_", " ")}</p>
            </div>
          </div>
        </div>

        {/* Sidebar Nav Items */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {filteredItems.map((item, idx) => {
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={idx}
                to={item.path}
                className={`
                  flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200
                  ${isActive 
                    ? "bg-blue-600/10 text-blue-400 border-l-2 border-blue-500 pl-3.5" 
                    : "text-slate-400 hover:bg-slate-800/40 hover:text-slate-100"}
                `}
                onClick={() => setIsSidebarOpen(false)}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Sidebar Footer */}
        <div className="p-4 border-t border-slate-800">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-3 text-sm font-medium text-slate-400 hover:bg-slate-800/40 hover:text-red-400 rounded-lg transition-colors duration-200"
          >
            <LogOut className="w-5 h-5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* 4. Main Body Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Navbar Header */}
        <header className="flex items-center justify-between h-16 px-6 border-b border-slate-800 bg-slate-950/40 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden text-slate-400 hover:text-white"
              onClick={() => setIsSidebarOpen(true)}
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Global search trigger (Ctrl+K indicator) */}
            <div 
              onClick={() => setIsCommandPaletteOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-800 bg-slate-900/50 text-slate-500 hover:border-slate-700 cursor-pointer text-sm transition-all duration-200"
            >
              <Search className="w-4 h-4" />
              <span>Search or type a command...</span>
              <kbd className="bg-slate-950 border border-slate-800 text-[10px] px-1.5 py-0.5 rounded font-mono ml-3">
                Ctrl K
              </kbd>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Hospital Entity Label */}
            {user.hospitalName && (
              <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-800 bg-slate-900/30 text-xs text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {user.hospitalName}
              </span>
            )}

            {/* Notification trigger dropdown */}
            <div className="relative">
              <button 
                onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                className="p-2 rounded-lg border border-slate-800 hover:bg-slate-900 text-slate-400 hover:text-slate-100 relative"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 w-2.5 h-2.5 rounded-full bg-blue-500"></span>
              </button>

              {/* Notification Overlay Menu */}
              {isNotificationsOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                  <div className="absolute right-0 mt-2 w-80 border border-slate-800 bg-slate-900 rounded-xl shadow-2xl p-4 z-50 space-y-3">
                    <h4 className="font-semibold text-sm border-b border-slate-800 pb-2">Recent Notifications</h4>
                    <div className="space-y-3 max-h-60 overflow-y-auto">
                      {notifications.map((notif) => {
                        const timeAgo = (dateStr: string) => {
                          const diff = Date.now() - new Date(dateStr).getTime();
                          const mins = Math.floor(diff / 60000);
                          if (mins < 1) return "Just now";
                          if (mins < 60) return `${mins} mins ago`;
                          const hours = Math.floor(mins / 60);
                          if (hours < 24) return `${hours} hours ago`;
                          return new Date(dateStr).toLocaleDateString();
                        };
                        return (
                          <div key={notif.id} className="text-xs p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                            <p className="font-semibold text-slate-200">{notif.title}</p>
                            <p className="text-slate-400 mt-0.5">{notif.message}</p>
                            <span className="text-[10px] text-slate-600 block mt-1">{timeAgo(notif.createdAt)}</span>
                          </div>
                        );
                      })}
                      {notifications.length === 0 && (
                        <p className="text-xs text-slate-500 text-center py-4">No recent notifications</p>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        {/* Viewport Dashboard Wrapper */}
        <main className="flex-1 p-6 max-w-[1600px] mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}
