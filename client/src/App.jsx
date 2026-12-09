import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './components/ui/Toast';
import ProtectedRoute from './components/ProtectedRoute';
import AppLayout from './layouts/AppLayout';
import Spinner from './components/ui/Spinner';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ProfilePage from './pages/ProfilePage';

// Pages that pull in heavy libraries (Leaflet, Recharts, image analysis
// flow) are code-split so the initial landing/login bundle stays small.
const ReportIssuePage = lazy(() => import('./pages/ReportIssuePage'));
const ComplaintDetailPage = lazy(() => import('./pages/ComplaintDetailPage'));

const CitizenDashboard = lazy(() => import('./pages/citizen/CitizenDashboard'));
const ComplaintHistoryPage = lazy(() => import('./pages/citizen/ComplaintHistoryPage'));

const AuthorityDashboard = lazy(() => import('./pages/authority/AuthorityDashboard'));
const AuthorityAnalytics = lazy(() => import('./pages/authority/AuthorityAnalytics'));

const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));
const AdminComplaintsPage = lazy(() => import('./pages/admin/AdminComplaintsPage'));
const AdminDepartmentsPage = lazy(() => import('./pages/admin/AdminDepartmentsPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminHeatmapPage = lazy(() => import('./pages/admin/AdminHeatmapPage'));

function PageFallback() {
  return <div className="flex justify-center py-24"><Spinner size={28} className="text-ink-500" /></div>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SocketProvider>
          <ToastProvider>
            <Suspense fallback={<PageFallback />}>
            <Routes>
              <Route element={<AppLayout />}>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route
                  path="/report"
                  element={<ProtectedRoute roles={['citizen']}><ReportIssuePage /></ProtectedRoute>}
                />
                <Route
                  path="/complaints/:id"
                  element={<ProtectedRoute><ComplaintDetailPage /></ProtectedRoute>}
                />

                <Route path="/citizen" element={<ProtectedRoute roles={['citizen']}><CitizenDashboard /></ProtectedRoute>} />
                <Route path="/citizen/history" element={<ProtectedRoute roles={['citizen']}><ComplaintHistoryPage /></ProtectedRoute>} />
                <Route path="/citizen/profile" element={<ProtectedRoute roles={['citizen']}><ProfilePage /></ProtectedRoute>} />

                <Route path="/authority" element={<ProtectedRoute roles={['authority']}><AuthorityDashboard /></ProtectedRoute>} />
                <Route path="/authority/analytics" element={<ProtectedRoute roles={['authority']}><AuthorityAnalytics /></ProtectedRoute>} />
                <Route path="/authority/profile" element={<ProtectedRoute roles={['authority']}><ProfilePage /></ProtectedRoute>} />

                <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AdminDashboard /></ProtectedRoute>} />
                <Route path="/admin/complaints" element={<ProtectedRoute roles={['admin']}><AdminComplaintsPage /></ProtectedRoute>} />
                <Route path="/admin/departments" element={<ProtectedRoute roles={['admin']}><AdminDepartmentsPage /></ProtectedRoute>} />
                <Route path="/admin/users" element={<ProtectedRoute roles={['admin']}><AdminUsersPage /></ProtectedRoute>} />
                <Route path="/admin/heatmap" element={<ProtectedRoute roles={['admin']}><AdminHeatmapPage /></ProtectedRoute>} />
                <Route path="/admin/profile" element={<ProtectedRoute roles={['admin']}><ProfilePage /></ProtectedRoute>} />

                <Route path="*" element={<LandingPage />} />
              </Route>
            </Routes>
            </Suspense>
          </ToastProvider>
        </SocketProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
