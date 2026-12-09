import { Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

export default function AppLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-paper-100">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-paper-300 py-6 text-center text-xs text-ink-500">
        CivicAI — a hackathon civic-tech demo. Ward/constituency data shown may be demo data; see README.
      </footer>
    </div>
  );
}
