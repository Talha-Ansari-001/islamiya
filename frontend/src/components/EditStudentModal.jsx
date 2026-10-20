import { useState } from 'react';
import { X, Loader2, Edit, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { updateStudent } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function EditStudentModal({ student, onClose, onSuccess }) {
  const [form, setForm] = useState({
    first_name: student.first_name || '',
    middle_name: student.middle_name || '',
    last_name: student.last_name || '',
    gender: student.gender || 'Male',
    dob: student.dob ? new Date(student.dob).toISOString().split('T')[0] : '',
    blood_group: student.blood_group || '',
    aadhaar: '', father_aadhaar: '', mother_aadhaar: '', // Keep blank unless updating
    address_line: student.address_line || '',
    city: student.city || 'Bhiwandi',
    state: student.state || 'Maharashtra',
    pincode: student.pincode || '',
    contact_no: student.contact_no || '',
    emergency_contact_no: student.emergency_contact_no || '',
    guardian_email: student.guardian_email || '',
    academic_year: student.academic_year || '2026-2027',
    std: student.std || '1st',
    division: student.division || 'A',
    roll_no: student.roll_no || '',
    photo_filename: student.photo_filename || '',
    status: student.status || 'Active',
  });
  const [saving, setSaving] = useState(false);
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [showFatherAadhaar, setShowFatherAadhaar] = useState(false);
  const [showMotherAadhaar, setShowMotherAadhaar] = useState(false);
  const [error, setError] = useState('');

  
  const handleAadhaarChange = (e) => {
    let val = e.target.value.replace(/[^0-9]/g, '');
    let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    if (formatted.length > 14) formatted = formatted.substring(0, 14);
    setForm((prev) => ({ ...prev, [e.target.name]: formatted }));
  };

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.first_name || !form.last_name || !form.contact_no || !form.address_line || !form.roll_no) {
      setError('Please fill in all required fields.');
      return;
    }

    setSaving(true);
    try {
      await updateStudent(student.student_id, {
        ...form,
        roll_no: parseInt(form.roll_no, 10),
      });
      onSuccess();
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error || 'Failed to update student record.';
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
        <div className="flex items-center justify-between px-6 py-4.5 border-b border-slate-100 bg-[#EAF8F4] rounded-t-3xl">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#044D3A] text-white flex items-center justify-center">
              <Edit className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#044D3A]">
                Edit Student: {student.student_name}
              </h3>
              <p className="text-xs text-slate-500 font-mono">GR No: {student.gr_no}</p>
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

          {/* Academic Info */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Academic Enrollment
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
                    <option key={d} value={d}>{d}</option>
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
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Status</label>
                <select name="status" value={form.status} onChange={handleChange} className={inputClass}>
                  <option value="Active">Active</option>
                  <option value="Promoted">Promoted</option>
                  <option value="Retained">Retained</option>
                  <option value="Left">Left</option>
                </select>
              </div>
            </div>
          </fieldset>

          {/* Personal Info */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Personal Information
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col">
                <label className={labelClass}>First Name *</label>
                <input name="first_name" value={form.first_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Middle Name</label>
                <input name="middle_name" value={form.middle_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Last Name *</label>
                <input name="last_name" value={form.last_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Gender</label>
                <select name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>DOB</label>
                <input type="date" name="dob" value={form.dob} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Blood Group</label>
                <select name="blood_group" value={form.blood_group} onChange={handleChange} className={inputClass}>
                  <option value="">–</option>
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
            </div>
          </fieldset>

          {/* Aadhaar Security Field */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-[#044D3A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Update Aadhaar (Re-encrypts with AES-256-CBC)
              </label>
              <span className="text-[11px] text-slate-400 font-mono">Current: {student.aadhaar_masked}</span>
            </div>
            
            <div className="relative mt-2">
              <input
                type={showAadhaar ? "text" : "password"}
                name="aadhaar"
                value={form.aadhaar}
                onChange={handleAadhaarChange}
                placeholder="Leave blank to preserve existing encrypted Aadhaar"
                className={inputClass + ' pr-10'}
                maxLength={14}
              />
              <button type="button" onClick={() => setShowAadhaar(!showAadhaar)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                {showAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
              </button>
            </div>
          </div>

          
          {/* Parent Aadhaar Edit Grid */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Parent Identity (Encrypted)
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col relative">
                <div className="flex items-center justify-between">
                  <label className={labelClass}>Father's Aadhaar</label>
                  <span className="text-[11px] text-slate-400 font-mono">Current: {student.father_aadhaar_masked || 'Unset'}</span>
                </div>
                <div className="relative">
                  <input
                    type={showFatherAadhaar ? "text" : "password"}
                    name="father_aadhaar" value={form.father_aadhaar} onChange={handleAadhaarChange}
                    placeholder="Leave blank to preserve existing"
                    maxLength={14} className={inputClass + ' pr-10'}
                  />
                  <button type="button" onClick={() => setShowFatherAadhaar(!showFatherAadhaar)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                    {showFatherAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>
              <div className="flex flex-col relative">
                <div className="flex items-center justify-between">
                  <label className={labelClass}>Mother's Aadhaar</label>
                  <span className="text-[11px] text-slate-400 font-mono">Current: {student.mother_aadhaar_masked || 'Unset'}</span>
                </div>
                <div className="relative">
                  <input
                    type={showMotherAadhaar ? "text" : "password"}
                    name="mother_aadhaar" value={form.mother_aadhaar} onChange={handleAadhaarChange}
                    placeholder="Leave blank to preserve existing"
                    maxLength={14} className={inputClass + ' pr-10'}
                  />
                  <button type="button" onClick={() => setShowMotherAadhaar(!showMotherAadhaar)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                    {showMotherAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>
            </div>
          </fieldset>

          {/* Contact & Address */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Contact & Address
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col sm:col-span-2">
                <label className={labelClass}>Residential Address *</label>
                <input name="address_line" value={form.address_line} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>City</label>
                <input name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Contact No *</label>
                <input name="contact_no" value={form.contact_no} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Emergency Contact</label>
                <input name="emergency_contact_no" value={form.emergency_contact_no} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label className={labelClass}>Guardian Email</label>
                <input type="email" name="guardian_email" value={form.guardian_email} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </fieldset>

          {/* Actions */}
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
              {saving ? 'Updating Record...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
