import React, { createContext, useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ThemeContext } from '../context/ThemeContext';
import { useSocket } from '../context/SocketContext';
import {
  LayoutDashboard,
  CalendarDays,
  FileHeart,
  Users,
  Building,
  Bell,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  Stethoscope,
  Compass
} from 'lucide-react';

const DashboardLayout = ({ children }) => {
  const { user, handleLogout } = useAuth();
  const { theme, toggleTheme } = useContext(ThemeContext);
  const socket = useSocket();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (socket) {
      const handleNewNotif = (notif) => {
        setNotifications((prev) => [notif, ...prev]);
      };
      
      socket.on('new_inapp_notification', handleNewNotif);
      socket.on('new_notification', handleNewNotif);

      return () => {
        socket.off('new_inapp_notification', handleNewNotif);
        socket.off('new_notification', handleNewNotif);
      };
    }
  }, [socket]);

  const navigation = {
    patient: [
      { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
      { name: 'AI Care Navigator', href: '/navigator', icon: Compass },
      { name: 'Appointments', href: '/appointments', icon: CalendarDays },
      { name: 'Medical Reports', href: '/reports', icon: FileHeart },
    ],
    doctor: [
      { name: 'Overview', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Schedule', href: '/appointments', icon: CalendarDays },
    ],
    admin: [
      { name: 'Analytics', href: '/dashboard', icon: LayoutDashboard },
      { name: 'Doctors', href: '/admin/doctors', icon: Users },
      { name: 'Hospitals', href: '/admin/hospitals', icon: Building },
      { name: 'AI Navigator Settings', href: '/admin/symptoms', icon: Compass },
    ],
  };

  const currentNav = navigation[user?.role || 'patient'];

  const clickLogout = () => {
    handleLogout();
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-900 transition-colors duration-200">
      {/* Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-30 w-64 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 transform transition-transform duration-200 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-700">
          <Link to="/dashboard" className="flex items-center gap-2 font-bold text-lg">
            <Stethoscope className="w-6 h-6 animate-pulse\" style={{ color: '#3B82F6' }} />
            <span 
              style={{
                backgroundImage: 'linear-gradient(90deg, #3B82F6 0%, #14B8A6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              MediGuide
            </span>
          </Link>
          <button className="lg:hidden p-1 dark:text-white" onClick={() => setSidebarOpen(false)}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="p-4 space-y-1">
          {currentNav?.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.href;
            return (
              <Link
                key={item.name}
                to={item.href}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-all ${
                  active
                    ? 'bg-primary-500 text-white shadow-md'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-700 dark:hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span>{item.name}</span>
              </Link>
            );
          })}

          <button
            onClick={clickLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-danger-500 hover:bg-danger-50 dark:hover:bg-red-950/20 transition-all mt-8"
          >
            <LogOut className="w-5 h-5" />
            <span>Sign Out</span>
          </button>
        </nav>
      </aside>

      {/* Main Body */}
      <div className={`flex-1 transition-all duration-200 lg:pl-64`}>
        {/* Top Navbar */}
        <header className="h-16 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between px-6 sticky top-0 z-20">
          <button className="lg:hidden p-1 text-slate-600 dark:text-slate-300" onClick={() => setSidebarOpen(!sidebarOpen)}>
            <Menu className="w-6 h-6" />
          </button>
          
          <div className="flex items-center gap-4 ml-auto">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-full"
            >
              {theme === 'dark' ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setNotifOpen(!notifOpen)}
                className="p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 rounded-full relative"
              >
                <Bell className="w-5 h-5" />
                {notifications.length > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-danger-500 rounded-full ring-2 ring-white dark:ring-slate-800"></span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg shadow-xl py-2 z-50">
                  <h3 className="px-4 py-2 font-semibold text-sm border-b border-slate-100 dark:border-slate-700 text-slate-800 dark:text-white">
                    Notifications
                  </h3>
                  <div className="max-h-60 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-3 text-xs text-slate-500 text-center">No notifications yet.</p>
                    ) : (
                      notifications.map((n, i) => (
                        <div key={i} className="px-4 py-3 border-b border-slate-50 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors">
                          <p className="text-xs text-slate-800 dark:text-slate-200">{n.message}</p>
                          <span className="text-[10px] text-slate-400 mt-1 block">Just now</span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Metadata */}
            <div className="flex items-center gap-2 border-l border-slate-200 dark:border-slate-700 pl-4">
              <div className="w-8 h-8 rounded-full bg-primary-600 text-white flex items-center justify-center font-bold text-sm shadow">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block">
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-3">{user?.name}</p>
                <span className="text-[10px] text-slate-400 uppercase font-semibold">{user?.role}</span>
              </div>
            </div>
          </div>
        </header>

        {/* Content Shell */}
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
};

export default DashboardLayout;
