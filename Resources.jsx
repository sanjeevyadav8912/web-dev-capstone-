import { useState } from 'react';
import { api } from '../api.js';

// Resource list + (student) completion checkboxes + (admin) add/remove forms
export default function Resources({ courseId, resources, completed, isAdmin, onChange }) {
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');

  const done = new Set(completed.map(String));
  const doneCount = resources.filter((r) => done.has(String(r._id))).length;
  const pct = resources.length ? Math.round((doneCount / resources.length) * 100) : 0;

  async function toggle(rid) {
    try {
      const d = await api(`/courses/${courseId}/resources/${rid}/complete`, { method: 'PUT' });
      onChange({ completed: d.completed });
    } catch (e) { setError(e.message); }
  }

  async function remove(rid) {
    if (!confirm('Delete this resource?')) return;
    try {
      const d = await api(`/courses/${courseId}/resources/${rid}`, { method: 'DELETE' });
      onChange({ resources: d.resources });
    } catch (e) { setError(e.message); }
  }

  async function add(e) {
    e.preventDefault();
    setError('');
    if (title.trim().length < 2) return setError('Give the resource a title');
    if (!file && !/^https?:\/\/\S+$/i.test(link)) return setError('Choose a file or enter a valid http(s) link');
    const form = new FormData();
    form.append('title', title);
    if (file) form.append('file', file); else form.append('link', link);
    try {
      const d = await api(`/courses/${courseId}/resources`, { method: 'POST', form });
      setTitle(''); setLink(''); setFile(null); e.target.reset();
      onChange({ resources: d.resources });
    } catch (err) { setError(err.message); }
  }

  return (
    <section className="card">
      <h3>Learning resources</h3>
      {!isAdmin && resources.length > 0 && (
        <>
          <div className="bar"><div style={{ width: pct + '%' }} /></div>
          <p className="small muted">{doneCount}/{resources.length} completed · {pct}%</p>
        </>
      )}
      {resources.length === 0 && <p className="muted">No resources yet.</p>}
      <ul className="list">
        {resources.map((r) => (
          <li key={r._id} className="row spread">
            <label className="row">
              {!isAdmin && <input type="checkbox" checked={done.has(String(r._id))} onChange={() => toggle(r._id)} />}
              <a href={r.url} target="_blank" rel="noreferrer">{r.title}</a>
              <span className="tag">{r.kind === 'file' ? (r.originalName || 'file') : 'link'}</span>
            </label>
            {isAdmin && <button className="btn small danger" onClick={() => remove(r._id)}>Delete</button>}
          </li>
        ))}
      </ul>

      {isAdmin && (
        <form className="stack top" onSubmit={add}>
          <h4>Add resource</h4>
          <input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
          <input placeholder="…or paste a link (https://…)" value={link} onChange={(e) => setLink(e.target.value)} disabled={!!file} />
          <button className="btn small">Add</button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </section>
  );
}
