import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import * as complaintsApi from '../../api/complaints';
import Card from '../../components/ui/Card';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import Pagination from '../../components/ui/Pagination';
import { PriorityBadge, StatusBadge } from '../../components/PriorityBadge';
import { timeAgo } from '../../utils/format';
import { COMPLAINT_STATUSES, STATUS_LABELS, ISSUE_CATEGORIES, PRIORITY_LEVELS } from '../../utils/constants';
import { ClipboardList, Download } from 'lucide-react';

export default function AdminComplaintsPage() {
  const [complaints, setComplaints] = useState(null);
  const [filters, setFilters] = useState({ status: '', category: '', priority: '', ward: '' });
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    params.page = page;
    params.limit = 20;
    complaintsApi.getComplaints(params)
      .then((data) => {
        setComplaints(data.complaints);
        if (data.pagination) setPagination(data.pagination);
      })
      .catch((err) => {
        console.error('[AdminComplaintsPage] Failed to load:', err);
        setError(err.response?.data?.message || 'Failed to load complaints.');
        setComplaints([]);
      });
  }, [filters, page]);

  const handleFilterChange = (key, value) => {
    setPage(1);
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <h1 className="font-display text-3xl text-ink-950">All Complaints</h1>
        <button
          onClick={() => window.open('/api/complaints/export/csv', '_blank')}
          className="inline-flex items-center gap-2 border border-paper-300 rounded-md px-4 py-2 text-sm font-medium text-ink-700 hover:bg-paper-100 transition-colors"
        >
          <Download size={15} /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        <Select value={filters.status} onChange={(v) => handleFilterChange('status', v)} placeholder="All statuses"
          options={COMPLAINT_STATUSES.map((s) => [s, STATUS_LABELS[s]])} />
        <Select value={filters.category} onChange={(v) => handleFilterChange('category', v)} placeholder="All categories"
          options={ISSUE_CATEGORIES.map((c) => [c, c])} />
        <Select value={filters.priority} onChange={(v) => handleFilterChange('priority', v)} placeholder="All priorities"
          options={PRIORITY_LEVELS.map((p) => [p, p])} />
      </div>

      {complaints === null ? (
        <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-sm text-red-600 mb-3">{error}</p>
        </div>
      ) : complaints.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No complaints match these filters" />
      ) : (
        <>
          <div className="space-y-3">
            {complaints.map((c) => (
              <Link key={c._id} to={`/complaints/${c._id}`}>
                <Card className="p-4 flex items-center gap-4 hover:border-ink-300 transition-colors">
                  <img src={c.image} alt="" className="w-14 h-14 rounded-md object-cover bg-paper-200 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-medium text-ink-900">{c.category}</p>
                      <PriorityBadge priority={c.priority} />
                    </div>
                    <p className="text-sm text-ink-500 mono">{c.complaintId} • {c.ward} • dept: {c.department?.name || 'Unassigned'}</p>
                    <p className="text-xs text-ink-400">by {c.reportedBy?.name} • {timeAgo(c.createdAt)}</p>
                  </div>
                  <StatusBadge status={c.status} />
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

function Select({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="border border-paper-300 rounded-md px-3 py-2 text-sm bg-white"
    >
      <option value="">{placeholder}</option>
      {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
    </select>
  );
}
