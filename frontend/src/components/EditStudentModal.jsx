import { useState, useEffect } from 'react';
import { X, Loader2, Edit, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import { updateStudent, getStudentAadhaar } from '../api';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

export default function EditStudentModal({ student, onClose, onSuccess, currentUser }) {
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
  const [revealed, setRevealed] = useState(null);   // { aadhaar, father_aadhaar, mother_aadhaar }
  const [revealing, setRevealing] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving]);

  async function handleReveal() {
    setRevealing(true);
    try {
      setRevealed(await getStudentAadhaar(student.student_id));
    } catch {
      /* noop */
    } finally {
      setRevealing(false);
    }
  }

  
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div role="dialog" aria-modal="true" aria-labelledby="edit-student-title" className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header - Sticky */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/80 bg-[#EAF8F4] shrink-0 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shadow-xs shrink-0">
              <Edit className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="edit-student-title" className="text-base sm:text-lg font-bold text-[#044D3A] truncate">
                Edit Student: {student.student_name}
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 font-mono truncate">GR No: {student.gr_no}</p>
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

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto flex-1">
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
                <label htmlFor="edit-std" className={labelClass}>Standard *</label>
                <select id="edit-std" name="std" value={form.std} onChange={handleChange} className={inputClass}>
                  {STANDARDS.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-division" className={labelClass}>Division *</label>
                <select id="edit-division" name="division" value={form.division} onChange={handleChange} className={inputClass}>
                  {DIVISIONS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-roll-no" className={labelClass}>Roll No *</label>
                <input
                  id="edit-roll-no"
                  type="number"
                  name="roll_no"
                  value={form.roll_no}
                  onChange={handleChange}
                  min="1"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-status" className={labelClass}>Status</label>
                <select id="edit-status" name="status" value={form.status} onChange={handleChange} className={inputClass}>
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
                <label htmlFor="edit-first-name" className={labelClass}>First Name *</label>
                <input id="edit-first-name" name="first_name" value={form.first_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-middle-name" className={labelClass}>Middle Name</label>
                <input id="edit-middle-name" name="middle_name" value={form.middle_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-last-name" className={labelClass}>Last Name *</label>
                <input id="edit-last-name" name="last_name" value={form.last_name} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-gender" className={labelClass}>Gender</label>
                <select id="edit-gender" name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-dob" className={labelClass}>DOB</label>
                <input id="edit-dob" type="date" name="dob" value={form.dob} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-blood-group" className={labelClass}>Blood Group</label>
                <select id="edit-blood-group" name="blood_group" value={form.blood_group} onChange={handleChange} className={inputClass}>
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
              <label htmlFor="edit-aadhaar" className="text-xs font-bold text-[#044D3A] flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" /> Update Aadhaar (Re-encrypts with AES-256-CBC)
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400 font-mono">
                  Current: {revealed ? revealed.aadhaar : student.aadhaar_masked}
                </span>
                {currentUser?.role === 'admin' && !revealed && (
                  <button type="button" onClick={handleReveal} disabled={revealing}
                    className="text-[11px] font-bold text-white bg-[#044D3A] px-2 py-0.5 rounded-full hover:bg-[#06634b] disabled:opacity-50 transition-colors">
                    {revealing ? '…' : 'Reveal'}
                  </button>
                )}
              </div>
            </div>
            
            <div className="relative mt-2">
              <input
                id="edit-aadhaar"
                type={showAadhaar ? "text" : "password"}
                name="aadhaar"
                value={form.aadhaar}
                onChange={handleAadhaarChange}
                placeholder="Unchanged (masked)"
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
                  <label htmlFor="edit-father-aadhaar" className={labelClass}>Father's Aadhaar</label>
                  <span className="text-[11px] text-slate-400 font-mono">Current: {revealed ? revealed.father_aadhaar || 'Unset' : (student.father_aadhaar_masked || 'Unset')}</span>
                </div>
                <div className="relative">
                  <input
                    id="edit-father-aadhaar"
                    type={showFatherAadhaar ? "text" : "password"}
                    name="father_aadhaar" value={form.father_aadhaar} onChange={handleAadhaarChange}
                    placeholder="Unchanged (masked)"
                    maxLength={14} className={inputClass + ' pr-10'}
                  />
                  <button type="button" onClick={() => setShowFatherAadhaar(!showFatherAadhaar)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600">
                    {showFatherAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>
              <div className="flex flex-col relative">
                <div className="flex items-center justify-between">
                  <label htmlFor="edit-mother-aadhaar" className={labelClass}>Mother's Aadhaar</label>
                  <span className="text-[11px] text-slate-400 font-mono">Current: {revealed ? revealed.mother_aadhaar || 'Unset' : (student.mother_aadhaar_masked || 'Unset')}</span>
                </div>
                <div className="relative">
                  <input
                    id="edit-mother-aadhaar"
                    type={showMotherAadhaar ? "text" : "password"}
                    name="mother_aadhaar" value={form.mother_aadhaar} onChange={handleAadhaarChange}
                    placeholder="Unchanged (masked)"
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
                <label htmlFor="edit-address-line" className={labelClass}>Residential Address *</label>
                <input id="edit-address-line" name="address_line" value={form.address_line} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-city" className={labelClass}>City</label>
                <input id="edit-city" name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-contact-no" className={labelClass}>Contact No *</label>
                <input id="edit-contact-no" name="contact_no" value={form.contact_no} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-emergency-contact-no" className={labelClass}>Emergency Contact</label>
                <input id="edit-emergency-contact-no" name="emergency_contact_no" value={form.emergency_contact_no} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="edit-guardian-email" className={labelClass}>Guardian Email</label>
                <input id="edit-guardian-email" type="email" name="guardian_email" value={form.guardian_email} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </fieldset>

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
              {saving ? 'Updating Record...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
