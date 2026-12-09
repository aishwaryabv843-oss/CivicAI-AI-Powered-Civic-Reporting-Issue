import { useEffect, useState } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import Card from '../ui/Card';
import Spinner from '../ui/Spinner';
import * as analyticsApi from '../../api/analytics';

const COLORS = ['#e39c1f', '#2f5f8a', '#3f7856', '#b23a2e', '#8792a6', '#d9772c', '#c99a2e', '#3d4f70'];

export default function AnalyticsPanel() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    setError(null);
    Promise.all([
      analyticsApi.getOverview(),
      analyticsApi.getByCategory(),
      analyticsApi.getByDepartment(),
      analyticsApi.getByStatus(),
      analyticsApi.getPriorityDistribution(),
      analyticsApi.getOverTime(30),
    ]).then(([overview, byCategory, byDepartment, byStatus, priority, overTime]) => {
      setData({ overview, byCategory, byDepartment, byStatus, priority, overTime });
    }).catch((err) => {
      console.error('[AnalyticsPanel] Failed to load analytics:', err);
      setError(err.response?.data?.message || 'Failed to load analytics data. Please try again.');
    });
  }, []);

  if (error) return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <p className="text-sm text-red-600 mb-3">{error}</p>
      <button onClick={() => { setData(null); setError(null); }} className="text-xs text-marigold-600 underline">Retry</button>
    </div>
  );

  if (!data) return <div className="flex justify-center py-16"><Spinner size={28} className="text-ink-500" /></div>;

  const { overview, byCategory, byDepartment, byStatus, priority, overTime } = data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Stat label="Total" value={overview.total} />
        <Stat label="Pending" value={overview.pending} />
        <Stat label="In Progress" value={overview.inProgress} />
        <Stat label="Resolved" value={overview.resolved} />
        <Stat label="High Priority" value={overview.highPriority} />
        <Stat label="Critical" value={overview.critical} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="p-5">
          <p className="font-medium text-ink-900 mb-4">Complaints by Category</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byCategory} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e9e2" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="category" width={110} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#e39c1f" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <p className="font-medium text-ink-900 mb-4">Complaints by Department</p>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={byDepartment} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e9e2" />
              <XAxis type="number" allowDecimals={false} />
              <YAxis type="category" dataKey="department" width={140} tick={{ fontSize: 10 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#2f5f8a" radius={[0, 3, 3, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <p className="font-medium text-ink-900 mb-4">Status Distribution</p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={byStatus} dataKey="count" nameKey="status" outerRadius={90} label>
                {byStatus.map((entry, i) => <Cell key={entry.status} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5">
          <p className="font-medium text-ink-900 mb-4">Priority Distribution</p>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={priority} dataKey="count" nameKey="priority" outerRadius={90} label>
                {priority.map((entry, i) => <Cell key={entry.priority} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <p className="font-medium text-ink-900 mb-4">Complaints Over Time (last 30 days)</p>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={overTime}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e7e9e2" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#e39c1f" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

function Stat({ label, value }) {
  return (
    <Card className="p-4">
      <p className="font-display text-2xl text-ink-950">{value}</p>
      <p className="text-xs text-ink-500">{label}</p>
    </Card>
  );
}
