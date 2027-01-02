import { useState, useEffect, useRef } from 'react';
import { X, ShieldCheck, Phone, Mail, Eye, EyeOff, Loader2, AlertCircle } from 'lucide-react';
import { getStudentAadhaar, getStudentPhotoBlob } from '../api';

const STATUS_STYLES = {
  active: 'bg-[#DCFCE7] text-[#166534]',
  left: 'bg-[#FEE2E2] text-[#991B1B]',
};

const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : null;

const getAge = (value) => {
  if (!value) return null;
  const dob = new Date(value);
  const now = new Date();
  let months = (now.getFullYear() - dob.getFullYear()) * 12 + now.getMonth() - dob.getMonth();
  if (now.getDate() < dob.getDate()) months -= 1;
  return months >= 0 ? `${Math.floor(months / 12)} yr ${months % 12} mo` : null;
};

function Info({ label, children, className = '' }) {
  const empty = children === null || children === undefined || children === '';
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-xs text-[#64748B]">{label}</dt>
      <dd className={`mt-0.5 break-words text-sm ${empty ? 'text-[#94A3B8]' : 'font-medium text-[#0F172A]'}`}>
        {empty ? 'Not recorded' : children}
      </dd>
    </div>
  );
}

function Section({ title, action, children }) {
  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h4 className="text-sm font-semibold text-[#0F172A]">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function StudentDetailModal({ student, onClose, currentUser }) {
  const [revealed, setRevealed] = useState(null);
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState('');
  const [photoUrl, setPhotoUrl] = useState(null);

  const closeRef = useRef(null);
  const studentIdRef = useRef(student?.student_id);
  studentIdRef.current = student?.student_id;

  useEffect(() => {
    let active = true;
    let objectUrl = null;
    setPhotoUrl(null);
    setRevealed(null);
    setRevealing(false);
    setRevealError('');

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

  const isOpen = Boolean(student);
  useEffect(() => {
    if (isOpen) closeRef.current?.focus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!student) return null;

  async function handleReveal() {
    const requestedId = student.student_id;
    setRevealing(true);
    setRevealError('');
    try {
      const data = await getStudentAadhaar(requestedId);
      // Ignore a late reply if another student is now open.
      if (studentIdRef.current === requestedId) setRevealed(data);
    } catch (err) {
      if (studentIdRef.current === requestedId) {
        setRevealError(err.response?.data?.error || 'Could not load Aadhaar numbers. Please try again.');
      }
    } finally {
      if (studentIdRef.current === requestedId) setRevealing(false);
    }
  }

  const initials = `${student.first_name?.charAt(0) || student.student_name?.charAt(0) || 'S'}${student.last_name?.charAt(0) || ''}`;
  const status = student.status || 'Active';
  const age = getAge(student.dob);
  const address = [student.address_line, student.city, student.state, student.pincode].filter(Boolean).join(', ');

  const identity = [
    ['Student', revealed ? revealed.aadhaar : student.aadhaar_masked],
    ['Father', revealed ? revealed.father_aadhaar : student.father_aadhaar_masked],
    ['Mother', revealed ? revealed.mother_aadhaar : student.mother_aadhaar_masked],
  ];

  const phoneLink = (number) =>
    number ? (
      <a href={`tel:${number}`} className="inline-flex items-center gap-1.5 text-[#044D3A] hover:underline">
        <Phone className="w-3.5 h-3.5 shrink-0" /> {number}
      </a>
    ) : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="student-detail-title"
        className="flex h-full w-full max-w-2xl flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-start gap-4 bg-[#044D3A] px-4 py-4 text-white sm:px-6 sm:py-5">
          <div className="flex h-20 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/25 bg-white/15 text-xl font-semibold">
            {photoUrl ? (
              <img src={photoUrl} alt={student.student_name} onError={() => setPhotoUrl(null)} className="h-full w-full object-cover" />
            ) : (
              initials
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h3 id="student-detail-title" className="break-words text-lg font-semibold">{student.student_name}</h3>
            <p className="text-xs text-white/80">GR No: {student.gr_no}</p>
            <div className="mt-2 flex flex-wrap gap-1.5 text-xs font-medium">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5">{student.std} – {student.division}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5">Roll No {student.roll_no}</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5">{student.academic_year}</span>
              <span className={`rounded-full px-2.5 py-0.5 ${STATUS_STYLES[status.toLowerCase()] || 'bg-[#FEF3C7] text-[#92400E]'}`}>{status}</span>
            </div>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="shrink-0 rounded-lg p-2 text-white/80 hover:bg-white/10 hover:text-white focus:outline-none focus:ring-2 focus:ring-white/60 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto bg-[#F8FAFC] p-3 sm:p-5">
          <Section title="Parent contact & address">
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Info label="Primary contact">{phoneLink(student.contact_no)}</Info>
              <Info label="Emergency contact">{phoneLink(student.emergency_contact_no)}</Info>
              <Info label="Guardian email" className="sm:col-span-2">
                {student.guardian_email ? (
                  <a href={`mailto:${student.guardian_email}`} className="inline-flex items-center gap-1.5 break-all text-[#044D3A] hover:underline">
                    <Mail className="w-3.5 h-3.5 shrink-0" /> {student.guardian_email}
                  </a>
                ) : null}
              </Info>
              <Info label="Residential address" className="sm:col-span-2">{address}</Info>
            </dl>
          </Section>

          <Section title="Student profile">
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Info label="Date of birth">{formatDate(student.dob)}</Info>
              <Info label="Age">{age}</Info>
              <Info label="Gender">{student.gender}</Info>
              <Info label="Mother's name">{student.mother_name}</Info>
              <Info label="Blood group">{student.blood_group}</Info>
              <Info label="Height">{student.height_cm ? `${student.height_cm} cm` : null}</Info>
              <Info label="Weight">{student.weight_kg ? `${student.weight_kg} kg` : null}</Info>
            </dl>
          </Section>

          {Boolean(student.is_transferred) && (
            <Section title="Transferred from">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <Info label="Last school attended" className="col-span-2 sm:col-span-3">{student.last_school_attended}</Info>
                <Info label="Standard">{student.last_school_std}</Info>
                <Info label="Result">{student.last_school_result}</Info>
                <Info label="UDISE No">{student.last_school_udise_no}</Info>
                <Info label="UID No">{student.last_school_uid_no}</Info>
              </dl>
            </Section>
          )}

          <Section
            title="Aadhaar numbers"
            action={
              currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={revealed ? () => setRevealed(null) : handleReveal}
                  disabled={revealing}
                  className="flex items-center gap-1.5 rounded-lg border border-[#044D3A]/30 px-3 py-1.5 text-xs font-medium text-[#044D3A] hover:bg-[#ECFDF5] disabled:opacity-60 cursor-pointer"
                >
                  {revealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {revealing ? 'Loading…' : revealed ? 'Hide' : 'Reveal'}
                </button>
              )
            }
          >
            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {identity.map(([label, value]) => (
                <Info key={label} label={label}>
                  {value ? <span className="font-mono">{value}</span> : null}
                </Info>
              ))}
            </dl>
            {revealError && (
              <p role="alert" className="mt-3 flex items-center gap-1.5 text-xs text-[#B91C1C]">
                <AlertCircle className="w-4 h-4 shrink-0" /> {revealError}
              </p>
            )}
            <p className="mt-3 flex items-center gap-1.5 text-xs text-[#64748B]">
              <ShieldCheck className="w-4 h-4 shrink-0 text-[#044D3A]" /> Encrypted with AES-256.
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}