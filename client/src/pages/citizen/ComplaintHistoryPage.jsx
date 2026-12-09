import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as complaintsApi from '../../api/complaints';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { PriorityBadge, StatusBadge } from '../../components/PriorityBadge';
import { timeAgo } from '../../utils/format';
import { COMPLAINT_STATUSES, STATUS_LABELS } from '../../utils/constants';
import { ClipboardList } from 'lucide-react';

export default function ComplaintHistoryPage() {
  const [complaints, setComplaints] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState(null);

  const load = () => {
    setError(null);
    const params = { page, limit: 20 };
    if (statusFilter) params.status = statusFilter;
    complaintsApi.getComplaints(params)
      .then((data) => {
        setComplaints(data.complaints);
        if (data.pagination) setPagination(data.pagination);
      })
      .catch((err) => {
        console.error('[ComplaintHistoryPage] Failed to load:', err);
        setError(err.response?.data?.message || 'Failed to load complaints. Please try again.');
        setComplaints([]);
      });
  };

  useEffect(() => { load(); }, [statusFilter, page]);

  const handleStatusChange = (value) => {
    setPage(1);
    setStatusFilter(value);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-3xl text-ink-950">My Complaints</h1>
        <select
          value={statusFilter}
          onChange={(e) => handleStatusChange(e.target.value)}
          className="border border-paper-300 rounded-md px-3 py-2 text-sm bg-white"
        >
          <option value="">All statuses</option>
          {COMPLAINT_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      {complaints === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-600 mb-3">{error}</p>
          <button onClick={load} className="text-xs text-marigold-600 underline">Retry</button>
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No complaints found" subtitle="Try a different filter, or report a new issue." />
      ) : (
        <>
          <div className="space-y-3">
            {complaints.map((c) => (
              <Link key={c._id} to={`/complaints/${c._id}`}>
                <Card className="p-4 flex items-center gap-4 hover:border-ink-300 transition-colors">
                  <img src={c.image} alt="" className="w-16 h-16 rounded-md object-cover bg-paper-200 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-ink-900">{c.category}</p>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <p className="text-sm text-ink-500 mono">{c.complaintId} • {c.ward}</p>
                    <p className="text-sm text-ink-500 truncate">{c.description}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <StatusBadge status={c.status} />
                    <p className="text-xs text-ink-500 mt-1">{timeAgo(c.createdAt)}</p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
          <Pagination page={page} pages={pagination?.pages || 1} onPageChange={setPage} />
        </>
      )}
    </div>
  );
}
