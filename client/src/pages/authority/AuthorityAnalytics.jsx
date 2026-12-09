import AnalyticsPanel from '../../components/dashboard/AnalyticsPanel';

export default function AuthorityAnalytics() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <h1 className="font-display text-3xl text-ink-950 mb-8">Analytics</h1>
      <AnalyticsPanel />
    </div>
  );
}
