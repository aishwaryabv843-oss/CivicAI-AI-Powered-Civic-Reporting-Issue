import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, MapPinned, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import * as notificationsApi from '../api/notifications';
import NotificationPanel from './NotificationPanel';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);
  const [panelOpen, setPanelOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!user) return;
    notificationsApi.getNotifications().then(({ unreadCount }) => setUnread(unreadCount)).catch(() => {});
  }, [user?._id]);

  useEffect(() => {
    if (!socket) return;
    const handler = () => setUnread((u) => u + 1);
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  const links = {
    citizen: [
      { to: '/citizen', label: 'Dashboard' },
      { to: '/report', label: 'Report Issue' },
      { to: '/citizen/history', label: 'My Complaints' },
    ],
    authority: [
      { to: '/authority', label: 'Dashboard' },
      { to: '/authority/analytics', label: 'Analytics' },
    ],
    admin: [
      { to: '/admin', label: 'Dashboard' },
      { to: '/admin/complaints', label: 'Complaints' },
      { to: '/admin/departments', label: 'Departments' },
      { to: '/admin/users', label: 'Users' },
      { to: '/admin/heatmap', label: 'Heatmap' },
    ],
  };

  const navLinks = user ? links[user.role] || [] : [];

  return (
    <header className="sticky top-0 z-40 bg-paper-50/90 backdrop-blur border-b border-paper-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-display text-xl font-semibold text-ink-900">
          <MapPinned size={22} className="text-marigold-500" />
          CivicAI
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/citizen' || l.to === '/authority' || l.to === '/admin'}
              className={({ isActive }) =>
                `px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                  isActive ? 'bg-ink-900 text-paper-50' : 'text-ink-700 hover:bg-paper-200'
                }`
              }
            >
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {user ? (
            <>
              <button
                className="relative p-2 rounded-md hover:bg-paper-200"
                onClick={() => setPanelOpen((o) => !o)}
                aria-label="Notifications"
              >
                <Bell size={19} className="text-ink-700" />
                {unread > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 bg-[#b23a2e] text-white text-[10px] leading-none rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </button>
              {panelOpen && (
                <NotificationPanel
                  onClose={() => setPanelOpen(false)}
                  onAllRead={() => setUnread(0)}
                />
              )}
              <Link to={`/${user.role}/profile`} className="hidden sm:block text-sm font-medium text-ink-800">
                {user.name.split(' ')[0]}
              </Link>
              <button
                onClick={() => { logout(); navigate('/'); }}
                className="p-2 rounded-md hover:bg-paper-200 text-ink-700"
                aria-label="Log out"
              >
                <LogOut size={18} />
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-ink-800 px-3 py-2">Log in</Link>
              <Link to="/register" className="text-sm font-medium bg-ink-900 text-paper-50 px-4 py-2 rounded-md hover:bg-ink-800">
                Report an Issue
              </Link>
            </>
          )}
          <button className="md:hidden p-2" onClick={() => setMobileOpen((o) => !o)}>
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {mobileOpen && navLinks.length > 0 && (
        <div className="md:hidden border-t border-paper-300 px-4 py-2 flex flex-col gap-1">
          {navLinks.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              onClick={() => setMobileOpen(false)}
              className="px-3 py-2 rounded-md text-sm font-medium text-ink-700 hover:bg-paper-200"
            >
              {l.label}
            </NavLink>
          ))}
        </div>
      )}
    </header>
  );
}
