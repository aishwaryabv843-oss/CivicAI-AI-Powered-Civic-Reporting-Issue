import Badge from './ui/Badge';

const TONE_MAP = { LOW: 'low', MEDIUM: 'medium', HIGH: 'high', URGENT: 'urgent', CRITICAL: 'critical' };

export function PriorityBadge({ priority }) {
  return <Badge tone={TONE_MAP[priority] || 'neutral'}>{priority}</Badge>;
}

export function SeverityBadge({ severity }) {
  return <Badge tone={TONE_MAP[severity] || 'neutral'}>{severity}</Badge>;
}

const STATUS_TONE = {
  REPORTED: 'neutral',
  AI_VERIFIED: 'info',
  ASSIGNED: 'info',
  ACCEPTED: 'medium',
  IN_PROGRESS: 'medium',
  RESOLVED: 'success',
  CLOSED: 'success',
};

export function StatusBadge({ status }) {
  const label = status?.replace('_', ' ');
  return <Badge tone={STATUS_TONE[status] || 'neutral'}>{label}</Badge>;
}
