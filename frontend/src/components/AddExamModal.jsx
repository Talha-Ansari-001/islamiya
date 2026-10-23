import { useState } from 'react';
import { X, Loader2, GraduationCap, Calendar, Plus } from 'lucide-react';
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
    'border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] bg-white transition';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-[#EAF8F4] rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#044D3A]">
                Create Examination
              </h3>
              <p className="text-xs text-slate-500">
                H.M.Y. Matru English School • Academic Session {form.academic_year}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white rounded-full transition cursor-pointer text-slate-500"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* Exam Name */}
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

          {/* Standard & Academic Session */}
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
              <label className={labelClass}>Academic Year</label>
              <input
                name="academic_year"
                value={form.academic_year}
                onChange={handleChange}
                className={`${inputClass} bg-slate-50`}
                readOnly
              />
            </div>
          </div>

          {/* Start Date & End Date */}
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

          {/* Modal Actions */}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 transition cursor-pointer text-xs sm:text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-bold rounded-xl hover:bg-[#06634c] transition shadow-xs disabled:opacity-60 cursor-pointer text-xs sm:text-sm"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              {saving ? 'Creating Exam...' : 'Create Examination'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
