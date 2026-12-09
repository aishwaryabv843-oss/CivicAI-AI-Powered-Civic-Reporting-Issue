import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as notificationsApi from '../api/notifications';
import { timeAgo } from '../utils/format';
import Spinner from './ui/Spinner';
import EmptyState from './ui/EmptyState';
import { BellOff } from 'lucide-react';

export default function NotificationPanel({ onClose, onAllRead }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    notificationsApi
      .getNotifications()
      .then(({ notifications }) => setItems(notifications))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkAll = async () => {
    await notificationsApi.markAllRead();
    setItems((its) => its.map((i) => ({ ...i, read: true })));
    onAllRead?.();
  };

  const handleClick = async (n) => {
    if (!n.read) await notificationsApi.markRead(n._id);
    onClose();
    if (n.complaintId) navigate(`/complaints/${n.complaintId}`);
  };

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute right-4 sm:right-24 top-16 z-50 w-80 max-h-[70vh] overflow-y-auto bg-paper-50 border border-paper-300 rounded-lg shadow-xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-paper-300">
          <p className="font-medium text-sm text-ink-900">Notifications</p>
          <button onClick={handleMarkAll} className="text-xs text-marigold-600 hover:underline">
            Mark all read
          </button>
        </div>
        {loading ? (
          <div className="p-6 flex justify-center"><Spinner className="text-ink-500" /></div>
        ) : items.length === 0 ? (
          <EmptyState icon={BellOff} title="No notifications yet" />
        ) : (
          <ul>
            {items.map((n) => (
              <li key={n._id}>
                <button
                  onClick={() => handleClick(n)}
                  className={`w-full text-left px-4 py-3 border-b border-paper-200 hover:bg-paper-100 ${!n.read ? 'bg-marigold-400/10' : ''}`}
                >
                  <p className="text-sm text-ink-900">{n.message}</p>
                  <p className="text-xs text-ink-500 mt-1">{timeAgo(n.createdAt)}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
