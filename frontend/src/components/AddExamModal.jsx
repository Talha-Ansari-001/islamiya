import { useState, useEffect } from 'react';
import { X, Loader2, GraduationCap } from 'lucide-react';
import { createExamination } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

export default function AddExamModal({
  defaultStd = '1st',
  academicYear = '2026-2027',
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState({
    exam_name: '',
    std: defaultStd,
    academic_year: academicYear,
    start_date: '',
    end_date: '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const handleKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.exam_name.trim()) {
      setError('Please provide an Examination Name (e.g. Unit Test 1, Semester 1).');
      return;
    }
    if (!form.std) {
      setError('Please select a Standard.');
      return;
    }

    setSaving(true);
    try {
      const response = await createExamination(form);
      const createdExam = response.examination || {
        exam_id: response.exam_id,
        exam_name: form.exam_name,
        std: form.std,
        academic_year: form.academic_year,
      };
      onSuccess(createdExam);
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        err.response?.data?.error ||
        'Failed to create examination record.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] sm:text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] bg-white transition-colors';
  const labelClass = 'text-[10px] font-medium text-[#475569] mb-1';

  return (
    <div role="dialog" aria-modal="true" aria-label="Create Examination" className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#000000]/40 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white rounded-lg shadow-lg border border-[#E2E8F0] overflow-hidden my-3 sm:my-4 flex flex-col max-h-[90vh]">
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm shrink-0">
              <GraduationCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold text-[#044D3A] truncate">
                Create Examination
              </h3>
              <p className="text-[10px] sm:text-xs text-[#475569] truncate sm:whitespace-normal">
                H.M.Y. Matru English School • Academic Session {form.academic_year}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer text-[#475569] hover:text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
          {error && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] px-4 py-3 rounded-lg text-[10px] font-medium">
              {error}
            </div>
          )}

          <div className="flex flex-col">
            <label className={labelClass}>Examination Name *</label>
            <input
              name="exam_name"
              value={form.exam_name}
              onChange={handleChange}
              placeholder="e.g. Unit Test 1, Semester 1 Exam, Annual Exam"
              className={inputClass}
              autoFocus
            />
          </div>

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
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-col">
              <label className={labelClass}>Academic Year</label>
              <input
                name="academic_year"
                value={form.academic_year}
                onChange={handleChange}
                className={`${inputClass} bg-[#F8FAFC]`}
                readOnly
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col">
              <label className={labelClass}>Start Date</label>
              <div className="relative">
                <input
                  type="date"
                  name="start_date"
                  value={form.start_date}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="flex flex-col">
              <label className={labelClass}>End Date</label>
              <div className="relative">
                <input
                  type="date"
                  name="end_date"
                  value={form.end_date}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-3 border-t border-[#E2E8F0] shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2 border border-[#E2E8F0] text-[#0F172A] font-medium rounded-lg text-[10px] sm:text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer text-center"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2 bg-[#044D3A] text-white font-medium rounded-lg hover:bg-[#033c2d] transition-colors shadow-sm disabled:opacity-60 cursor-pointer text-[10px] sm:text-xs text-center"
            >
              {saving && <Loader2 className="w-2.5 h-2.5 animate-spin" />}
              {saving ? 'Creating Exam...' : 'Create Examination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
