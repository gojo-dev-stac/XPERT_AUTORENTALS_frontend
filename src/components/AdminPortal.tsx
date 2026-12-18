import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  Inbox,
  KeyRound,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Menu,
  MessageSquareText,
  Newspaper,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { createClient, type Session } from '@supabase/supabase-js';
import { Link } from 'react-router-dom';
import { apiUrl } from '../utils/api';
import { AdminBlogPanel } from './AdminBlogPanel';
import { AdminTeamPanel } from './AdminTeamPanel';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

type LeadStatus = 'new' | 'contacted' | 'qualified' | 'closed';
type PortalRole = 'admin' | 'sales' | 'blogger';
type PortalSection = 'leads' | 'blog' | 'users';
type Lead = {
  id: number;
  reference: string;
  created_at: string;
  mode: string;
  type: string;
  status: LeadStatus;
  name: string;
  phone: string;
  email: string;
  preferred: string;
  accident: string;
  fault: string;
  accident_date: string | null;
  vehicle: string;
  needs: string;
  message: string;
  admin_notes: string;
};

const statusOptions: { value: LeadStatus; label: string }[] = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'closed', label: 'Closed' },
];

const statusStyles: Record<LeadStatus, string> = {
  new: 'bg-blue-50 text-blue-700 ring-blue-200',
  contacted: 'bg-amber-50 text-amber-700 ring-amber-200',
  qualified: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
  closed: 'bg-slate-100 text-slate-600 ring-slate-200',
};

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

function labelFor(value: string) {
  return value
    .split(/[-_]/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${statusStyles[status]}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {labelFor(status)}
    </span>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  accent,
}: {
  label: string;
  value: number;
  icon: typeof Inbox;
  accent: string;
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{value}</p>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${accent}`}>
          <Icon size={20} aria-hidden="true" />
        </span>
      </div>
    </article>
  );
}

export function AdminPortal() {
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [error, setError] = useState('');
  const [booting, setBooting] = useState(true);
  const [signingIn, setSigningIn] = useState(false);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [savingLeadId, setSavingLeadId] = useState<number | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | LeadStatus>('all');
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [portalRole, setPortalRole] = useState<PortalRole | null>(null);
  const [activeSection, setActiveSection] = useState<PortalSection>('leads');
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordNotice, setPasswordNotice] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const passwordDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = passwordDialogRef.current;
    if (!dialog) return;
    if (passwordDialogOpen && !dialog.open) dialog.showModal();
    else if (!passwordDialogOpen && dialog.open) dialog.close();
  }, [passwordDialogOpen]);

  async function loadLeads(accessToken: string) {
    setLoadingLeads(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/leads/'), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        if (response.status === 403) throw new Error('This account is not authorised to view leads.');
        throw new Error(`Could not load leads (HTTP ${response.status}).`);
      }
      const result = (await response.json()) as Lead[];
      setLeads(result);
      setSelectedLeadId((current) => current ?? result[0]?.id ?? null);
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not load leads. Please try again.');
    } finally {
      setLoadingLeads(false);
    }
  }

  async function loadPortal(accessToken: string) {
    const response = await fetch(apiUrl('/api/portal/permissions/'), {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const result = await response.json();
    if (!response.ok || !['admin', 'sales', 'blogger'].includes(result.role)) {
      throw new Error(result.detail || 'This account does not have an assigned staff role.');
    }

    const role = result.role as PortalRole;
    setPortalRole(role);
    const changeRequired = result.must_change_password === true;
    setMustChangePassword(changeRequired);
    setPasswordDialogOpen(changeRequired);
    if (changeRequired) {
      setLeads([]);
      setSelectedLeadId(null);
      return;
    }
    setActiveSection(role === 'blogger' ? 'blog' : 'leads');
    if (role === 'admin' || role === 'sales') await loadLeads(accessToken);
    else {
      setLeads([]);
      setSelectedLeadId(null);
    }
  }

  useEffect(() => {
    if (!supabase) {
      setAuthError('Supabase authentication is not configured.');
      setBooting(false);
      return;
    }

    let active = true;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      if (!nextSession) {
        setPortalRole(null);
        setLeads([]);
        setSelectedLeadId(null);
      }
    });

    supabase.auth
      .getSession()
      .then(async ({ data, error: sessionError }) => {
        if (sessionError) throw sessionError;
        if (!active) return;
        setSession(data.session);
        if (data.session) await loadPortal(data.session.access_token);
      })
      .catch(async (issue) => {
        if (active) {
          setAuthError(issue instanceof Error ? issue.message : 'Could not restore your session.');
          setSession(null);
          await supabase.auth.signOut({ scope: 'local' });
        }
      })
      .finally(() => {
        if (active) setBooting(false);
      });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const metrics = useMemo(
    () => ({
      total: leads.length,
      new: leads.filter((lead) => lead.status === 'new').length,
      contacted: leads.filter((lead) => lead.status === 'contacted').length,
      qualified: leads.filter((lead) => lead.status === 'qualified').length,
    }),
    [leads],
  );

  const visibleLeads = useMemo(() => {
    const query = search.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesStatus = statusFilter === 'all' || lead.status === statusFilter;
      const matchesSearch =
        !query ||
        [
          lead.reference,
          lead.name,
          lead.email,
          lead.phone,
          lead.type,
          lead.mode,
          lead.message,
          lead.needs,
        ]
          .join(' ')
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesSearch;
    });
  }, [leads, search, statusFilter]);

  const selectedLead =
    visibleLeads.find((lead) => lead.id === selectedLeadId) ?? visibleLeads[0] ?? null;

  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase) return;
    setSigningIn(true);
    setAuthError('');
    try {
      const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
      if (loginError) throw loginError;
      if (!data.session) throw new Error('Sign-in did not create a session.');
      setSession(data.session);
      await loadPortal(data.session.access_token);
    } catch (issue) {
      setAuthError(issue instanceof Error ? issue.message : 'Could not sign in.');
      await supabase.auth.signOut({ scope: 'local' });
    } finally {
      setSigningIn(false);
    }
  }

  async function logout() {
    const { error: logoutError } = await supabase?.auth.signOut({ scope: 'global' }) ?? {};
    if (logoutError) {
      setError(logoutError.message);
      return;
    }
    setSession(null);
    setLeads([]);
    setSelectedLeadId(null);
  }

  function openPasswordDialog() {
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError('');
    setPasswordNotice('');
    setPasswordDialogOpen(true);
  }

  function closePasswordDialog() {
    if (mustChangePassword) return;
    setPasswordDialogOpen(false);
    setPasswordError('');
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!supabase || !session?.user.email) return;
    if (newPassword.length < 12) {
      setPasswordError('Use at least 12 characters for your new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    setChangingPassword(true);
    setPasswordError('');
    setPasswordNotice('');
    try {
      if (mustChangePassword) {
        const response = await fetch(apiUrl('/api/portal/password/'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({ new_password: newPassword }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.detail || result.new_password?.[0] || 'Could not set your password.');
        setMustChangePassword(false);
        setPasswordDialogOpen(false);
      } else {
        const { error: reauthenticationError } = await supabase.auth.signInWithPassword({
          email: session.user.email,
          password: currentPassword,
        });
        if (reauthenticationError) {
          throw new Error('Current password is incorrect. Check it and try again.');
        }

        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword });
        if (updateError) throw updateError;
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordNotice('Your password has been changed.');
      if (mustChangePassword) await loadPortal(session.access_token);
    } catch (issue) {
      setPasswordError(issue instanceof Error ? issue.message : 'Could not change your password.');
    } finally {
      setChangingPassword(false);
    }
  }

  async function updateLead(lead: Lead, status: LeadStatus, adminNotes: string) {
    if (!session) return;
    setSavingLeadId(lead.id);
    setError('');
    try {
      const response = await fetch(apiUrl(`/api/leads/${lead.id}/`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ status, admin_notes: adminNotes }),
      });
      if (!response.ok) throw new Error(`Could not update this lead (HTTP ${response.status}).`);
      setLeads((current) =>
        current.map((item) =>
          item.id === lead.id ? { ...item, status, admin_notes: adminNotes } : item,
        ),
      );
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not update this lead.');
    } finally {
      setSavingLeadId(null);
    }
  }

  if (booting) {
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 text-slate-600">
        <div className="flex items-center gap-3">
          <LoaderCircle className="animate-spin text-blue-600" size={22} aria-hidden="true" />
          <p>Loading admin portal...</p>
        </div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="relative grid min-h-screen place-items-center overflow-hidden bg-[#05080e] px-4 py-8 text-white sm:px-6 sm:py-12">
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#087ff5]/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -right-20 h-[30rem] w-[30rem] rounded-full bg-[#19b9ff]/15 blur-3xl" />
        <div className="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#19b9ff]/20 bg-[#08111e] shadow-2xl shadow-black/40 md:grid-cols-[1.05fr_0.95fr]">
          <section className="hidden flex-col justify-between bg-gradient-to-br from-[#123c68] via-[#0b1b31] to-[#05080e] p-10 md:flex lg:p-12">
            <img className="w-52" src="/brand/xpert.svg" alt="Xpert Autorentals" />
            <div>
              <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#19b9ff]/25 bg-[#19b9ff]/10 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-[#9be3ff]">
                <ShieldCheck size={15} aria-hidden="true" /> Secure admin access
              </span>
              <h1 className="font-display text-4xl font-semibold leading-tight">
                Drive forward.
                <span className="mt-1 block bg-gradient-to-r from-[#19b9ff] to-[#087ff5] bg-clip-text text-transparent">
                  We’ll handle every enquiry.
                </span>
              </h1>
              <p className="mt-4 max-w-sm leading-relaxed text-slate-300">
                Review new leads, follow up with drivers and keep every conversation organised.
              </p>
            </div>
            <p className="text-xs text-slate-400">Xpert Autorentals · Lead management</p>
          </section>
          <section className="p-6 sm:p-10 lg:p-12">
            <Link to="/" className="text-sm font-medium text-slate-400 transition hover:text-[#8bdcff]">
              ← Back to website
            </Link>
            <div className="mt-7 md:mt-9">
              <img className="mb-7 w-48 md:hidden" src="/brand/xpert.svg" alt="Xpert Autorentals" />
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#19b9ff]">Admin portal</p>
              <h2 className="mt-2 font-display text-3xl font-semibold">Welcome back</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-400">
                Sign in with an authorised account to securely view and manage leads.
              </p>
            </div>
            <form onSubmit={login} className="mt-8 space-y-5">
              <label className="block text-sm font-medium text-slate-200" htmlFor="admin-email">
                Email address
                <input
                  id="admin-email"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-[#05080e] px-4 py-3.5 text-white placeholder:text-slate-500 focus:border-[#19b9ff] focus:outline-none focus:ring-4 focus:ring-[#087ff5]/20"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@company.com"
                  required
                />
              </label>
              <label className="block text-sm font-medium text-slate-200" htmlFor="admin-password">
                Password
                <input
                  id="admin-password"
                  className="mt-2 w-full rounded-xl border border-slate-700 bg-[#05080e] px-4 py-3.5 text-white placeholder:text-slate-500 focus:border-[#19b9ff] focus:outline-none focus:ring-4 focus:ring-[#087ff5]/20"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
              </label>
              {authError && (
                <p role="alert" className="rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                  {authError}
                </p>
              )}
              <button
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#48baff]/50 bg-gradient-to-r from-[#087ff5] to-[#0867d8] px-4 py-3.5 font-semibold text-white shadow-lg shadow-[#087ff5]/20 transition hover:brightness-110 disabled:cursor-wait disabled:opacity-70"
                type="submit"
                disabled={signingIn}
              >
                {signingIn && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
                {signingIn ? 'Signing in...' : 'Sign in securely'}
              </button>
            </form>
          </section>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex h-[72px] items-center justify-between gap-4 px-4 sm:px-7 lg:px-9">
          <div className="flex min-w-0 items-center gap-3">
            <button
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
              type="button"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              onClick={() => setMobileMenuOpen((open) => !open)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Xpert Autorentals website">
              <img src="/brand/xpert-on-light.svg" alt="Xpert Autorentals" className="h-9 w-auto max-w-[148px]" />
              <span className="hidden h-8 border-l border-slate-200 sm:block" />
              <span className="hidden text-sm font-semibold text-slate-500 sm:block">Admin workspace</span>
            </Link>
          </div>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            {portalRole && <span className="hidden rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold capitalize text-blue-700 md:inline">{portalRole}</span>}
            <span className="hidden max-w-48 truncate text-sm text-slate-500 md:block">{session.user.email}</span>
            <button
              type="button"
              onClick={openPasswordDialog}
              aria-label="Change password"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              <KeyRound size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Change password</span>
            </button>
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
            >
              <LogOut size={16} aria-hidden="true" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <dialog
        ref={passwordDialogRef}
        aria-labelledby="change-password-title"
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-3xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/60"
        onCancel={(event) => {
          event.preventDefault();
          closePasswordDialog();
        }}
        onClick={(event) => {
          if (event.target === passwordDialogRef.current) closePasswordDialog();
        }}
      >
        <div className="p-6 sm:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="grid h-11 w-11 place-items-center rounded-2xl bg-blue-50 text-blue-700">
                <KeyRound size={21} aria-hidden="true" />
              </span>
              <h2 id="change-password-title" className="mt-4 font-display text-2xl font-semibold">
                {mustChangePassword ? 'Set your password' : 'Change password'}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-500">
                {mustChangePassword
                  ? 'Replace your temporary password to finish setting up your account.'
                  : 'Confirm your current password, then choose a new one.'}
              </p>
            </div>
            {!mustChangePassword && (
              <button
                type="button"
                onClick={closePasswordDialog}
                aria-label="Close change password dialog"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={19} aria-hidden="true" />
              </button>
            )}
          </div>

          {passwordNotice && (
            <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {passwordNotice}
            </p>
          )}

          <form onSubmit={changePassword} className="mt-6 space-y-4">
            {!mustChangePassword && (
              <label className="block text-sm font-medium text-slate-700" htmlFor="current-admin-password">
                Current password
                <input
                  id="current-admin-password"
                  type="password"
                  autoComplete="current-password"
                  autoFocus
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                />
              </label>
            )}
            <label className="block text-sm font-medium text-slate-700" htmlFor="new-admin-password">
              New password
              <input
                id="new-admin-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700" htmlFor="confirm-admin-password">
              Confirm new password
              <input
                id="confirm-admin-password"
                type="password"
                autoComplete="new-password"
                minLength={12}
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
              />
            </label>
            {passwordError && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
                {passwordError}
              </p>
            )}
            <button
              type="submit"
              disabled={changingPassword}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#087ff5] to-[#0867d8] px-4 py-3 font-semibold text-white shadow-md shadow-blue-700/15 transition hover:brightness-105 disabled:cursor-wait disabled:opacity-70"
            >
              {changingPassword && <LoaderCircle size={18} className="animate-spin" aria-hidden="true" />}
              {changingPassword ? 'Updating password...' : mustChangePassword ? 'Set password' : 'Update password'}
            </button>
          </form>
        </div>
      </dialog>

      <div className="mx-auto grid max-w-[1600px] lg:grid-cols-[248px_minmax(0,1fr)]">
        <aside
          className={`${mobileMenuOpen ? 'block' : 'hidden'} border-b border-slate-200 bg-white px-4 py-5 lg:block lg:min-h-[calc(100vh-72px)] lg:border-b-0 lg:border-r lg:px-5`}
        >
          <p className="px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
          <nav aria-label="Admin menu" className="mt-3 space-y-1">
            {(portalRole === 'admin' || portalRole === 'sales') && (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('leads');
                  setStatusFilter('all');
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeSection === 'leads' ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-600 hover:bg-slate-100'}`}
                aria-current={activeSection === 'leads' ? 'page' : undefined}
              >
                <span className="flex items-center gap-3"><LayoutDashboard size={18} aria-hidden="true" /> Leads</span>
                <span className="rounded-md bg-white/80 px-2 py-0.5 text-xs text-slate-500">{leads.length}</span>
              </button>
            )}
            {(portalRole === 'admin' || portalRole === 'blogger') && (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('blog');
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeSection === 'blog' ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-600 hover:bg-slate-100'}`}
                aria-current={activeSection === 'blog' ? 'page' : undefined}
              >
                <Newspaper size={18} aria-hidden="true" /> Blog & insights
              </button>
            )}
            {portalRole === 'admin' && (
              <button
                type="button"
                onClick={() => {
                  setActiveSection('users');
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${activeSection === 'users' ? 'bg-blue-50 font-semibold text-blue-700' : 'font-medium text-slate-600 hover:bg-slate-100'}`}
                aria-current={activeSection === 'users' ? 'page' : undefined}
              >
                <Users size={18} aria-hidden="true" /> Team users
              </button>
            )}
          </nav>
          {(portalRole === 'admin' || portalRole === 'sales') && activeSection === 'leads' && (
            <>
              <p className="mt-8 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Lead status</p>
              <nav aria-label="Filter leads by status" className="mt-3 space-y-1">
                {statusOptions.map((status) => {
                  const count = leads.filter((lead) => lead.status === status.value).length;
                  return (
                    <button
                      key={status.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(status.value);
                        setMobileMenuOpen(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                        statusFilter === status.value
                          ? 'bg-slate-100 font-semibold text-slate-900'
                          : 'font-medium text-slate-600 hover:bg-slate-100'
                      }`}
                      aria-pressed={statusFilter === status.value}
                    >
                      <span className="flex items-center gap-3">
                        <span className={`h-2 w-2 rounded-full ${status.value === 'new' ? 'bg-blue-500' : status.value === 'contacted' ? 'bg-amber-500' : status.value === 'qualified' ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                        {status.label}
                      </span>
                      <span className="text-xs text-slate-400">{count}</span>
                    </button>
                  );
                })}
              </nav>
            </>
          )}
          <div className="mt-10 rounded-2xl border border-blue-100 bg-gradient-to-br from-blue-50 to-white p-4">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-white text-blue-600 shadow-sm">
              <CircleHelp size={18} aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-semibold text-slate-800">Need the public site?</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">Open the customer-facing website in a new view.</p>
            <Link to="/" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800">
              View website <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </aside>

        <main className="min-w-0 px-4 py-6 sm:px-7 sm:py-8 lg:px-9">
          {(portalRole === 'admin' || portalRole === 'sales') && activeSection === 'leads' && (
            <div>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-blue-700">Overview</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Lead dashboard</h1>
              <p className="mt-2 text-sm text-slate-500">Review enquiries and keep follow-ups moving.</p>
            </div>
            <button
              type="button"
              onClick={() => session && loadLeads(session.access_token)}
              disabled={loadingLeads}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:opacity-60"
            >
              <RefreshCw size={16} className={loadingLeads ? 'animate-spin' : ''} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {error && (
            <div role="alert" className="mt-6 flex items-start justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              <p>{error}</p>
              <button type="button" className="shrink-0 font-semibold underline" onClick={() => setError('')}>Dismiss</button>
            </div>
          )}

          <section aria-label="Lead summary" className="mt-7 grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
            <MetricCard label="Total leads" value={metrics.total} icon={Inbox} accent="bg-blue-50 text-blue-700" />
            <MetricCard label="New enquiries" value={metrics.new} icon={MessageSquareText} accent="bg-sky-50 text-sky-700" />
            <MetricCard label="Contacted" value={metrics.contacted} icon={Phone} accent="bg-amber-50 text-amber-700" />
            <MetricCard label="Qualified" value={metrics.qualified} icon={Check} accent="bg-emerald-50 text-emerald-700" />
          </section>

          <section className="mt-7 grid items-start gap-5 2xl:grid-cols-[minmax(0,1.5fr)_minmax(330px,0.85fr)]">
            <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.025]">
              <div className="border-b border-slate-100 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">Enquiries</h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Showing {visibleLeads.length} of {leads.length} leads
                    </p>
                  </div>
                  {loadingLeads && (
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-400">
                      <LoaderCircle size={15} className="animate-spin" aria-hidden="true" /> Updating
                    </span>
                  )}
                </div>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                  <label className="relative min-w-0 flex-1">
                    <span className="sr-only">Search leads</span>
                    <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={17} aria-hidden="true" />
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search name, reference, contact..."
                    />
                  </label>
                  <label className="relative sm:w-44">
                    <span className="sr-only">Filter by status</span>
                    <select
                      className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-3.5 pr-9 text-sm font-medium text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
                      value={statusFilter}
                      onChange={(event) => setStatusFilter(event.target.value as 'all' | LeadStatus)}
                    >
                      <option value="all">All statuses</option>
                      {statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} aria-hidden="true" />
                  </label>
                </div>
              </div>

              {visibleLeads.length ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[690px] border-collapse text-left">
                    <thead>
                      <tr className="bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="px-5 py-3.5">Lead</th>
                        <th className="px-4 py-3.5">Enquiry type</th>
                        <th className="px-4 py-3.5">Received</th>
                        <th className="px-5 py-3.5">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {visibleLeads.map((lead) => (
                        <tr key={lead.id} className={selectedLead?.id === lead.id ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'}>
                          <td className="px-5 py-4">
                            <button
                              type="button"
                              className="text-left"
                              onClick={() => setSelectedLeadId(lead.id)}
                              aria-label={`View ${lead.name}, reference ${lead.reference}`}
                            >
                              <span className="block font-semibold text-slate-800">{lead.name}</span>
                              <span className="mt-1 block text-xs text-slate-400">{lead.reference}</span>
                            </button>
                          </td>
                          <td className="px-4 py-4">
                            <span className="block text-sm font-medium text-slate-700">{labelFor(lead.type || lead.mode)}</span>
                            <span className="mt-1 block text-xs text-slate-400">{labelFor(lead.mode)}</span>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-500">{formatDate(lead.created_at)}</td>
                          <td className="px-5 py-4"><StatusBadge status={lead.status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-14 text-center">
                  <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">
                    <Inbox size={22} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-semibold text-slate-800">{leads.length ? 'No matching leads' : 'No leads yet'}</h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                    {leads.length ? 'Try another search or status filter.' : 'New customer enquiries will appear here as soon as they are submitted.'}
                  </p>
                  {(search || statusFilter !== 'all') && (
                    <button className="mt-4 text-sm font-semibold text-blue-700 hover:text-blue-800" type="button" onClick={() => { setSearch(''); setStatusFilter('all'); }}>
                      Clear filters
                    </button>
                  )}
                </div>
              )}
            </div>

            <aside aria-label="Selected lead details" className="rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.025]">
              {selectedLead ? (
                <>
                  <div className="border-b border-slate-100 p-5 sm:p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold uppercase tracking-[0.14em] text-blue-700">Lead details</p>
                        <h2 className="mt-2 break-words text-xl font-semibold text-slate-900">{selectedLead.name}</h2>
                        <p className="mt-1 text-xs font-medium text-slate-400">{selectedLead.reference}</p>
                      </div>
                      <StatusBadge status={selectedLead.status} />
                    </div>
                    <div className="mt-5">
                      <label className="text-xs font-semibold uppercase tracking-wide text-slate-400" htmlFor="lead-status">Update status</label>
                      <select
                        id="lead-status"
                        value={selectedLead.status}
                        disabled={savingLeadId === selectedLead.id}
                        onChange={(event) => updateLead(selectedLead, event.target.value as LeadStatus, selectedLead.admin_notes)}
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10 disabled:opacity-60"
                      >
                        {statusOptions.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
                      </select>
                    </div>
                  </div>

                  <div className="space-y-5 p-5 sm:p-6">
                    <div className="grid gap-4">
                      {selectedLead.phone && (
                        <a className="flex min-w-0 items-center gap-3 text-sm text-slate-700 hover:text-blue-700" href={`tel:${selectedLead.phone.replace(/[^\d+]/g, '')}`}>
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Phone size={16} aria-hidden="true" /></span>
                          <span className="min-w-0"><span className="block text-xs text-slate-400">Phone</span><span className="break-all font-medium">{selectedLead.phone}</span></span>
                        </a>
                      )}
                      {selectedLead.email && (
                        <a className="flex min-w-0 items-center gap-3 text-sm text-slate-700 hover:text-blue-700" href={`mailto:${selectedLead.email}`}>
                          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"><Mail size={16} aria-hidden="true" /></span>
                          <span className="min-w-0"><span className="block text-xs text-slate-400">Email</span><span className="break-all font-medium">{selectedLead.email}</span></span>
                        </a>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-400">Preferred contact</p>
                        <p className="mt-1 text-sm font-semibold text-slate-700">{selectedLead.preferred || 'Not specified'}</p>
                      </div>
                      <div className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs text-slate-400">Received</p>
                        <p className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-slate-700">
                          <Clock3 size={14} className="text-slate-400" aria-hidden="true" />
                          {new Date(selectedLead.created_at).toLocaleDateString('en-GB')}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-3 border-t border-slate-100 pt-4">
                      {selectedLead.accident && (
                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">Accident</span><span className="font-medium text-slate-700">{selectedLead.accident}{selectedLead.fault ? ` · ${selectedLead.fault}` : ''}</span>
                        </div>
                      )}
                      {selectedLead.accident_date && (
                        <div className="flex justify-between gap-3 text-sm"><span className="text-slate-400">Accident date</span><span className="font-medium text-slate-700">{selectedLead.accident_date}</span></div>
                      )}
                      {selectedLead.vehicle && (
                        <div className="flex justify-between gap-3 text-sm"><span className="text-slate-400">Current vehicle</span><span className="text-right font-medium text-slate-700">{selectedLead.vehicle}</span></div>
                      )}
                      {selectedLead.needs && (
                        <div className="text-sm"><p className="text-slate-400">Vehicle requirements</p><p className="mt-1 leading-relaxed text-slate-700">{selectedLead.needs}</p></div>
                      )}
                      {selectedLead.message && (
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-400"><MessageSquareText size={14} aria-hidden="true" /> Message</p>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{selectedLead.message}</p>
                        </div>
                      )}
                    </div>

                    <div className="border-t border-slate-100 pt-4">
                      <label className="text-sm font-semibold text-slate-800" htmlFor="admin-notes">Private admin notes</label>
                      <textarea
                        id="admin-notes"
                        rows={3}
                        maxLength={2000}
                        value={selectedLead.admin_notes}
                        onChange={(event) => setLeads((current) => current.map((lead) => lead.id === selectedLead.id ? { ...lead, admin_notes: event.target.value } : lead))}
                        placeholder="Add follow-up notes for your team..."
                        className="mt-2 w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-relaxed text-slate-700 outline-none placeholder:text-slate-400 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/10"
                      />
                      <div className="mt-2 flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-400">{selectedLead.admin_notes.length}/2000</span>
                        <button
                          type="button"
                          disabled={savingLeadId === selectedLead.id}
                          onClick={() => updateLead(selectedLead, selectedLead.status, selectedLead.admin_notes)}
                          className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 disabled:opacity-60"
                        >
                          {savingLeadId === selectedLead.id ? <LoaderCircle size={14} className="animate-spin" /> : <Check size={14} />}
                          Save notes
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div className="grid min-h-72 place-items-center p-8 text-center">
                  <div>
                    <UserRound className="mx-auto text-slate-300" size={28} aria-hidden="true" />
                    <h2 className="mt-3 font-semibold text-slate-800">Select a lead</h2>
                    <p className="mt-1 text-sm text-slate-500">Choose an enquiry from the list to see its details.</p>
                  </div>
                </div>
              )}
            </aside>
          </section>
            </div>
          )}
          {(portalRole === 'admin' || portalRole === 'blogger') && activeSection === 'blog' && (
            <AdminBlogPanel accessToken={session.access_token} />
          )}
          {portalRole === 'admin' && activeSection === 'users' && (
            <AdminTeamPanel accessToken={session.access_token} />
          )}
          <footer className="py-7 text-center text-xs text-slate-400">Xpert Autorentals · Secure lead workspace</footer>
        </main>
      </div>
    </div>
  );
}
