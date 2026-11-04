import { useState } from 'react';
import { X, ShieldCheck, User, Calendar, Phone, MapPin, Mail, Award, Hash } from 'lucide-react';
import { getStudentAadhaar } from '../api';

export default function StudentDetailModal({ student, onClose, currentUser }) {
  if (!student) return null;

  const [revealed, setRevealed] = useState(null);   // { aadhaar, father_aadhaar, mother_aadhaar }
  const [revealing, setRevealing] = useState(false);

  async function handleReveal() {
    setRevealing(true);
    try {
      setRevealed(await getStudentAadhaar(student.student_id));
    } catch {
      /* noop – API error shown by axios interceptor */
    } finally {
      setRevealing(false);
    }
  }

  const initials = `${student.first_name?.charAt(0) || student.student_name?.charAt(0) || 'S'}${
    student.last_name?.charAt(0) || ''
  }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Modal Header - Sticky */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/80 bg-gradient-to-r from-[#044D3A] to-[#06634b] text-white shrink-0 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center font-bold text-base sm:text-lg text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold truncate">{student.student_name}</h3>
              <p className="text-[11px] sm:text-xs text-emerald-200 font-mono truncate">
                General Register (GR) No: {student.gr_no}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-white/80 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50 transition-all duration-200 cursor-pointer shrink-0 ml-2"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 text-xs sm:text-sm overflow-y-auto flex-1">
          {/* Aadhaar Security Verification Pill */}
          <div className="bg-[#EAF8F4] border border-[#044D3A]/20 rounded-2xl p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#044D3A] uppercase tracking-wider">
                  Identity Protection Status
                </p>
                <p className="text-sm font-bold text-[#1E293B] font-mono mt-0.5">
                  Aadhaar: {revealed ? revealed.aadhaar : (student.aadhaar_masked || '•••• •••• ••••')}
                </p>
                <p className="text-sm font-bold text-[#1E293B] font-mono mt-0.5">
                  Father's Aadhaar: {revealed ? revealed.father_aadhaar || 'Unset' : (student.father_aadhaar_masked || 'Unset')}
                </p>
                <p className="text-sm font-bold text-[#1E293B] font-mono mt-0.5">
                  Mother's Aadhaar: {revealed ? revealed.mother_aadhaar || 'Unset' : (student.mother_aadhaar_masked || 'Unset')}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="text-[11px] font-bold text-[#044D3A] bg-white px-3 py-1 rounded-full border border-[#044D3A]/20">
                AES-256 Encrypted
              </span>
              {currentUser?.role === 'admin' && !revealed && (
                <button
                  onClick={handleReveal}
                  disabled={revealing}
                  className="text-[11px] font-bold text-white bg-[#044D3A] px-3 py-1 rounded-full hover:bg-[#06634b] disabled:opacity-50 transition-colors"
                >
                  {revealing ? 'Loading…' : 'Reveal'}
                </button>
              )}
            </div>
          </div>

          {/* Academic Information */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#044D3A]" /> Academic Enrollment
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Standard</span>
                <span className="font-bold text-[#1E293B]">{student.std}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Division</span>
                <span className="font-bold text-[#1E293B]">Div {student.division}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Roll No</span>
                <span className="font-bold font-mono text-[#044D3A]">#{student.roll_no}</span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 block font-medium">Academic Year</span>
                <span className="font-semibold text-slate-700">{student.academic_year}</span>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <User className="w-4 h-4 text-[#044D3A]" /> Student Profile
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-slate-500">Gender</span>
                <p className="font-medium text-slate-800">{student.gender}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-slate-500">Date of Birth</span>
                <p className="font-medium text-slate-800">
                  {student.dob ? new Date(student.dob).toLocaleDateString('en-IN') : '–'}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-slate-500">Blood Group</span>
                <p className="font-medium text-slate-800">{student.blood_group || 'Not Recorded'}</p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-slate-500">Photo Reference</span>
                <p className="font-mono text-xs text-slate-600 truncate">
                  {student.photo_filename || 'Default'}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-xs text-slate-500">Enrollment Status</span>
                <p className="font-semibold text-emerald-700">{student.status || 'Active'}</p>
              </div>
            </div>
          </div>

          {/* Contact & Address */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-[#044D3A]" /> Contact & Residence
            </h4>
            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Primary Contact</span>
                    <span className="font-mono font-medium">{student.contact_no}</span>
                  </div>
                </div>
                {student.emergency_contact_no && (
                  <div className="flex items-center gap-2 text-slate-700">
                    <Phone className="w-4 h-4 text-amber-500 shrink-0" />
                    <div>
                      <span className="text-[11px] text-slate-400 block font-medium">Emergency Contact</span>
                      <span className="font-mono font-medium">{student.emergency_contact_no}</span>
                    </div>
                  </div>
                )}
              </div>

              {student.guardian_email && (
                <div className="flex items-center gap-2 text-slate-700 pt-2 border-t border-slate-200">
                  <Mail className="w-4 h-4 text-slate-400 shrink-0" />
                  <div>
                    <span className="text-[11px] text-slate-400 block font-medium">Guardian Email</span>
                    <span className="font-medium">{student.guardian_email}</span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2 text-slate-700 pt-2 border-t border-slate-200">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">Residential Address</span>
                  <span className="font-medium text-slate-800">
                    {student.address_line}, {student.city || 'Bhiwandi'}, {student.state || 'Maharashtra'} – {student.pincode || '421302'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 sm:px-6 py-4 border-t border-slate-200/80 bg-slate-50/70 rounded-b-3xl flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold rounded-xl text-xs sm:text-sm hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer text-center"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
}
