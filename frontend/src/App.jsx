import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import HomePage from './pages/HomePage';
import FundraiserDashboard from './pages/FundraiserDashboard';
import VillageDashboard from './pages/VillageDashboard';
import './index.css';

function ProtectedRoute({ children, requiredRole }) {
  const { user, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="fd-spinner" />
        <p style={{ marginTop: '1rem' }}>Verifying Session...</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/" replace />;
  if (requiredRole && profile?.role !== requiredRole) return <Navigate to="/" replace />;

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="/fundraiser"
        element={
          <ProtectedRoute requiredRole="fundraiser">
            <FundraiserDashboard />
          </ProtectedRoute>
        }
      />
      <Route
        path="/village"
        element={
          <ProtectedRoute requiredRole="village">
            <VillageDashboard />
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0a1f14',
              color: '#ffffff',
              border: '1px solid rgba(46, 204, 113, 0.2)',
              fontFamily: "'Public Sans', sans-serif",
            },
          }}
        />
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}
