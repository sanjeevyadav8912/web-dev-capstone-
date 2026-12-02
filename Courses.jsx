import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import CourseForm from '../components/CourseForm.jsx';

export default function Courses() {
  const { user } = useAuth();
  const isAdmin = user.role === 'admin';
  const [data, setData] = useState({ courses: [], pages: 1, categories: [] });
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  async function load() {
    try {
      const params = new URLSearchParams({ page });
      if (q.trim()) params.set('q', q.trim());
      if (category) params.set('category', category);
      setData(await api('/courses?' + params));
      setError('');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  // debounce search/filter changes
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [q, category, page]);

  async function enroll(id) {
    try {
      await api(`/courses/${id}/enroll`, { method: 'POST' });
      load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <>
      <div className="row spread">
        <h1>Courses</h1>
        {isAdmin && <button className="btn" onClick={() => setCreating(!creating)}>{creating ? 'Close' : '+ New course'}</button>}
      </div>

      {creating && (
        <CourseForm
          submitLabel="Create course"
          onCancel={() => setCreating(false)}
          onSave={async (body) => { await api('/courses', { method: 'POST', body }); setCreating(false); load(); }}
        />
      )}

      <div className="filters">
        <input placeholder="Search courses…" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {data.categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? <p className="muted">Loading…</p> : data.courses.length === 0 ? <p className="muted">No courses found.</p> : (
        <div className="grid">
          {data.courses.map((c) => (
            <article className="card course" key={c._id}>
              <span className="tag">{c.category}</span>
              <h3><Link to={`/courses/${c._id}`}>{c.title}</Link></h3>
              <p className="muted clamp">{c.description}</p>
              <p className="small muted">By {c.instructor} · {c.resourceCount} resources</p>
              {!isAdmin && (c.enrolled
                ? <Link className="btn small ghost" to={`/courses/${c._id}`}>Continue</Link>
                : <button className="btn small" onClick={() => enroll(c._id)}>Enroll</button>)}
            </article>
          ))}
        </div>
      )}

      {data.pages > 1 && (
        <div className="row center">
          <button className="btn small ghost" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span className="muted">Page {page} of {data.pages}</span>
          <button className="btn small ghost" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
        </div>
      )}
    </>
  );
}
