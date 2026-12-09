import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Inbox, Clock, AlertTriangle, CheckCircle2 } from 'lucide-react';
import * as complaintsApi from '../../api/complaints';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { PriorityBadge, StatusBadge } from '../../components/PriorityBadge';
import { timeAgo } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useToast } from '../../components/ui/Toast';

const FILTERS = [
  { key: 'all', label: 'All Assigned' },
  { key: 'pending', label: 'Pending' },
  { key: 'high', label: 'High Priority' },
  { key: 'resolved', label: 'Resolved' },
];

export default function AuthorityDashboard() {
  const { user } = useAuth();
  const { socket } = useSocket();
  const toast = useToast();
  const [complaints, setComplaints] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    complaintsApi.getComplaints()
      .then(({ complaints }) => setComplaints(complaints))
      .catch((err) => {
        console.error('[AuthorityDashboard] Failed to load complaints:', err);
        setError(err.response?.data?.message || 'Failed to load complaints. Please refresh.');
        setComplaints([]);
      });
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (!socket) return;
    const handler = (payload) => {
      toast('A new complaint has been assigned to you.', 'info');
      load();
    };
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  const filtered = complaints?.filter((c) => {
    if (filter === 'pending') return ['ASSIGNED'].includes(c.status);
    if (filter === 'high') return ['HIGH', 'URGENT'].includes(c.priority);
    if (filter === 'resolved') return ['RESOLVED', 'CLOSED'].includes(c.status);
    return true;
  });

  const stats = complaints && {
    assigned: complaints.length,
    pending: complaints.filter((c) => c.status === 'ASSIGNED').length,
    high: complaints.filter((c) => ['HIGH', 'URGENT'].includes(c.priority)).length,
    resolved: complaints.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl text-ink-950 mb-1">Authority Dashboard</h1>
      <p className="text-ink-500 mb-8">{user.name} • {user.ward || 'All wards'}</p>

      {complaints === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button onClick={load} className="text-xs text-marigold-600 underline">Retry</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
            <StatCard icon={Inbox} label="Assigned" value={stats.assigned} />
            <StatCard icon={Clock} label="Pending" value={stats.pending} />
            <StatCard icon={AlertTriangle} label="High Priority" value={stats.high} />
            <StatCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
          </div>

          <div className="flex gap-2 mb-4 overflow-x-auto">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-3 py-1.5 rounded-md text-sm font-medium whitespace-nowrap ${filter === f.key ? 'bg-ink-900 text-paper-50' : 'bg-paper-200 text-ink-700 hover:bg-paper-300'}`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState icon={Inbox} title="No complaints in this view" />
          ) : (
            <div className="space-y-3">
              {filtered.map((c) => (
                <Link key={c._id} to={`/complaints/${c._id}`}>
                  <Card className="p-4 flex items-center gap-4 hover:border-ink-300 transition-colors">
                    <img src={c.image} alt="" className="w-16 h-16 rounded-md object-cover bg-paper-200 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-ink-900">{c.category}</p>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="text-sm text-ink-500 mono">{c.complaintId} • {c.ward}</p>
                      <p className="text-xs text-ink-400">Reported by {c.reportedBy?.name} • {timeAgo(c.createdAt)}</p>
                    </div>
                    <StatusBadge status={c.status} />
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value }) {
  return (
    <Card className="p-4">
      <Icon size={18} className="text-marigold-600 mb-2" />
      <p className="font-display text-2xl text-ink-950">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </Card>
  );
}
