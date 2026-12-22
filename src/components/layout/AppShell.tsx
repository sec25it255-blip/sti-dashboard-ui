import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowLeft,
  Award,
  BarChart3,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FilePlus2,
  FolderKanban,
  GitCompare,
  History,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  ShieldCheck,
  Sliders,
  Sparkles,
  User,
  UserCheck,
  Users,
  X,
  ClipboardCheck,
  Layers,
} from 'lucide-react';
import { clsx } from 'clsx';
import { useAuthStore } from '@/store/authStore';
import { api } from '@/services/api';

interface NavItem {
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
}

const STUDENT_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'My Skills', to: '/student/skills', icon: Sparkles },
  { label: 'My Events', to: '/student/activities', icon: Activity },
  { label: 'Event Opportunities', to: '/student/events', icon: Calendar },
  { label: 'Event Invitations', to: '/student/invitations', icon: Mail },
  { label: 'History', to: '/student/history', icon: History },
];

const FACULTY_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/faculty/dashboard', icon: LayoutDashboard },
  { label: 'Student Directory', to: '/faculty/students', icon: Users },
  { label: 'Verification', to: '/faculty/verification', icon: CheckCircle2 },
  { label: 'Event Management', to: '/faculty/events', icon: Calendar },
  { label: 'AI Student Matching', to: '/faculty/matching', icon: Cpu },
  { label: 'Team Formation', to: '/faculty/teams', icon: Layers },
  { label: 'Event Allocation', to: '/faculty/allocations', icon: UserCheck },
];

const ADMIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: LayoutDashboard },
  { label: 'User Management', to: '/admin/users', icon: Users },
  { label: 'Departments & Academic', to: '/admin/departments', icon: Building2 },
  { label: 'Categories', to: '/admin/categories', icon: Layers },
  { label: 'AI Configuration', to: '/admin/ai-config', icon: Sliders },
  { label: 'Audit Logs', to: '/admin/audit-logs', icon: ShieldCheck },
];

function StiLogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={clsx(className, 'shrink-0')}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="8" fill="#E35252" />
      <rect x="6" y="7" width="24" height="3" rx="1.5" fill="#FFA142" />
      <text
        x="18"
        y="24.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="12.5"
        fontWeight="800"
        fontFamily="Inter, ui-sans-serif, system-ui, -apple-system, sans-serif"
        letterSpacing="0.4"
      >
        STI
      </text>
      <rect x="11" y="28" width="14" height="2" rx="1" fill="#FDECE6" />
    </svg>
  );
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems =
    user?.role === 'STUDENT'
      ? STUDENT_NAV
      : user?.role === 'FACULTY'
      ? FACULTY_NAV
      : ADMIN_NAV;

  const { data: notifData } = useQuery({
    queryKey: ['notifications-badge'],
    queryFn: () => api.get<{ unread_count: number }>('/notifications'),
    refetchInterval: 30000,
    enabled: !!user,
  });

  const unreadCount = notifData?.unread_count || 0;

  const currentLabel =
    location.pathname === '/notifications'
      ? 'Notifications'
      : location.pathname === '/student/activities/new'
      ? 'Add Event'
      : location.pathname === '/student/verification'
      ? 'Verification Status'
      : (navItems.find((n) => location.pathname === n.to) || navItems[0])?.label;

  const dashboardHome = `/${(user?.role || 'student').toLowerCase()}/dashboard`;
  const isDashboardHome = location.pathname === dashboardHome;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(dashboardHome);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const renderSidebarContent = (isDrawer: boolean) => {
    const isCollapsed = collapsed && !isDrawer;
    return (
      <div className="flex flex-col h-full bg-sidebar border-r border-border">
        {/* Brand */}
        <div
          className={clsx(
            'h-14 flex items-center border-b border-border',
            isCollapsed ? 'px-2 justify-center relative' : 'px-3.5 justify-between gap-2'
          )}
        >
          <Link
            to={`/${user?.role.toLowerCase()}/dashboard`}
            onClick={() => isDrawer && setMobileOpen(false)}
            className={clsx(
              'flex items-center gap-2.5 overflow-hidden min-w-0',
              isCollapsed && 'justify-center'
            )}
            title="STI Platform"
          >
            <StiLogoMark className="h-9 w-9" />
            {!isCollapsed && (
              <div className="leading-tight truncate">
                <div className="text-sm font-semibold tracking-tight text-zinc-50">STI Platform</div>
                <div className="text-[10px] text-zinc-500 uppercase tracking-wider">{user?.role} Portal</div>
              </div>
            )}
          </Link>
          {!isDrawer && !isCollapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-elevated shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
          {isDrawer && (
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden h-9 w-9 flex items-center justify-center rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-elevated shrink-0"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {!isDrawer && isCollapsed && (
          <div className="hidden lg:flex justify-center pt-2 px-2">
            <button
              onClick={() => setCollapsed(false)}
              className="h-8 w-8 flex items-center justify-center rounded-md text-zinc-500 hover:text-zinc-200 hover:bg-elevated"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                title={isCollapsed ? item.label : undefined}
                className={clsx(
                  'flex items-center gap-2.5 px-2.5 py-2.5 lg:py-2 rounded-lg text-[13px] font-medium transition-colors min-h-[40px] lg:min-h-0',
                  isCollapsed && 'justify-center px-2',
                  active
                    ? 'sti-nav-active text-violet-300 border border-transparent'
                    : 'text-zinc-400 hover:text-zinc-100 hover:bg-elevated border border-transparent'
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!isCollapsed && <span className="truncate flex-1">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="p-2.5 border-t border-border">
          {user?.role === 'STUDENT' ? (
            <Link
              to="/student/profile"
              onClick={() => setMobileOpen(false)}
              title="Open My Profile"
              className={clsx(
                'flex items-center gap-2.5 px-2 py-2 rounded-lg bg-elevated/60 hover:bg-violet-500/10 border border-transparent hover:border-violet-500/25 transition-colors cursor-pointer',
                isCollapsed && 'justify-center'
              )}
            >
              <div className="h-7 w-7 rounded-full bg-violet-600/25 border border-violet-500/30 flex items-center justify-center text-xs font-semibold text-violet-200 shrink-0">
                {(user?.full_name || 'U').charAt(0)}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-zinc-100 truncate">{user?.full_name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{user?.email}</div>
                </div>
              )}
            </Link>
          ) : (
            <div className={clsx('flex items-center gap-2.5 px-2 py-2 rounded-lg bg-elevated/60', isCollapsed && 'justify-center')}>
              <div className="h-7 w-7 rounded-full bg-violet-600/25 border border-violet-500/30 flex items-center justify-center text-xs font-semibold text-violet-200 shrink-0">
                {(user?.full_name || 'U').charAt(0)}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-zinc-100 truncate">{user?.full_name}</div>
                  <div className="text-[11px] text-zinc-500 truncate">{user?.email}</div>
                </div>
              )}
            </div>
          )}
          <button
            onClick={handleLogout}
            className={clsx(
              'mt-1.5 w-full flex items-center gap-2 px-2.5 py-2 lg:py-1.5 rounded-lg text-xs text-zinc-400 hover:text-red-300 hover:bg-red-500/10 transition-colors min-h-[38px] lg:min-h-0',
              isCollapsed && 'justify-center'
            )}
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCollapsed && <span>Sign out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-canvas text-zinc-100 w-full max-w-full overflow-x-clip">
      {/* Desktop sidebar */}
      <aside className={clsx('hidden lg:block shrink-0 transition-all duration-200 sticky top-0 h-screen', collapsed ? 'w-[68px]' : 'w-60')}>
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <div className="relative w-[min(17rem,85vw)] h-full z-10 max-w-full">{renderSidebarContent(true)}</div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* Mobile-only header */}
        <header className="lg:hidden h-14 border-b border-border bg-sidebar sticky top-0 z-30 px-3 sm:px-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="h-9 w-9 flex items-center justify-center rounded-lg border border-border text-zinc-700 hover:bg-elevated shrink-0"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <Link to={dashboardHome} className="flex items-center gap-2 min-w-0">
              <StiLogoMark className="h-7 w-7" />
              <span className="text-sm font-semibold text-zinc-900 truncate">STI Platform</span>
            </Link>
          </div>
          <Link
            to="/notifications"
            className="relative h-9 w-9 rounded-lg border border-border bg-elevated/60 hover:bg-elevated flex items-center justify-center text-zinc-700 shrink-0"
            title="Notifications"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] rounded-full bg-violet-600 text-[10px] font-semibold text-white flex items-center justify-center px-1">
                {unreadCount}
              </span>
            )}
          </Link>
        </header>

        <main className="flex-1 p-3.5 sm:p-5 lg:p-6 w-full min-w-0">
          {!isDashboardHome && (
            <button
              onClick={handleBack}
              className="mb-3 inline-flex items-center gap-1.5 text-xs font-medium text-zinc-500 hover:text-zinc-900 transition-colors min-h-[32px]"
              title="Go back"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
