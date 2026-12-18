import { useEffect, useState, type FormEvent } from 'react';
import { ClipboardCopy, LoaderCircle, UserPlus, Users } from 'lucide-react';
import { apiUrl } from '../utils/api';

type TeamRole = 'admin' | 'sales' | 'blogger';
type TeamUser = {
  id: string;
  email: string;
  role: TeamRole;
  created_at: string;
  last_sign_in_at: string | null;
  is_bootstrap_admin: boolean;
};

const roles: { value: TeamRole; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'sales', label: 'Sales' },
  { value: 'blogger', label: 'Blogger' },
];

export function AdminTeamPanel({ accessToken }: { accessToken: string }) {
  const [users, setUsers] = useState<TeamUser[]>([]);
  const [pendingRoles, setPendingRoles] = useState<Record<string, TeamRole>>({});
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<TeamRole>('sales');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [createdAccount, setCreatedAccount] = useState<{ email: string; password: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function loadUsers() {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(apiUrl('/api/admin/users/'), {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || `Could not load team users (HTTP ${response.status}).`);
      setUsers(result as TeamUser[]);
      setPendingRoles({});
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not load team users.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadUsers();
  }, [accessToken]);

  async function createUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    setCreatedAccount(null);
    setCopied(false);
    try {
      const response = await fetch(apiUrl('/api/admin/users/'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ email, role }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || result.email?.[0] || result.role?.[0] || 'Could not create this user.');
      if (typeof result.temporary_password !== 'string') {
        throw new Error('The account was created, but the temporary password was not returned. Contact the administrator before retrying.');
      }
      setEmail('');
      setCreatedAccount({ email: result.email, password: result.temporary_password });
      setNotice(`Account created for ${result.email}. Share this temporary password securely; it must be changed at first login.`);
      await loadUsers();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not create this user.');
    } finally {
      setSaving(false);
    }
  }

  async function copyTemporaryPassword() {
    if (!createdAccount) return;
    try {
      await navigator.clipboard.writeText(createdAccount.password);
      setCopied(true);
    } catch {
      setError('Clipboard access is unavailable. Select and copy the temporary password manually.');
    }
  }

  async function saveRole(user: TeamUser) {
    const nextRole = pendingRoles[user.id];
    if (!nextRole || nextRole === user.role) return;
    setSavingId(user.id);
    setError('');
    setNotice('');
    try {
      const response = await fetch(apiUrl(`/api/admin/users/${user.id}/`), {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({ role: nextRole }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || result.role?.[0] || 'Could not update this role.');
      setNotice(`${user.email} is now assigned the ${roles.find((item) => item.value === nextRole)?.label} role.`);
      await loadUsers();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not update this role.');
    } finally {
      setSavingId('');
    }
  }

  return (
    <section>
      <div>
        <p className="text-sm font-semibold text-blue-700">Access control</p>
        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">Team users</h1>
        <p className="mt-2 text-sm text-slate-500">Create staff accounts and give each person the access their role requires.</p>
      </div>

      {error && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}

      <form onSubmit={createUser} className="mt-7 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-end sm:p-6">
        <label className="block text-sm font-medium text-slate-700" htmlFor="team-email">
          Team member email
          <input
            id="team-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@company.com"
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />
        </label>
        <label className="block text-sm font-medium text-slate-700" htmlFor="team-role">
          Assign role
          <select
            id="team-role"
            value={role}
            onChange={(event) => setRole(event.target.value as TeamRole)}
            className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-900 outline-none focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          >
            {roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </select>
        </label>
        <button type="submit" disabled={saving} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-wait disabled:opacity-60">
          {saving ? <LoaderCircle size={17} className="animate-spin" aria-hidden="true" /> : <UserPlus size={17} aria-hidden="true" />}
          {saving ? 'Creating account...' : 'Create user'}
        </button>
      </form>

      {createdAccount && (
        <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950" role="status">
          <p className="font-semibold">Temporary password for {createdAccount.email}</p>
          <p className="mt-1 text-amber-900">This password is shown only once. Share it with the user through a secure channel.</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <code className="select-all rounded-lg border border-amber-200 bg-white px-3 py-2 font-mono">{createdAccount.password}</code>
            <button type="button" onClick={() => void copyTemporaryPassword()} className="inline-flex items-center gap-2 rounded-lg border border-amber-300 bg-white px-3 py-2 font-semibold hover:bg-amber-100">
              <ClipboardCopy size={16} aria-hidden="true" />
              {copied ? 'Copied' : 'Copy password'}
            </button>
          </div>
        </div>
      )}

      <div className="mt-7 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:p-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-700"><Users size={19} aria-hidden="true" /></span>
          <div>
            <h2 className="font-semibold text-slate-900">Authorised team</h2>
            <p className="text-sm text-slate-500">{users.length} account{users.length === 1 ? '' : 's'} with a staff role</p>
          </div>
        </div>
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500"><LoaderCircle size={18} className="animate-spin" /> Loading users...</div>
        ) : users.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-400">
                <tr><th className="px-5 py-3">Email</th><th className="px-4 py-3">Role</th><th className="px-4 py-3">Last sign in</th><th className="px-5 py-3">Action</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.id}>
                    <td className="px-5 py-4 font-medium text-slate-800">
                      {user.email}
                      {user.is_bootstrap_admin && <span className="ml-2 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700">Primary admin</span>}
                    </td>
                    <td className="px-4 py-4">
                      <select
                        aria-label={`Role for ${user.email}`}
                        value={pendingRoles[user.id] ?? user.role}
                        disabled={user.is_bootstrap_admin || savingId === user.id}
                        onChange={(event) => setPendingRoles((current) => ({ ...current, [user.id]: event.target.value as TeamRole }))}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 disabled:bg-slate-100 disabled:text-slate-500"
                      >
                        {roles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-4 text-slate-500">{user.last_sign_in_at ? new Date(user.last_sign_in_at).toLocaleDateString('en-GB') : 'Not signed in'}</td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        disabled={user.is_bootstrap_admin || savingId === user.id || !pendingRoles[user.id] || pendingRoles[user.id] === user.role}
                        onClick={() => void saveRole(user)}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        {savingId === user.id ? 'Saving...' : 'Save role'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="p-8 text-center text-sm text-slate-500">No team users found.</p>
        )}
      </div>
      <p className="mt-4 text-xs leading-relaxed text-slate-500">
        New accounts are saved in the backend database and use Supabase for sign-in. Users must replace their one-time temporary password on first login. The primary admin configured on the backend cannot be reassigned here.
      </p>
    </section>
  );
}
