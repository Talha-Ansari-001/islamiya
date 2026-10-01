import { useState } from 'react';
import { X, Loader2, ShieldCheck, UserPlus } from 'lucide-react';
import { createStudent } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const initialForm = {
  gr_no: '', first_name: '', middle_name: '', last_name: '',
  gender: 'Male', dob: '', blood_group: '', aadhaar: '',
  address_line: '', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
  contact_no: '', emergency_contact_no: '', guardian_email: '',
  academic_year: '2026-2027', std: '1st', division: 'A', roll_no: '',
  photo_filename: '',
};

export default function AddStudentModal({ academicYear = '2026-2027', onClose, onSuccess }) {
  const [form, setForm] = useState({ ...initialForm, academic_year: academicYear });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Basic validation
    if (!form.gr_no || !form.first_name || !form.last_name || !form.dob || !form.contact_no || !form.address_line || !form.roll_no) {
      setError('Please fill in all required fields indicated with *.');
      return;
    }

    setSaving(true);
    try {
      await createStudent({ ...form, roll_no: parseInt(form.roll_no, 10) });
      onSuccess();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to save student admission.';
      setError(msg);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] bg-white transition';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto border border-slate-200">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-[#EAF8F4] rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[#044D3A]">
                New Student Admission & Enrollment
              </h3>
              <p className="text-xs text-slate-500">
                Islamiya English School • Academic Session {form.academic_year}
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

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-medium">
              {error}
            </div>
          )}

          {/* Academic Enrollment Section */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              1. Class & Academic Allocation
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex flex-col">
                <label className={labelClass}>Standard *</label>
                <select name="std" value={form.std} onChange={handleChange} className={inputClass}>
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Division *</label>
                <select name="division" value={form.division} onChange={handleChange} className={inputClass}>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>Division {d}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Roll No *</label>
                <input
                  type="number"
                  name="roll_no"
                  value={form.roll_no}
                  onChange={handleChange}
                  min="1"
                  placeholder="e.g. 1"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Academic Year</label>
                <input
                  name="academic_year"
                  value={form.academic_year}
                  onChange={handleChange}
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* Personal Information */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              2. Student Master Details
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col">
                <label className={labelClass}>General Register (GR) No *</label>
                <input
                  name="gr_no"
                  value={form.gr_no}
                  onChange={handleChange}
                  placeholder="e.g. IES-2026-009"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>First Name *</label>
                <input
                  name="first_name"
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="Given name"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Middle Name</label>
                <input
                  name="middle_name"
                  value={form.middle_name}
                  onChange={handleChange}
                  placeholder="Father's name"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Last Name / Surname *</label>
                <input
                  name="last_name"
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="Family name"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Gender *</label>
                <select name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Date of Birth *</label>
                <input type="date" name="dob" value={form.dob} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Blood Group</label>
                <select name="blood_group" value={form.blood_group} onChange={handleChange} className={inputClass}>
                  <option value="">Select (Optional)</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col sm:col-span-2">
                <label className={labelClass}>Photo Filename (for ID Card print)</label>
                <input
                  name="photo_filename"
                  value={form.photo_filename}
                  onChange={handleChange}
                  placeholder="e.g. IES-GR-009.jpg"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* Aadhaar Security Encryption Banner & Input */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#EAF8F4] to-emerald-50/50 border border-[#044D3A]/20 space-y-2">
            <div className="flex items-center gap-2 text-[#044D3A]">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <div>
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Aadhaar Number (AES-256 Encrypted on Storage)
                </label>
                <p className="text-[11px] text-slate-500 font-normal">
                  Plaintext is encrypted with AES-256-CBC and binary initialization vector before database commit.
                </p>
              </div>
            </div>
            <input
              name="aadhaar"
              value={form.aadhaar}
              onChange={handleChange}
              placeholder="Enter 12-digit Aadhaar number (e.g. 1234 5678 9012)"
              maxLength={14}
              className={inputClass}
            />
          </div>

          {/* Contact & Address */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              3. Residence & Parent Contact
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col sm:col-span-2">
                <label className={labelClass}>Residential Address *</label>
                <input
                  name="address_line"
                  value={form.address_line}
                  onChange={handleChange}
                  placeholder="House/Building, Mohalla, Area"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>City</label>
                <input name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Contact No *</label>
                <input
                  name="contact_no"
                  value={form.contact_no}
                  onChange={handleChange}
                  placeholder="Primary parent mobile"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Emergency Contact</label>
                <input
                  name="emergency_contact_no"
                  value={form.emergency_contact_no}
                  onChange={handleChange}
                  placeholder="Secondary phone"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Guardian Email</label>
                <input
                  type="email"
                  name="guardian_email"
                  value={form.guardian_email}
                  onChange={handleChange}
                  placeholder="parent@example.com"
                  className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* Form Actions */}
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
              {saving ? 'Creating Admission...' : 'Confirm & Save Admission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
