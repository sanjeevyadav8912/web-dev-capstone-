import { useState } from 'react';

export default function CourseForm({ initial = {}, onSave, onCancel, submitLabel = 'Save' }) {
  const [f, setF] = useState({ title: '', description: '', category: '', instructor: '', ...initial });
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (f.title.trim().length < 3) return setError('Title must be at least 3 characters');
    if (f.description.trim().length < 10) return setError('Description must be at least 10 characters');
    if (f.category.trim().length < 2) return setError('Category is required');
    try {
      await onSave({ title: f.title, description: f.description, category: f.category, instructor: f.instructor });
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form className="card stack" onSubmit={submit} noValidate>
      <label>Title<input value={f.title} onChange={set('title')} maxLength={100} /></label>
      <label>Category<input value={f.category} onChange={set('category')} maxLength={40} placeholder="e.g. Programming" /></label>
      <label>Instructor (optional)<input value={f.instructor} onChange={set('instructor')} /></label>
      <label>Description<textarea rows={4} value={f.description} onChange={set('description')} maxLength={2000} /></label>
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn">{submitLabel}</button>
        {onCancel && <button type="button" className="btn ghost" onClick={onCancel}>Cancel</button>}
      </div>
    </form>
  );
}
