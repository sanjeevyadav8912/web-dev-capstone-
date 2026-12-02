import { Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Auth from './pages/Auth.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Dashboard from './pages/Dashboard.jsx';

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="center muted">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <header className="nav">
      <Link to="/" className="brand">Smart LMS</Link>
      {user && (
        <nav>
          <NavLink to="/" end>Courses</NavLink>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <span className="pill">{user.role}</span>
          <button className="btn small ghost" onClick={() => { logout(); nav('/login'); }}>
            Log out ({user.name.split(' ')[0]})
          </button>
        </nav>
      )}
    </header>
  );
}

export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<Auth mode="login" />} />
          <Route path="/register" element={<Auth mode="register" />} />
          <Route path="/" element={<Private><Courses /></Private>} />
          <Route path="/courses/:id" element={<Private><CourseDetail /></Private>} />
          <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </>
  );
}
