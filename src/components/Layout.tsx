import React, { useState } from 'react';
import {
  Activity,
  Bell,
  Calendar as CalendarIcon,
  CheckSquare,
  Database,
  Kanban,
  LayoutDashboard,
  ListTodo,
  LogOut,
  Menu,
  Moon,
  Plus,
  ShieldCheck,
  Sun,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { NavView, TeamMember, ThemeMode } from '../types';
import milestoneLogo from '../assets/milestone-logo.png';
import { MemberAvatar } from './Badge';

interface LayoutProps {
  projectName: string;
  activeView: NavView;
  onSelectView: (view: NavView) => void;
  currentUser: TeamMember;
  isCloudConnected: boolean;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenNewTask: () => void;
  onOpenDataModal: () => void;
  onOpenSwitchAccount: () => void;
  counts: {
    myPending: number;
    totalTasks: number;
    overdueTasks: number;
    pendingRequests: number;
  };
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavView; label: string; icon: React.ReactNode }> = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { id: 'my-tasks', label: 'My Tasks', icon: <CheckSquare className="h-4 w-4" /> },
  { id: 'all-tasks', label: 'All Tasks', icon: <ListTodo className="h-4 w-4" /> },
  { id: 'kanban', label: 'Kanban Board', icon: <Kanban className="h-4 w-4" /> },
  { id: 'calendar', label: 'Calendar', icon: <CalendarIcon className="h-4 w-4" /> },
  { id: 'team', label: 'Team', icon: <Users className="h-4 w-4" /> },
  { id: 'activity', label: 'Activity Log', icon: <Activity className="h-4 w-4" /> },
];

export function Layout({
  projectName,
  activeView,
  onSelectView,
  currentUser,
  isCloudConnected,
  cloudSyncStatus,
  theme,
  onToggleTheme,
  onOpenNewTask,
  onOpenDataModal,
  onOpenSwitchAccount,
  counts,
  children,
}: LayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeView);

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand */}
        <div className="relative flex flex-col items-center border-b border-slate-200 px-4 pt-3 pb-3 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="absolute top-3 right-3 rounded-lg p-1 text-slate-400 hover:bg-slate-100 lg:hidden dark:hover:bg-slate-800"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex h-24 w-44 items-center justify-center overflow-hidden rounded-xl dark:bg-white dark:px-2">
            <img
              src={milestoneLogo}
              alt="Milestone"
              className="h-36 w-36 max-w-none object-contain select-none"
            />
          </div>
          <p className="mt-1 max-w-full truncate text-[11px] font-medium text-slate-500 dark:text-slate-400">
            {projectName}
          </p>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            let badge: React.ReactNode = null;

            if (item.id === 'my-tasks' && counts.myPending > 0) {
              badge = (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {counts.myPending}
                </span>
              );
            } else if (item.id === 'all-tasks' && counts.totalTasks > 0) {
              badge = (
                <span className="text-[11px] font-medium text-slate-400 dark:text-slate-500">
                  {counts.totalTasks}
                </span>
              );
            } else if (item.id === 'calendar' && counts.overdueTasks > 0) {
              badge = (
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/70 dark:text-rose-300">
                  {counts.overdueTasks}
                </span>
              );
            } else if (
              item.id === 'team' &&
              currentUser.isAdmin &&
              counts.pendingRequests > 0
            ) {
              badge = (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  {counts.pendingRequests} new
                </span>
              );
            }

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <span
                    className={
                      isActive ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'
                    }
                  >
                    {item.icon}
                  </span>
                  {item.label}
                </span>
                {badge}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Account & Sync Controls */}
      <div className="space-y-2.5 border-t border-slate-200 p-3 dark:border-slate-800">
        {/* Sync Status Badge */}
        <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 text-[11px] dark:border-slate-800 dark:bg-slate-950/50">
          <span className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-300">
            {isCloudConnected ? (
              <>
                <Wifi
                  className={`h-3.5 w-3.5 ${
                    cloudSyncStatus === 'error'
                      ? 'text-rose-500'
                      : cloudSyncStatus === 'syncing'
                        ? 'text-amber-500 animate-pulse'
                        : 'text-emerald-500'
                  }`}
                />
                {cloudSyncStatus === 'error'
                  ? 'Cloud Sync Error'
                  : cloudSyncStatus === 'syncing'
                    ? 'Syncing Cloud...'
                    : 'Cloud Live Sync'}
              </>
            ) : (
              <>
                <WifiOff className="h-3.5 w-3.5 text-slate-400" />
                Local Mode
              </>
            )}
          </span>
          {isCloudConnected && (
            <span className="h-2 w-2 rounded-full bg-emerald-500" title="Connected to Supabase" />
          )}
        </div>

        {/* Signed-in User Card */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex min-w-0 items-center gap-2.5">
            <MemberAvatar member={currentUser} size="sm" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {currentUser.name}
                </p>
                {currentUser.isAdmin && (
                  <span title="Workspace Admin">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-indigo-500" />
                  </span>
                )}
              </div>
              <p className="truncate font-mono text-[10px] text-slate-500 dark:text-slate-400">
                Code: {currentUser.code} {currentUser.isAdmin ? '• Admin' : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onOpenSwitchAccount();
              setMobileMenuOpen(false);
            }}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-600 hover:text-white dark:border-rose-900/70 dark:bg-rose-950/50 dark:text-rose-300 dark:hover:bg-rose-600 dark:hover:text-white"
            title="Logout or Switch Account"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Logout / Switch</span>
          </button>
        </div>

        {currentUser.isAdmin && (
          <button
            type="button"
            onClick={() => {
              onOpenDataModal();
              setMobileMenuOpen(false);
            }}
            className="flex w-full items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Database className="h-3.5 w-3.5 text-slate-400" />
            Data &amp; Backups
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="sticky top-0 h-screen">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="h-full w-72 border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-slate-900 sm:text-lg dark:text-slate-100">
                {currentNav?.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Admin Pending Join Request Pill */}
            {currentUser.isAdmin && counts.pendingRequests > 0 && (
              <button
                type="button"
                onClick={() => onSelectView('team')}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
              >
                <Bell className="h-3.5 w-3.5 animate-bounce" />
                <span>
                  {counts.pendingRequests} join{' '}
                  {counts.pendingRequests === 1 ? 'request' : 'requests'}
                </span>
              </button>
            )}

            {/* Account Switcher Pill */}
            <button
              type="button"
              onClick={onOpenSwitchAccount}
              className="hidden items-center gap-3 rounded-full border border-slate-200 bg-white px-4 py-1.5 shadow-2xs transition-colors hover:border-indigo-300 hover:bg-indigo-50/50 sm:flex dark:border-slate-700 dark:bg-slate-800/90 dark:hover:border-indigo-600"
              title="Switch account or request access"
            >
              <MemberAvatar member={currentUser} size="md" />
              <div className="text-left leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {currentUser.name}
                  </span>
                  {currentUser.isAdmin && (
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
                  )}
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {currentUser.role}
                </p>
              </div>
              <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-mono text-xs font-bold text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
                #{currentUser.code}
              </span>
            </button>

            {/* Theme Toggle */}
            <button
              type="button"
              onClick={onToggleTheme}
              className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Primary New Task CTA */}
            <button
              type="button"
              onClick={onOpenNewTask}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              <span>New Task</span>
            </button>
          </div>
        </header>

        {/* View Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
