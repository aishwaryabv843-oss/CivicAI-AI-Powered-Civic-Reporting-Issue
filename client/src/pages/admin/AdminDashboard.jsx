import { Link } from 'react-router-dom';
import AnalyticsPanel from '../../components/dashboard/AnalyticsPanel';
import Card from '../../components/ui/Card';
import { ClipboardList, Users, Building2, Flame } from 'lucide-react';

export default function AdminDashboard() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl text-ink-950 mb-1">Admin Dashboard</h1>
      <p className="text-ink-500 mb-8">System-wide overview, computed live from MongoDB.</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        <QuickLink to="/admin/complaints" icon={ClipboardList} label="All Complaints" />
        <QuickLink to="/admin/departments" icon={Building2} label="Departments" />
        <QuickLink to="/admin/users" icon={Users} label="Users" />
        <QuickLink to="/admin/heatmap" icon={Flame} label="Heatmap" />
      </div>

      <AnalyticsPanel />
    </div>
  );
}

function QuickLink({ to, icon: Icon, label }) {
  return (
    <Link to={to}>
      <Card className="p-4 flex items-center gap-3 hover:border-ink-300 transition-colors">
        <Icon size={18} className="text-marigold-600" />
        <span className="text-sm font-medium text-ink-900">{label}</span>
      </Card>
    </Link>
  );
}
