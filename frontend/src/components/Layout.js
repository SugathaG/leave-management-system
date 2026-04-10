import React, { useState } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const navItems = {
  student: [
    { path: '/dashboard',               label: 'Dashboard',    icon: '🏠' },
    { path: '/dashboard/apply-leave',   label: 'Apply Leave',  icon: '📝' },
    { path: '/dashboard/leave-history', label: 'Leave History',icon: '📋' },
  ],
  advisor: [
    { path: '/dashboard', label: 'Dashboard',     icon: '🏠' },
  ],
  hod: [
    { path: '/dashboard', label: 'Dashboard',     icon: '🏠' },
  ],
};

const roleColors = {
  student: 'from-indigo-500 to-purple-600',
  advisor: 'from-emerald-500 to-teal-600',
  hod:     'from-amber-500 to-orange-600',
};

const roleLabels = { student: 'Student', advisor: 'Faculty Advisor', hod: 'Head of Department' };

export default function Layout() {
  const { user, logout }       = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const navigate   = useNavigate();
  const location   = useLocation();
  const [mobile, setMobile] = useState(false);

  const items = navItems[user?.role] || [];

  const handleLogout = () => { logout(); navigate('/login'); };

  const isActive = (path) =>
    path === '/dashboard'
      ? location.pathname === '/dashboard'
      : location.pathname.startsWith(path);

  return (
    <div className="min-h-screen flex bg-gray-50 dark:bg-gray-950 font-sans">
      {/* Mobile overlay */}
      {mobile && (
        <div
          className="fixed inset-0 bg-black/40 z-30 lg:hidden"
          onClick={() => setMobile(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed top-0 left-0 h-full w-64 z-40 flex flex-col
        bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800
        shadow-xl transition-transform duration-300
        ${mobile ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 lg:static lg:shadow-none
      `}>
        {/* Brand */}
        <div className="p-6 border-b border-gray-100 dark:border-gray-800">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleColors[user?.role]} flex items-center justify-center shadow-md`}>
              <span className="text-xl">🏫</span>
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 dark:text-white leading-tight">LeaveTrack</h1>
              <p className="text-xs text-gray-400 dark:text-gray-500">Management System</p>
            </div>
          </div>
        </div>

        {/* User Card */}
        <div className="mx-3 mt-4 p-4 rounded-2xl bg-gradient-to-br from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-800/50 border border-gray-200 dark:border-gray-700">
          <div className={`w-10 h-10 rounded-full bg-gradient-to-br ${roleColors[user?.role]} flex items-center justify-center text-white font-bold text-base mb-2`}>
            {user?.name?.charAt(0).toUpperCase()}
          </div>
          <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">{user?.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{roleLabels[user?.role]}</p>
          <span className="inline-block mt-1.5 text-xs px-2 py-0.5 rounded-full bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-600 font-medium truncate max-w-full">
            {user?.department}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <p className="text-xs font-semibold text-gray-400 dark:text-gray-600 uppercase tracking-wider px-4 mb-3">Menu</p>
          {items.map(item => (
            <button
              key={item.path}
              onClick={() => { navigate(item.path); setMobile(false); }}
              className={isActive(item.path) ? 'nav-item-active w-full' : 'nav-item w-full'}
            >
              <span className="text-base">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        {/* Bottom actions */}
        <div className="p-4 border-t border-gray-100 dark:border-gray-800 space-y-2">
          <button
            onClick={toggleTheme}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <span className="text-base">{isDark ? '☀️' : '🌙'}</span>
            {isDark ? 'Light Mode' : 'Dark Mode'}
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <span className="text-base">🚪</span>
            Logout
          </button>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-0">
        {/* Top header */}
        <header className="sticky top-0 z-20 bg-white/80 dark:bg-gray-900/80 backdrop-blur border-b border-gray-200 dark:border-gray-800 px-4 lg:px-6 py-3 flex items-center gap-4">
          {/* Hamburger */}
          <button
            className="lg:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-400"
            onClick={() => setMobile(true)}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <div className="flex-1">
            <h2 className="text-base font-semibold text-gray-800 dark:text-white">
              Welcome back, <span className="text-indigo-600 dark:text-indigo-400">{user?.name}</span> 👋
            </h2>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>

          {/* Quick actions */}
          <div className="flex items-center gap-2">
            <span className={`hidden sm:inline-flex px-3 py-1.5 rounded-full text-xs font-semibold bg-gradient-to-r ${roleColors[user?.role]} text-white shadow-sm`}>
              {roleLabels[user?.role]}
            </span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
