import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import CourseForm from '../components/CourseForm.jsx';
import Resources from '../components/Resources.jsx';
import Assignments from '../components/Assignments.jsx';

export default function CourseDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const isAdmin = user.role === 'admin';
  const [d, setD] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [mySubs, setMySubs] = useState([]);
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');

  async function load() {
    try {
      const data = await api(`/courses/${id}`);
      setD(data);
      if (data.canAccess) {
        setAssignments((await api(`/courses/${id}/assignments`)).assignments);
        if (!isAdmin) setMySubs((await api('/submissions/me')).submissions);
      } else {
        setAssignments([]);
      }
      setError('');
    } catch (e) { setError(e.message); }
  }
  useEffect(() => { load(); }, [id]);

  async function enrollToggle() {
    try {
      if (d.enrolled) {
        if (!confirm('Unenroll? Your progress and submissions for this course will be removed.')) return;
        await api(`/courses/${id}/enroll`, { method: 'DELETE' });
      } else {
        await api(`/courses/${id}/enroll`, { method: 'POST' });
      }
      load();
    } catch (e) { setError(e.message); }
  }

  async function removeCourse() {
    if (!confirm('Delete this course and ALL related data?')) return;
    try { await api(`/courses/${id}`, { method: 'DELETE' }); nav('/'); }
    catch (e) { setError(e.message); }
  }

  if (error && !d) return <p className="error">{error}</p>;
  if (!d) return <p className="muted">Loading…</p>;
  const { course } = d;

  return (
    <>
      <div className="row spread wrap">
        <div>
          <span className="tag">{course.category}</span>
          <h1>{course.title}</h1>
          <p className="muted">By {course.instructor}</p>
        </div>
        {isAdmin ? (
          <div className="row">
            <button className="btn small ghost" onClick={() => setEditing(!editing)}>{editing ? 'Close' : 'Edit'}</button>
            <button className="btn small danger" onClick={removeCourse}>Delete</button>
          </div>
        ) : (
          <button className={'btn ' + (d.enrolled ? 'ghost' : '')} onClick={enrollToggle}>{d.enrolled ? 'Unenroll' : 'Enroll now'}</button>
        )}
      </div>
      {error && <p className="error">{error}</p>}

      {editing && (
        <CourseForm
          initial={course}
          submitLabel="Save changes"
          onCancel={() => setEditing(false)}
          onSave={async (body) => { await api(`/courses/${id}`, { method: 'PUT', body }); setEditing(false); load(); }}
        />
      )}

      <p>{course.description}</p>

      {!d.canAccess ? (
        <div className="card"><p className="muted">Enroll to unlock {course.resourceCount} resources and the course assignments.</p></div>
      ) : (
        <div className="two">
          <Resources
            courseId={id}
            resources={course.resources}
            completed={d.completed}
            isAdmin={isAdmin}
            onChange={(patch) => setD({ ...d, completed: patch.completed ?? d.completed, course: { ...course, resources: patch.resources ?? course.resources } })}
          />
          <Assignments courseId={id} assignments={assignments} mySubs={mySubs} isAdmin={isAdmin} reload={load} />
        </div>
      )}
    </>
  );
}
