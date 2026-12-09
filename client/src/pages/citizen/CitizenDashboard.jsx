import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, ClipboardList, Clock, CheckCircle2 } from 'lucide-react';
import * as complaintsApi from '../../api/complaints';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { PriorityBadge, StatusBadge } from '../../components/PriorityBadge';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import { timeAgo } from '../../utils/format';
import { useAuth } from '../../context/AuthContext';

export default function CitizenDashboard() {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    complaintsApi.getComplaints()
      .then(({ complaints }) => setComplaints(complaints))
      .catch((err) => {
        console.error('[CitizenDashboard] Failed to load complaints:', err);
        setError(err.response?.data?.message || 'Failed to load your complaints. Please refresh.');
        setComplaints([]);
      });
  };

  useEffect(() => { load(); }, []);

  const stats = complaints && {
    total: complaints.length,
    active: complaints.filter((c) => !['RESOLVED', 'CLOSED'].includes(c.status)).length,
    resolved: complaints.filter((c) => ['RESOLVED', 'CLOSED'].includes(c.status)).length,
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-display text-3xl text-ink-950">Hi, {user.name.split(' ')[0]}</h1>
          <p className="text-ink-500 mt-1">Track your civic reports and their progress.</p>
        </div>
        <Link to="/report">
          <Button variant="accent"><Camera size={16} /> Report an Issue</Button>
        </Link>
      </div>

      {complaints === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button onClick={load} className="text-xs text-marigold-600 underline">Retry</button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-4 mb-8">
            <StatCard icon={ClipboardList} label="Total Reports" value={stats.total} />
            <StatCard icon={Clock} label="Active" value={stats.active} />
            <StatCard icon={CheckCircle2} label="Resolved" value={stats.resolved} />
          </div>

          <h2 className="font-medium text-ink-900 mb-3">Recent Complaints</h2>
          {complaints.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title="No complaints yet"
              subtitle="Report your first civic issue and we'll route it to the right department."
              action={<Link to="/report"><Button variant="accent">Report an Issue</Button></Link>}
            />
          ) : (
            <div className="space-y-3">
              {complaints.slice(0, 6).map((c) => (
                <Link key={c._id} to={`/complaints/${c._id}`}>
                  <Card className="p-4 flex items-center gap-4 hover:border-ink-300 transition-colors">
                    <img src={c.image} alt="" className="w-16 h-16 rounded-md object-cover bg-paper-200 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-medium text-ink-900">{c.category}</p>
                        <PriorityBadge priority={c.priority} />
                      </div>
                      <p className="text-sm text-ink-500 mono">{c.complaintId} • {c.ward}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <StatusBadge status={c.status} />
                      <p className="text-xs text-ink-500 mt-1">{timeAgo(c.createdAt)}</p>
                    </div>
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
