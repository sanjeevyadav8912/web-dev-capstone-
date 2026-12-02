import { useState } from 'react';
import { api, fmtDate } from '../api.js';

function StudentAssignment({ a, sub, reload }) {
  const [text, setText] = useState(sub?.text || '');
  const [file, setFile] = useState(null);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const overdue = new Date(a.dueDate) < new Date();
  const graded = sub && sub.marks !== null;

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (!text.trim() && !file) return setError('Write an answer or attach a file');
    const form = new FormData();
    form.append('text', text);
    if (file) form.append('file', file);
    try {
      await api(`/assignments/${a._id}/submit`, { method: 'POST', form });
      setOpen(false);
      reload();
    } catch (err) { setError(err.message); }
  }

  return (
    <li className="card inner">
      <div className="row spread">
        <strong>{a.title}</strong>
        <span>
          {graded && <span className="pill ok">{sub.marks}/{a.maxMarks}</span>}
          {sub && !graded && <span className="pill">Submitted</span>}
          {!sub && overdue && <span className="pill bad">Overdue</span>}
          {sub?.isLate && <span className="pill bad">Late</span>}
        </span>
      </div>
      <p className="muted">{a.description}</p>
      <p className="small muted">Due {fmtDate(a.dueDate)} · {a.maxMarks} marks</p>
      {graded && sub.feedback && <p className="small">Feedback: {sub.feedback}</p>}
      {sub?.fileUrl && <p className="small">File: <a href={sub.fileUrl}>{sub.fileName}</a></p>}
      {!graded && (open ? (
        <form className="stack" onSubmit={submit}>
          <textarea rows={3} placeholder="Your answer…" value={text} onChange={(e) => setText(e.target.value)} maxLength={5000} />
          <input type="file" onChange={(e) => setFile(e.target.files[0] || null)} />
          {error && <p className="error">{error}</p>}
          <div className="row"><button className="btn small">Submit</button>
            <button type="button" className="btn small ghost" onClick={() => setOpen(false)}>Cancel</button></div>
        </form>
      ) : <button className="btn small" onClick={() => setOpen(true)}>{sub ? 'Edit submission' : 'Submit'}</button>)}
    </li>
  );
}

function AdminAssignment({ a, reload }) {
  const [subs, setSubs] = useState(null);
  const [error, setError] = useState('');

  async function toggle() {
    if (subs) return setSubs(null);
    try { setSubs((await api(`/assignments/${a._id}/submissions`)).submissions); }
    catch (e) { setError(e.message); }
  }
  async function remove() {
    if (!confirm('Delete this assignment and all its submissions?')) return;
    try { await api(`/assignments/${a._id}`, { method: 'DELETE' }); reload(); }
    catch (e) { setError(e.message); }
  }

  return (
    <li className="card inner">
      <div className="row spread">
        <strong>{a.title}</strong>
        <div className="row">
          <button className="btn small ghost" onClick={toggle}>{subs ? 'Hide' : 'Submissions'}</button>
          <button className="btn small danger" onClick={remove}>Delete</button>
        </div>
      </div>
      <p className="small muted">Due {fmtDate(a.dueDate)} · {a.maxMarks} marks</p>
      {error && <p className="error">{error}</p>}
      {subs && (subs.length === 0 ? <p className="muted">No submissions yet.</p> : (
        <ul className="list">{subs.map((s) => <GradeRow key={s._id} s={s} max={a.maxMarks} />)}</ul>
      ))}
    </li>
  );
}

function GradeRow({ s, max }) {
  const [marks, setMarks] = useState(s.marks ?? '');
  const [feedback, setFeedback] = useState(s.feedback || '');
  const [msg, setMsg] = useState('');

  async function save(e) {
    e.preventDefault();
    setMsg('');
    const n = Number(marks);
    if (marks === '' || Number.isNaN(n) || n < 0 || n > max) return setMsg(`Marks must be 0–${max}`);
    try {
      await api(`/submissions/${s._id}/grade`, { method: 'PUT', body: { marks: n, feedback } });
      setMsg('Saved');
    } catch (err) { setMsg(err.message); }
  }

  return (
    <li>
      <p><strong>{s.student?.name}</strong> <span className="small muted">{fmtDate(s.submittedAt)}</span>
        {s.isLate && <span className="pill bad">Late</span>}</p>
      {s.text && <p className="quote">{s.text}</p>}
      {s.fileUrl && <p className="small"><a href={s.fileUrl}>{s.fileName}</a></p>}
      <form className="row wrap" onSubmit={save}>
        <input type="number" className="narrow" placeholder={`/${max}`} value={marks} onChange={(e) => setMarks(e.target.value)} />
        <input placeholder="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} maxLength={1000} />
        <button className="btn small">Grade</button>
        {msg && <span className="small muted">{msg}</span>}
      </form>
    </li>
  );
}

function NewAssignment({ courseId, reload }) {
  const [f, setF] = useState({ title: '', description: '', dueDate: '', maxMarks: 100 });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (f.title.trim().length < 3) return setError('Title must be at least 3 characters');
    if (!f.description.trim()) return setError('Description is required');
    if (!f.dueDate) return setError('Pick a due date');
    if (!(Number(f.maxMarks) >= 1)) return setError('Max marks must be at least 1');
    try {
      await api(`/courses/${courseId}/assignments`, {
        method: 'POST',
        body: { ...f, dueDate: new Date(f.dueDate).toISOString(), maxMarks: Number(f.maxMarks) },
      });
      setF({ title: '', description: '', dueDate: '', maxMarks: 100 });
      reload();
    } catch (err) { setError(err.message); }
  }

  return (
    <form className="stack top" onSubmit={submit}>
      <h4>New assignment</h4>
      <input placeholder="Title" value={f.title} onChange={set('title')} />
      <textarea rows={2} placeholder="Description" value={f.description} onChange={set('description')} />
      <div className="row wrap">
        <input type="datetime-local" value={f.dueDate} onChange={set('dueDate')} />
        <input type="number" className="narrow" min="1" value={f.maxMarks} onChange={set('maxMarks')} />
      </div>
      {error && <p className="error">{error}</p>}
      <button className="btn small">Create assignment</button>
    </form>
  );
}

export default function Assignments({ courseId, assignments, mySubs, isAdmin, reload }) {
  const subFor = (id) => mySubs.find((s) => String(s.assignment) === String(id));
  return (
    <section className="card">
      <h3>Assignments</h3>
      {assignments.length === 0 && <p className="muted">No assignments yet.</p>}
      <ul className="list">
        {assignments.map((a) => isAdmin
          ? <AdminAssignment key={a._id} a={a} reload={reload} />
          : <StudentAssignment key={a._id} a={a} sub={subFor(a._id)} reload={reload} />)}
      </ul>
      {isAdmin && <NewAssignment courseId={courseId} reload={reload} />}
    </section>
  );
}
