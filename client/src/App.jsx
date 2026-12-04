import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import { Loading } from './components/ui';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budget from './pages/Budget';
import Stats from './pages/Stats';
import Goals from './pages/Goals';
import Repeats from './pages/Repeats';
import Settings from './pages/Settings';
import Admin from './pages/Admin';

function Private({ children, admin }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot"><Loading /></div>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

function Guest({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="boot"><Loading /></div>;
  return user ? <Navigate to="/" replace /> : children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Guest><Auth mode="login" /></Guest>} />
      <Route path="/signup" element={<Guest><Auth mode="signup" /></Guest>} />
      <Route element={<Private><Layout /></Private>}>
        <Route index element={<Dashboard />} />
        <Route path="activity" element={<Transactions />} />
        <Route path="budget" element={<Budget />} />
        <Route path="stats" element={<Stats />} />
        <Route path="goals" element={<Goals />} />
        <Route path="repeats" element={<Repeats />} />
        <Route path="settings" element={<Settings />} />
        <Route path="admin" element={<Private admin><Admin /></Private>} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
