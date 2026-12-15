import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  KeyRound,
  ShieldCheck,
  UserPlus,
  Wifi,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import type { AccessRequest, TeamMember } from '../types';
import milestoneLogo from '../assets/milestone-logo.png';

interface AccessModalProps {
  isOpen: boolean;
  canDismiss: boolean;
  members: TeamMember[];
  pendingRequest: AccessRequest | null;
  isCloudConnected: boolean;
  onClose: () => void;
  onLoginSuccess: (member: TeamMember) => void;
  onSubmitJoinRequest: (name: string, role: string) => void;
  onClearTrackedRequest: () => void;
}

export function AccessModal({
  isOpen,
  canDismiss,
  members,
  pendingRequest,
  isCloudConnected,
  onClose,
  onLoginSuccess,
  onSubmitJoinRequest,
  onClearTrackedRequest,
}: AccessModalProps) {
  const [tab, setTab] = useState<'login' | 'request'>(pendingRequest ? 'request' : 'login');
  const [codeInput, setCodeInput] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);

  const [reqName, setReqName] = useState('');
  const [reqRole, setReqRole] = useState('');
  const [reqError, setReqError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    const cleaned = codeInput.trim();
    if (!cleaned) {
      setLoginError('Please enter your access code (e.g. 001, 002).');
      return;
    }

    const match = members.find(
      (m) => m.code.toLowerCase() === cleaned.toLowerCase()
    );
    if (!match) {
      setLoginError(
        `No teammate found for code "${cleaned}". Check your code or request access from Admin (001).`
      );
      return;
    }

    setCodeInput('');
    onLoginSuccess(match);
  };

  const handleRequestSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setReqError(null);
    if (!reqName.trim()) {
      setReqError('Please enter your name so Admin (001) knows who is requesting access.');
      return;
    }
    onSubmitJoinRequest(reqName.trim(), reqRole.trim() || 'Team Member');
    setReqName('');
    setReqRole('');
  };

  const approvedMember =
    pendingRequest?.status === 'approved' && pendingRequest.assignedCode
      ? members.find((m) => m.code === pendingRequest.assignedCode)
      : undefined;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      onClick={canDismiss ? onClose : undefined}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Brand Header */}
        <div className="relative border-b border-slate-200 bg-gradient-to-b from-white to-indigo-50/60 px-6 pt-4 pb-4 text-center dark:border-slate-800 dark:from-slate-900 dark:to-slate-900">
          {canDismiss && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 right-4 rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          )}

          <div className="mx-auto flex h-24 w-44 items-center justify-center overflow-hidden rounded-2xl dark:bg-white dark:px-2">
            <img
              src={milestoneLogo}
              alt="Milestone"
              className="h-36 w-36 max-w-none object-contain select-none"
            />
          </div>
          <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Team Project Tracker &bull; Workspace Access
          </p>

          <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
            {isCloudConnected ? (
              <>
                <Wifi className="h-3 w-3 text-emerald-500" />
                Real-Time Cloud Sync Active
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-amber-500" />
                Local Browser Mode
              </>
            )}
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950/60">
          <button
            type="button"
            onClick={() => setTab('login')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
              tab === 'login'
                ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            Enter Access Code
          </button>
          <button
            type="button"
            onClick={() => setTab('request')}
            className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
              tab === 'request'
                ? 'bg-white text-indigo-600 shadow-2xs dark:bg-slate-800 dark:text-indigo-400'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            Request Access
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-6">
          {tab === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Your Team Access Code
                </label>
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => {
                    setCodeInput(e.target.value);
                    setLoginError(null);
                  }}
                  placeholder="Enter code (e.g. 001, 002, 003, 004)"
                  className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center font-mono text-base font-bold tracking-widest text-slate-900 placeholder:font-sans placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  autoFocus
                />
              </div>

              {loginError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                  {loginError}
                </div>
              )}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
              >
                Enter Milestone
                <ArrowRight className="h-4 w-4" />
              </button>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/50 dark:text-slate-400">
                <div className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300">
                  <ShieldCheck className="h-3.5 w-3.5 text-indigo-500" />
                  Access Code Guide
                </div>
                <p className="mt-1 text-[11px] leading-relaxed">
                  <strong>001</strong> is Workspace Admin. Teammates use codes{' '}
                  <strong>002</strong>, <strong>003</strong>, <strong>004</strong>, or a code
                  approved by Admin. New here? Switch to <strong>Request Access</strong> above.
                </p>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {pendingRequest ? (
                <div className="space-y-4">
                  {pendingRequest.status === 'pending' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/50 dark:text-amber-300">
                        <Clock className="h-5 w-5 animate-pulse" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        Request Sent to Admin (001)
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Requested as <strong>{pendingRequest.name}</strong> ({pendingRequest.role}).
                        Once Admin accepts your request, your access code will appear right here.
                      </p>
                    </div>
                  )}

                  {pendingRequest.status === 'approved' && (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-900/50 dark:text-emerald-300">
                        <CheckCircle2 className="h-5 w-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        Access Approved!
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Welcome, <strong>{pendingRequest.name}</strong>! Your personal access code
                        is:
                      </p>
                      <div className="my-3 inline-block rounded-xl border border-emerald-300 bg-white px-5 py-2 font-mono text-2xl font-bold tracking-widest text-emerald-700 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300">
                        {pendingRequest.assignedCode}
                      </div>
                      {approvedMember && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearTrackedRequest();
                            onLoginSuccess(approvedMember);
                          }}
                          className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-500"
                        >
                          Enter Milestone as {approvedMember.name}
                          <ArrowRight className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  )}

                  {pendingRequest.status === 'rejected' && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-center dark:border-rose-900/50 dark:bg-rose-950/30">
                      <div className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-900/50 dark:text-rose-300">
                        <XCircle className="h-5 w-5" />
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                        Request Declined
                      </h3>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        Your access request for <strong>{pendingRequest.name}</strong> was not
                        approved by Admin.
                      </p>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={onClearTrackedRequest}
                    className="w-full rounded-xl border border-slate-200 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    Submit Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleRequestSubmit} className="space-y-3.5">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Your Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={reqName}
                      onChange={(e) => {
                        setReqName(e.target.value);
                        setReqError(null);
                      }}
                      placeholder="e.g. Priya Sharma"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      autoFocus
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Role / Focus (optional)
                    </label>
                    <input
                      type="text"
                      value={reqRole}
                      onChange={(e) => setReqRole(e.target.value)}
                      placeholder="e.g. Mobile Developer, Content, QA"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                  </div>

                  {reqError && (
                    <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
                      {reqError}
                    </div>
                  )}

                  <button
                    type="submit"
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
                  >
                    <UserPlus className="h-4 w-4" />
                    Request Access from Admin
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
