import { useState, useEffect } from 'react';
import { X, ShieldCheck, User, Phone, MapPin, Mail, Award } from 'lucide-react';
import { getStudentAadhaar, getStudentPhotoBlob } from '../api';

export default function StudentDetailModal({ student, onClose, currentUser }) {
  const [revealed, setRevealed] = useState(null);
  const [revealing, setRevealing] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    setPhotoUrl(null);
    setRevealed(null);

    if (student?.student_id && student?.photo_filename) {
      getStudentPhotoBlob(student.student_id)
        .then((blob) => {
          if (!active || !blob) return;
          objectUrl = URL.createObjectURL(blob);
          setPhotoUrl(objectUrl);
        })
        .catch(() => {
          if (active) setPhotoUrl(null);
        });
    }

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [student?.student_id, student?.photo_filename]);

  if (!student) return null;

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

  const initials = `${student.first_name?.charAt(0) || student.student_name?.charAt(0) || 'S'}${student.last_name?.charAt(0) || ''}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#000000]/40 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white rounded-lg shadow-lg border border-[#E2E8F0] overflow-hidden my-3 sm:my-4 flex flex-col max-h-[90vh]">
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E2E8F0] bg-[#044D3A] text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-white/20 border border-white/25 overflow-hidden flex items-center justify-center font-medium shrink-0">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt={student.student_name}
                  onError={() => setPhotoUrl(null)}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-semibold truncate">{student.student_name}</h3>
              <p className="text-[10px] text-[#ECFDF5] font-medium truncate">
                General Register (GR) No: {student.gr_no}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/50 transition-colors cursor-pointer shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 space-y-4 sm:space-y-5 text-[10px] sm:text-xs overflow-y-auto flex-1">
          <div className="bg-[#ECFDF5] border border-[#044D3A]/20 rounded-lg p-3 sm:p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shrink-0">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[10px] font-medium text-[#044D3A] uppercase tracking-tight">
                  Identity Protection Status
                </p>
                <p className="text-[10px] font-medium text-[#0F172A] font-mono mt-0.5">
                  Aadhaar: {revealed ? revealed.aadhaar : (student.aadhaar_masked || '•••• •••• ••••')}
                </p>
                <p className="text-[10px] font-medium text-[#0F172A] font-mono mt-0.5">
                  Father's Aadhaar: {revealed ? revealed.father_aadhaar || 'Unset' : (student.father_aadhaar_masked || 'Unset')}
                </p>
                <p className="text-[10px] font-medium text-[#0F172A] font-mono mt-0.5">
                  Mother's Aadhaar: {revealed ? revealed.mother_aadhaar || 'Unset' : (student.mother_aadhaar_masked || 'Unset')}
                </p>
              </div>
            </div>
            <div className="flex flex-col items-end gap-2">
              <span className="text-[10px] font-medium text-[#044D3A] bg-white px-2.5 py-1 rounded-lg border border-[#044D3A]/20">
                AES-256 Encrypted
              </span>
              {currentUser?.role === 'admin' && !revealed && (
                <button
                  onClick={handleReveal}
                  disabled={revealing}
                  className="text-[10px] font-medium text-white bg-[#044D3A] px-2.5 py-1 rounded-lg hover:bg-[#033c2d] disabled:opacity-60 transition-colors"
                >
                  {revealing ? 'Loading…' : 'Reveal'}
                </button>
              )}
            </div>
          </div>

          <div>
            <h4 className="text-[10px] font-medium text-[#475569] mb-3 flex items-center gap-1.5 uppercase tracking-tight">
              <Award className="w-3 h-3 text-[#044D3A]" /> Academic Enrollment
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
              <div>
                <span className="text-[10px] text-[#475569] block font-medium">Standard</span>
                <span className="font-medium text-[#0F172A]">{student.std}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#475569] block font-medium">Division</span>
                <span className="font-medium text-[#0F172A]">Div {student.division}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#475569] block font-medium">Roll No</span>
                <span className="font-medium font-mono text-[#044D3A]">#{student.roll_no}</span>
              </div>
              <div>
                <span className="text-[10px] text-[#475569] block font-medium">Academic Year</span>
                <span className="font-medium text-[#475569]">{student.academic_year}</span>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-[10px] font-medium text-[#475569] mb-3 flex items-center gap-1.5 uppercase tracking-tight">
              <User className="w-3 h-3 text-[#044D3A]" /> Student Profile
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Gender</span>
                <p className="font-medium text-[#0F172A]">{student.gender}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Date of Birth</span>
                <p className="font-medium text-[#0F172A]">
                  {student.dob ? new Date(student.dob).toLocaleDateString('en-IN') : '–'}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Blood Group</span>
                <p className="font-medium text-[#0F172A]">{student.blood_group || 'Not Recorded'}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Mother's Name</span>
                <p className="font-medium text-[#0F172A]">{student.mother_name || 'Not Recorded'}</p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Photo Reference</span>
                <p className="font-mono text-[10px] text-[#475569] truncate">
                  {student.photo_filename || 'Default'}
                </p>
              </div>
              <div className="space-y-1">
                <span className="text-[10px] text-[#475569]">Enrollment Status</span>
                <p className="font-medium text-[#044D3A]">{student.status || 'Active'}</p>
              </div>
            </div>
          </div>

          <div>
            <h4 className="text-[10px] font-medium text-[#475569] mb-3 flex items-center gap-1.5 uppercase tracking-tight">
              <MapPin className="w-3 h-3 text-[#044D3A]" /> Contact & Residence
            </h4>
            <div className="bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0] space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2 text-[#475569]">
                  <Phone className="w-3 h-3 text-[#94A3B8] shrink-0" />
                  <div>
                    <span className="text-[10px] text-[#475569] block font-medium">Primary Contact</span>
                    <span className="font-medium text-[#0F172A]">{student.contact_no}</span>
                  </div>
                </div>
                {student.emergency_contact_no && (
                  <div className="flex items-center gap-2 text-[#475569]">
                    <Phone className="w-3 h-3 text-[#94A3B8] shrink-0" />
                    <div>
                      <span className="text-[10px] text-[#475569] block font-medium">Emergency Contact</span>
                      <span className="font-medium text-[#0F172A]">{student.emergency_contact_no}</span>
                    </div>
                  </div>
                )}
              </div>

              {student.guardian_email && (
                <div className="flex items-center gap-2 text-[#475569] pt-2 border-t border-[#E2E8F0]">
                  <Mail className="w-3 h-3 text-[#94A3B8] shrink-0" />
                  <div>
                    <span className="text-[10px] text-[#475569] block font-medium">Guardian Email</span>
                    <span className="font-medium text-[#0F172A]">{student.guardian_email}</span>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2 text-[#475569] pt-2 border-t border-[#E2E8F0]">
                <MapPin className="w-3 h-3 text-[#94A3B8] shrink-0" />
                <div>
                  <span className="text-[10px] text-[#475569] block font-medium">Residential Address</span>
                  <span className="font-medium text-[#0F172A]">
                    {student.address_line}, {student.city || 'Bhiwandi'}, {student.state || 'Maharashtra'} – {student.pincode || '421302'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="px-4 sm:px-5 py-3 border-t border-[#E2E8F0] bg-[#F8FAFC]/50 rounded-b-lg flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 bg-[#F1F5F9] hover:bg-[#E2E8F0] text-[#0F172A] font-medium text-[10px] sm:text-xs rounded-lg hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors cursor-pointer text-center"
          >
            Close Profile
          </button>
        </div>
      </div>
    </div>
  );
}
