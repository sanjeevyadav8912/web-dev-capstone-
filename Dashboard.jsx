import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import { useAuth } from '../AuthContext.jsx';

const Stat = ({ label, value }) => (
  <div className="card stat"><div className="num">{value}</div><div className="muted">{label}</div></div>
);

function StudentDashboard({ d }) {
  const s = d.stats;
  return (
    <>
      <div className="grid four">
        <Stat label="Enrolled courses" value={s.enrolledCourses} />
        <Stat label="Avg. progress" value={s.averageProgress + '%'} />
        <Stat label="Pending assignments" value={s.pendingAssignments} />
        <Stat label="Avg. score" value={s.averageScore === null ? '–' : s.averageScore + '%'} />
      </div>

      <h2>My courses</h2>
      {d.courses.length === 0 ? <p className="muted">You haven't enrolled in any course yet. <Link to="/">Browse courses</Link></p> : (
        <div className="grid">
          {d.courses.map((c) => (
            <div className="card" key={c.courseId}>
              <h3><Link to={`/courses/${c.courseId}`}>{c.title}</Link></h3>
              <div className="bar"><div style={{ width: c.progress + '%' }} /></div>
              <p className="small muted">{c.completedResources}/{c.totalResources} resources · {c.progress}%</p>
            </div>
          ))}
        </div>
      )}

      <div className="two">
        <section className="card">
          <h3>Upcoming &amp; pending</h3>
          {d.pending.length === 0 ? <p className="muted">You're all caught up 🎉</p> : (
            <ul className="list">
              {d.pending.map((p) => (
                <li key={p.id}>
                  <Link to={`/courses/${p.courseId}`}>{p.title}</Link> <span className="small muted">({p.course})</span>
                  <div className="small">{p.overdue ? <span className="pill bad">Overdue</span> : null} Due {fmtDate(p.dueDate)}</div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="card">
          <h3>Recent grades</h3>
          {d.recentGrades.length === 0 ? <p className="muted">No graded work yet.</p> : (
            <ul className="list">
              {d.recentGrades.map((g) => (
                <li key={g.id}>
                  <strong>{g.assignment}</strong> <span className="pill ok">{g.marks}/{g.maxMarks}</span>
                  {g.isLate && <span className="pill bad">Late</span>}
                  {g.feedback && <div className="small muted">{g.feedback}</div>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}

function AdminDashboard({ d }) {
  const s = d.stats;
  return (
    <>
      <div className="grid four">
        <Stat label="Courses" value={s.courses} />
        <Stat label="Students" value={s.students} />
        <Stat label="Enrollments" value={s.enrollments} />
        <Stat label="Awaiting grading" value={s.toGrade} />
      </div>
      <section className="card">
        <h3>Submissions awaiting grading</h3>
        {d.awaitingGrading.length === 0 ? <p className="muted">Nothing to grade.</p> : (
          <ul className="list">
            {d.awaitingGrading.map((x) => (
              <li key={x.id}>
                <Link to={`/courses/${x.courseId}`}>{x.assignment}</Link> · {x.student}
                <span className="small muted"> {fmtDate(x.submittedAt)}</span> {x.isLate && <span className="pill bad">Late</span>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/dashboard/${user.role}`).then(setD).catch((e) => setError(e.message));
  }, [user.role]);

  return (
    <>
      <h1>{user.role === 'admin' ? 'Admin dashboard' : 'My learning dashboard'}</h1>
      {error && <p className="error">{error}</p>}
      {!d && !error && <p className="muted">Loading…</p>}
      {d && (user.role === 'admin' ? <AdminDashboard d={d} /> : <StudentDashboard d={d} />)}
    </>
  );
}
