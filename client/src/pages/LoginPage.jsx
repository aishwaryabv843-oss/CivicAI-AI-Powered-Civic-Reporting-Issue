import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import Spinner from '../components/ui/Spinner';

const ROLE_HOME = { citizen: '/citizen', authority: '/authority', admin: '/admin' };

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      toast(`Welcome back, ${user.name.split(' ')[0]}!`, 'success');
      navigate(location.state?.from || ROLE_HOME[user.role] || '/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-6 py-16">
      <h1 className="font-display text-3xl text-ink-950 mb-1">Welcome back</h1>
      <p className="text-ink-500 mb-8">Log in to report or track civic issues.</p>

      <Card className="p-6">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium text-ink-800">Email</label>
            <input
              type="email" required value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400"
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-ink-800">Password</label>
            <input
              type="password" required value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="mt-1 w-full rounded-md border border-paper-300 px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-marigold-400"
              placeholder="••••••••"
            />
          </div>
          {error && <p className="text-sm text-[#b23a2e]">{error}</p>}
          <Button type="submit" variant="accent" className="w-full" disabled={loading}>
            {loading ? <Spinner size={16} /> : 'Log in'}
          </Button>
        </form>
      </Card>

      <p className="text-sm text-ink-500 mt-6 text-center">
        No account? <Link to="/register" className="text-marigold-600 font-medium">Register</Link>
      </p>

      <Card className="mt-8 p-4 text-xs text-ink-500">
        <p className="font-medium text-ink-700 mb-1">Demo accounts (after running <code className="mono">npm run seed</code>):</p>
        <p className="mono">citizen1@civicai.demo / Demo@123</p>
        <p className="mono">roads.officer@civicai.demo / Demo@123</p>
        <p className="mono">admin@civicai.demo / Demo@123</p>
      </Card>
    </div>
  );
}
