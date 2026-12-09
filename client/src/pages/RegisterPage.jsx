import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '', role: 'citizen' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const update = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await register(form);
      toast('Account created. Welcome to CivicAI!', 'success');
      navigate(user.role === 'citizen' ? '/citizen' : `/${user.role}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="font-display text-3xl text-ink-950 mb-1">Create your account</h1>
      <p className="text-ink-500 mb-8">Join CivicAI to report and track civic issues.</p>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-ink-800">Full name</label>
            <input required value={form.name} onChange={update('name')}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400" />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-800">Email</label>
            <input type="email" required value={form.email} onChange={update('email')}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400" />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-800">Phone</label>
            <input value={form.phone} onChange={update('phone')}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400" />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-800">Password</label>
            <input type="password" required minLength={6} value={form.password} onChange={update('password')}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400" />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-800">I am registering as</label>
            <select value={form.role} onChange={update('role')}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-marigold-400">
              <option value="citizen">Citizen</option>
              <option value="authority">Authority (department official)</option>
            </select>
            <p className="text-xs text-ink-500 mt-1">
              Admin accounts are provisioned separately and cannot self-register.
            </p>
          </div>
          {error && <p className="text-sm text-[#b23a2e]">{error}</p>}
          <Button type="submit" variant="accent" className="w-full" disabled={loading}>
            {loading ? <Spinner size={16} /> : 'Create account'}
          </Button>
        </form>
      </Card>

      <p className="text-sm text-ink-500 mt-6 text-center">
        Already have an account? <Link to="/login" className="text-marigold-600 font-medium">Log in</Link>
      </p>
    </div>
  );
}
