import { useState, useEffect } from 'react';
import { X, Loader2, BookOpen } from 'lucide-react';
import { createSubject } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

export default function AddSubjectModal({
  defaultStd = '1st',
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    subject_name: '',
    std: defaultStd,
    subject_code: '',
    max_marks: 100,
    passing_marks: 35,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleChange = (e) => {
    const { name, value, type } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? '' : Number(value)) : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.subject_name.trim()) {
      setError('Please provide a Subject Name (e.g. Mathematics, English, Science).');
      return;
    }
    if (!form.std) {
      setError('Please select a Standard.');
      return;
    }

    setSaving(true);
    try {
      const response = await createSubject(form);
      onSuccess(response.subject || {
        subject_name: form.subject_name,
        std: form.std,
      });
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to create subject.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:border-[#044D3A] bg-white transition-all duration-200';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1';

  return (
    <div role="dialog" aria-modal="true" aria-label="Add Subject" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/80 bg-[#EAF8F4] shrink-0 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shadow-xs shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold text-[#044D3A] truncate">
                Add Subject
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate sm:whitespace-normal">
                Create a new subject with marks thresholds
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/80 rounded-xl transition-all duration-200 cursor-pointer text-slate-500 hover:text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A] shrink-0 ml-2"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* Subject Name */}
          <div className="flex flex-col">
            <label className={labelClass}>Subject Name *</label>
            <input
              name="subject_name"
              value={form.subject_name}
              onChange={handleChange}
              placeholder="e.g. Mathematics, English, Science"
              className={inputClass}
              autoFocus
            />
          </div>

          {/* Standard & Subject Code */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col">
              <label className={labelClass}>Standard *</label>
              <select
                name="std"
                value={form.std}
                onChange={handleChange}
                className={inputClass}
              >
                {STANDARDS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className={labelClass}>Subject Code</label>
              <input
                name="subject_code"
                value={form.subject_code}
                onChange={handleChange}
                placeholder="e.g. MATH, ENG"
                className={inputClass}
              />
            </div>
          </div>

          {/* Max Marks & Passing Marks */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col">
              <label className={labelClass}>Maximum Marks</label>
              <input
                type="number"
                name="max_marks"
                value={form.max_marks}
                onChange={handleChange}
                min="1"
                className={inputClass}
              />
            </div>

            <div className="flex flex-col">
              <label className={labelClass}>Passing Marks</label>
              <input
                type="number"
                name="passing_marks"
                value={form.passing_marks}
                onChange={handleChange}
                min="0"
                className={inputClass}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-slate-200/80 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer text-xs sm:text-sm text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-bold rounded-xl hover:bg-[#033c2d] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-xs disabled:opacity-60 cursor-pointer text-xs sm:text-sm text-center"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Creating...' : 'Create Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
