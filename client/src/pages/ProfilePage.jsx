import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Spinner from '../components/ui/Spinner';
import Badge from '../components/ui/Badge';
import { updateProfile } from '../api/auth';
import { formatDate } from '../utils/format';

export default function ProfilePage() {
  const { user, login } = useAuth();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({ name: user.name || '', phone: user.phone || '' });
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [pwOpen, setPwOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  // AuthContext exposes setUser indirectly via the login/register flow; we update localStorage directly
  const persistUser = (updated) => {
    const stored = JSON.parse(localStorage.getItem('civicai_user') || '{}');
    const merged = { ...stored, ...updated };
    localStorage.setItem('civicai_user', JSON.stringify(merged));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!form.name.trim()) { setError('Name is required.'); return; }
    if (pwOpen) {
      if (!pwForm.currentPassword) { setError('Current password is required.'); return; }
      if (pwForm.newPassword.length < 6) { setError('New password must be at least 6 characters.'); return; }
      if (pwForm.newPassword !== pwForm.confirmPassword) { setError('Passwords do not match.'); return; }
    }
    setSaving(true);
    try {
      const payload = { name: form.name.trim(), phone: form.phone.trim() };
      if (pwOpen && pwForm.currentPassword && pwForm.newPassword) {
        payload.currentPassword = pwForm.currentPassword;
        payload.newPassword = pwForm.newPassword;
      }
      const { user: updated } = await updateProfile(payload);
      persistUser(updated);
      setSuccess('Profile updated successfully.');
      setEditing(false);
      setPwOpen(false);
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setError(err.response?.data?.message || 'Could not update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    setPwOpen(false);
    setError('');
    setSuccess('');
    setForm({ name: user.name || '', phone: user.phone || '' });
    setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
  };

  const inputCls = 'mt-1 w-full border border-paper-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400';

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl text-ink-950 mb-6">Profile</h1>

      {success && (
        <div className="mb-4 px-4 py-3 rounded-md bg-green-50 border border-green-200 text-green-800 text-sm">
          {success}
        </div>
      )}
      {error && (
        <div className="mb-4 px-4 py-3 rounded-md bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <Card className="p-6">
        {/* Avatar + header */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-16 h-16 rounded-full bg-ink-900 text-marigold-400 flex items-center justify-center font-display text-2xl shrink-0">
            {user.name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <p className="font-semibold text-ink-900 text-lg">{user.name}</p>
            <Badge tone="info">{user.role}</Badge>
          </div>
        </div>

        {!editing ? (
          <>
            <div className="space-y-3 mb-6">
              <Row label="Name" value={user.name} />
              <Row label="Email" value={user.email} />
              <Row label="Phone" value={user.phone || '—'} />
              <Row label="Role" value={<Badge tone="info">{user.role}</Badge>} />
              {user.ward && <Row label="Ward" value={user.ward} />}
              {user.createdAt && <Row label="Member since" value={formatDate(user.createdAt)} />}
            </div>
            <Button variant="accent" onClick={() => { setEditing(true); setSuccess(''); setError(''); }}>
              Edit Profile
            </Button>
          </>
        ) : (
          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="text-sm font-medium text-ink-800">Name <span className="text-red-500">*</span></label>
              <input
                required
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                className={inputCls}
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-ink-800">Phone</label>
              <input
                value={form.phone}
                onChange={e => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
                placeholder="+91 99999 99999"
              />
            </div>

            {/* Change Password accordion */}
            <div className="border border-paper-300 rounded-md overflow-hidden">
              <button
                type="button"
                onClick={() => setPwOpen(o => !o)}
                className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium text-ink-800 hover:bg-paper-100 transition-colors"
              >
                Change Password
                <span className="text-ink-400">{pwOpen ? '▲' : '▼'}</span>
              </button>
              {pwOpen && (
                <div className="px-4 pb-4 space-y-3 border-t border-paper-200 pt-3">
                  <div>
                    <label className="text-sm font-medium text-ink-800">Current Password</label>
                    <input
                      type="password"
                      value={pwForm.currentPassword}
                      onChange={e => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                      className={inputCls}
                      autoComplete="current-password"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-ink-800">New Password</label>
                    <input
                      type="password"
                      value={pwForm.newPassword}
                      onChange={e => setPwForm({ ...pwForm, newPassword: e.target.value })}
                      className={inputCls}
                      autoComplete="new-password"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-ink-800">Confirm New Password</label>
                    <input
                      type="password"
                      value={pwForm.confirmPassword}
                      onChange={e => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                      className={inputCls}
                      autoComplete="new-password"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button type="submit" variant="accent" disabled={saving}>
                {saving ? <Spinner size={15} /> : 'Save Changes'}
              </Button>
              <Button type="button" variant="outline" onClick={handleCancel} disabled={saving}>
                Cancel
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between border-b border-paper-200 pb-3 last:border-0 last:pb-0">
      <span className="text-sm text-ink-500">{label}</span>
      <span className="text-sm font-medium text-ink-900">{value}</span>
    </div>
  );
}
