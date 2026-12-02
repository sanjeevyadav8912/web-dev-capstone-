import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Auth({ mode }) {
  const isRegister = mode === 'register';
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (isRegister && form.name.trim().length < 2) return setError('Name must be at least 2 characters');
    if (!EMAIL_RE.test(form.email)) return setError('Enter a valid email address');
    if (form.password.length < 8) return setError('Password must be at least 8 characters');

    setBusy(true);
    try {
      if (isRegister) await register(form.name.trim(), form.email, form.password);
      else await login(form.email, form.password);
      nav('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card auth" onSubmit={submit} noValidate>
      <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
      {isRegister && (
        <label>Full name<input value={form.name} onChange={set('name')} autoComplete="name" /></label>
      )}
      <label>Email<input type="email" value={form.email} onChange={set('email')} autoComplete="email" /></label>
      <label>Password<input type="password" value={form.password} onChange={set('password')}
        autoComplete={isRegister ? 'new-password' : 'current-password'} /></label>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy}>{busy ? 'Please wait…' : isRegister ? 'Sign up' : 'Log in'}</button>
      <p className="muted">
        {isRegister ? <>Already registered? <Link to="/login">Log in</Link></> : <>New here? <Link to="/register">Create an account</Link></>}
      </p>
    </form>
  );
}
