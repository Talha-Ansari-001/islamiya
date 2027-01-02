import { useState, useEffect, useRef } from 'react';
import { X, Loader2, Edit, ShieldCheck, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { updateStudent, getStudentAadhaar } from '../api';
import { toCalendarDate } from '../utils/date';

const STANDARDS = ['Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];
const STATUSES = ['Active', 'Promoted', 'Retained', 'Left'];

const REQUIRED = ['roll_no', 'first_name', 'last_name', 'contact_no', 'address_line'];
const AADHAAR_FIELDS = ['aadhaar', 'father_aadhaar', 'mother_aadhaar'];
const PHONE_FIELDS = ['contact_no', 'emergency_contact_no'];

const todayISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const SCHOOL_ID_FIELDS = ['last_school_udise_no', 'last_school_uid_no'];

const formatValue = (name, value) => {
  if (AADHAAR_FIELDS.includes(name)) {
    return value.replace(/\D/g, '').slice(0, 12).replace(/(\d{4})(?=\d)/g, '$1 ');
  }
  if (PHONE_FIELDS.includes(name)) {
    let digits = value.replace(/\D/g, '');
    if (digits.length > 10) digits = digits.replace(/^(91|0)/, '');
    return digits.slice(0, 10);
  }
  if (name === 'pincode') return value.replace(/\D/g, '').slice(0, 6);
  if (SCHOOL_ID_FIELDS.includes(name)) return value.replace(/\D/g, '').slice(0, 11);
  return value;
};

// Format rules apply only to values the user changed, so an older record
// (for example one with a landline number) can still be saved.
const validateForm = (form, initial) => {
  const errors = {};
  const changed = (key) => String(form[key]) !== String(initial[key]) && String(form[key]) !== '';
  REQUIRED.forEach((key) => {
    if (!String(form[key]).trim()) errors[key] = 'This field is required';
  });
  if (changed('roll_no') && !/^[1-9]\d*$/.test(form.roll_no)) errors.roll_no = 'Enter a whole number, 1 or more';
  if (changed('dob') && form.dob > todayISO()) errors.dob = 'Date of birth cannot be in the future';
  PHONE_FIELDS.forEach((key) => {
    if (changed(key) && form[key].length !== 10) errors[key] = 'Enter a 10-digit mobile number';
  });
  AADHAAR_FIELDS.forEach((key) => {
    if (changed(key) && form[key].replace(/\s/g, '').length !== 12) errors[key] = 'Must be exactly 12 digits';
  });
  SCHOOL_ID_FIELDS.forEach((key) => {
    if (form.is_transferred && form[key] && form[key].length !== 11) errors[key] = 'Must be exactly 11 digits';
  });
  if (changed('pincode') && form.pincode.length !== 6) errors.pincode = 'Enter a 6-digit PIN code';
  if (changed('guardian_email') && !/^\S+@\S+\.\S+$/.test(form.guardian_email)) errors.guardian_email = 'Enter a valid email address';
  return errors;
};

const controlClass = (invalid) =>
  `w-full h-10 rounded-lg border bg-white px-3 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition-colors focus:outline-none focus:ring-2 ${
    invalid
      ? 'border-[#DC2626] focus:ring-[#DC2626]/20'
      : 'border-[#CBD5E1] focus:border-[#044D3A] focus:ring-[#044D3A]/20'
  }`;

// Defined outside the modal so inputs keep focus between keystrokes.
function Field({ name, label, required, error, hint, className = '', children }) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label htmlFor={`edit-${name}`} className="text-xs font-medium text-[#334155]">
        {label}
        {required && <span className="text-[#DC2626]" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`edit-${name}-msg`} className="text-xs text-[#B91C1C]">{error}</p>
      ) : hint ? (
        <p id={`edit-${name}-msg`} className="text-xs text-[#64748B]">{hint}</p>
      ) : null}
    </div>
  );
}

function Section({ title, description, children }) {
  return (
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 sm:p-5">
      <h4 className="text-sm font-semibold text-[#0F172A]">{title}</h4>
      {description && <p className="mt-0.5 text-xs text-[#64748B]">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export default function EditStudentModal({ student, onClose, onSuccess, currentUser }) {
  const [initial] = useState(() => ({
    first_name: student.first_name || '',
    middle_name: student.middle_name || '',
    last_name: student.last_name || '',
    gender: student.gender || 'Male',
    dob: toCalendarDate(student.dob),
    blood_group: student.blood_group || '',
    aadhaar: '', father_aadhaar: '', mother_aadhaar: '', mother_name: student.mother_name || '',
    height_cm: student.height_cm ?? '', weight_kg: student.weight_kg ?? '',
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
    // Also ticked when details exist without the flag, so saving never clears them.
    is_transferred: Boolean(
      student.is_transferred || student.last_school_attended || student.last_school_std ||
      student.last_school_result || student.last_school_udise_no || student.last_school_uid_no
    ),
    last_school_attended: student.last_school_attended || '',
    last_school_std: student.last_school_std || '',
    last_school_result: student.last_school_result || '',
    last_school_udise_no: student.last_school_udise_no || '',
    last_school_uid_no: student.last_school_uid_no || '',
  }));
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [revealed, setRevealed] = useState(null);
  const [revealing, setRevealing] = useState(false);
  const [revealError, setRevealError] = useState('');

  const dialogRef = useRef(null);
  const changes = Object.keys(initial).filter((key) => String(form[key]) !== String(initial[key])).length;

  const requestClose = () => {
    if (saving) return;
    if (changes && !window.confirm('Discard your unsaved changes?')) return;
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') requestClose();
      if (e.key !== 'Tab') return;
      // Keep keyboard focus inside the dialog.
      const items = dialogRef.current.querySelectorAll('button:not(:disabled), input, select');
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.getElementById('edit-std')?.focus();
    return () => { document.body.style.overflow = previous; };
  }, []);

  async function handleReveal() {
    setRevealing(true);
    setRevealError('');
    try {
      setRevealed(await getStudentAadhaar(student.student_id));
    } catch (err) {
      setRevealError(err.response?.data?.error || 'Could not load Aadhaar numbers. Please try again.');
    } finally {
      setRevealing(false);
    }
  }

  const handleChange = (e) => {
    const { name } = e.target;
    const value = formatValue(name, e.target.value);
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setError('');
  };

  const bind = (name) => ({
    id: `edit-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: controlClass(fieldErrors[name]),
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': `edit-${name}-msg`,
    'aria-required': REQUIRED.includes(name),
  });

  const fieldProps = (name) => ({ name, error: fieldErrors[name], required: REQUIRED.includes(name) });

  // Keep a saved value selectable even if it is not in the standard list.
  const options = (list, name) =>
    (initial[name] && !list.includes(initial[name]) ? [initial[name], ...list] : list)
      .map((v) => <option key={v} value={v}>{v}</option>);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (saving || !changes) return;
    setError('');

    const errors = validateForm(form, initial);
    setFieldErrors(errors);
    const invalid = Object.keys(errors);
    if (invalid.length) {
      setError(invalid.length === 1 ? 'Please fix the highlighted field.' : `Please fix the ${invalid.length} highlighted fields.`);
      dialogRef.current.querySelector(invalid.map((key) => `[name="${key}"]`).join(','))?.focus();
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
      setError(err.response?.data?.message || err.response?.data?.error || 'Failed to update student record.');
    } finally {
      setSaving(false);
    }
  };

  const aadhaarInput = (name, label, masked) => {
    const current = revealed ? revealed[name] : masked;
    return (
      <Field {...fieldProps(name)} label={label} hint={`Current: ${current || 'Not recorded'}`}>
        <div className="relative">
          <input {...bind(name)} type={visible[name] ? 'text' : 'password'} inputMode="numeric" autoComplete="off" placeholder="Leave blank to keep" className={`${controlClass(fieldErrors[name])} pr-11`} />
          <button
            type="button"
            onClick={() => setVisible((v) => ({ ...v, [name]: !v[name] }))}
            aria-label={`${visible[name] ? 'Hide' : 'Show'} new ${label}`}
            className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#044D3A] cursor-pointer"
          >
            {visible[name] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>
      </Field>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-student-title"
        className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#044D3A] text-white">
              <Edit className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="edit-student-title" className="truncate text-base font-semibold text-[#044D3A] sm:text-lg">Edit: {student.student_name}</h3>
              <p className="truncate text-xs text-[#475569]">GR No: {student.gr_no}</p>
            </div>
          </div>
          <button type="button" onClick={requestClose} disabled={saving} aria-label="Close" className="shrink-0 rounded-lg p-2 text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#044D3A] disabled:opacity-40 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F8FAFC] p-3 sm:p-6">
            <Section title="Class & status">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
                <Field {...fieldProps('std')} label="Standard">
                  <select {...bind('std')}>{options(STANDARDS, 'std')}</select>
                </Field>
                <Field {...fieldProps('division')} label="Division">
                  <select {...bind('division')}>{options(DIVISIONS, 'division')}</select>
                </Field>
                <Field {...fieldProps('roll_no')} label="Roll No">
                  <input {...bind('roll_no')} type="number" min="1" inputMode="numeric" />
                </Field>
                <Field {...fieldProps('academic_year')} label="Academic Year">
                  <input {...bind('academic_year')} />
                </Field>
                <Field {...fieldProps('status')} label="Status">
                  <select {...bind('status')}>{options(STATUSES, 'status')}</select>
                </Field>
              </div>
            </Section>

            <Section title="Student details">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                <Field {...fieldProps('first_name')} label="First Name" className="sm:col-span-2">
                  <input {...bind('first_name')} />
                </Field>
                <Field {...fieldProps('middle_name')} label="Middle Name" className="sm:col-span-2">
                  <input {...bind('middle_name')} />
                </Field>
                <Field {...fieldProps('last_name')} label="Surname" className="sm:col-span-2">
                  <input {...bind('last_name')} />
                </Field>
                <Field {...fieldProps('mother_name')} label="Mother's Name" className="sm:col-span-6">
                  <input {...bind('mother_name')} />
                </Field>
                <Field {...fieldProps('dob')} label="Date of Birth" className="sm:col-span-2">
                  <input {...bind('dob')} type="date" max={todayISO()} />
                </Field>
                <Field {...fieldProps('gender')} label="Gender" className="sm:col-span-2">
                  <select {...bind('gender')}>{options(GENDERS, 'gender')}</select>
                </Field>
                <Field {...fieldProps('blood_group')} label="Blood Group" className="sm:col-span-2">
                  <select {...bind('blood_group')}>
                    <option value="">Not known</option>
                    {options(BLOOD_GROUPS, 'blood_group')}
                  </select>
                </Field>
                <Field {...fieldProps('height_cm')} label="Height (cm)" className="sm:col-span-3">
                  <input {...bind('height_cm')} type="number" min="0" step="0.1" placeholder="e.g. 105" />
                </Field>
                <Field {...fieldProps('weight_kg')} label="Weight (kg)" className="sm:col-span-3">
                  <input {...bind('weight_kg')} type="number" min="0" step="0.1" placeholder="e.g. 15" />
                </Field>
              </div>
            </Section>

            <Section title="Parent contact & address">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                <Field {...fieldProps('contact_no')} label="Contact No" className="sm:col-span-2">
                  <input {...bind('contact_no')} type="tel" />
                </Field>
                <Field {...fieldProps('emergency_contact_no')} label="Emergency Contact" className="sm:col-span-2">
                  <input {...bind('emergency_contact_no')} type="tel" />
                </Field>
                <Field {...fieldProps('guardian_email')} label="Guardian Email" className="sm:col-span-2">
                  <input {...bind('guardian_email')} type="email" />
                </Field>
                <Field {...fieldProps('address_line')} label="Residential Address" className="sm:col-span-6">
                  <input {...bind('address_line')} />
                </Field>
                <Field {...fieldProps('city')} label="City" className="sm:col-span-2">
                  <input {...bind('city')} />
                </Field>
                <Field {...fieldProps('state')} label="State" className="sm:col-span-2">
                  <input {...bind('state')} />
                </Field>
                <Field {...fieldProps('pincode')} label="PIN Code" className="sm:col-span-2">
                  <input {...bind('pincode')} inputMode="numeric" />
                </Field>
              </div>
            </Section>

            <Section title="Transferred student">
              <label className="flex w-fit items-center gap-2 text-sm text-[#0F172A] cursor-pointer">
                <input
                  type="checkbox"
                  name="is_transferred"
                  checked={form.is_transferred}
                  onChange={(e) => { const checked = e.target.checked; setForm((prev) => ({ ...prev, is_transferred: checked })); setError(''); }}
                  className="h-4 w-4 accent-[#044D3A]"
                />
                Student is transferring from another school
              </label>
              {form.is_transferred && (
                <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-6">
                  <Field {...fieldProps('last_school_attended')} label="Last School Attended" className="sm:col-span-6">
                    <input {...bind('last_school_attended')} maxLength={200} />
                  </Field>
                  <Field {...fieldProps('last_school_std')} label="Standard" className="sm:col-span-3">
                    <input {...bind('last_school_std')} maxLength={30} placeholder="e.g. 4th" />
                  </Field>
                  <Field {...fieldProps('last_school_result')} label="Result" className="sm:col-span-3">
                    <input {...bind('last_school_result')} maxLength={50} placeholder="e.g. Pass" />
                  </Field>
                  <Field {...fieldProps('last_school_udise_no')} label="Last School UDISE No" className="sm:col-span-3">
                    <input {...bind('last_school_udise_no')} inputMode="numeric" placeholder="11 digits" />
                  </Field>
                  <Field {...fieldProps('last_school_uid_no')} label="Last School UID No" className="sm:col-span-3">
                    <input {...bind('last_school_uid_no')} inputMode="numeric" placeholder="11 digits" />
                  </Field>
                </div>
              )}
            </Section>

            <Section
              title="Aadhaar numbers"
              description={<span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 shrink-0 text-[#044D3A]" /> Type a number only to replace it. It is encrypted with AES-256.</span>}
            >
              {currentUser?.role === 'admin' && (
                <button
                  type="button"
                  onClick={revealed ? () => setRevealed(null) : handleReveal}
                  disabled={revealing}
                  className="mb-4 flex items-center gap-1.5 rounded-lg border border-[#044D3A]/30 px-3 py-1.5 text-xs font-medium text-[#044D3A] hover:bg-[#ECFDF5] disabled:opacity-60 cursor-pointer"
                >
                  {revealing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {revealing ? 'Loading…' : revealed ? 'Hide current numbers' : 'Reveal current numbers'}
                </button>
              )}
              {revealError && <p role="alert" className="mb-3 text-xs text-[#B91C1C]">{revealError}</p>}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {aadhaarInput('aadhaar', "Student's Aadhaar", student.aadhaar_masked)}
                {aadhaarInput('father_aadhaar', "Father's Aadhaar", student.father_aadhaar_masked)}
                {aadhaarInput('mother_aadhaar', "Mother's Aadhaar", student.mother_aadhaar_masked)}
              </div>
            </Section>
          </div>

          <footer className="flex shrink-0 flex-col gap-3 border-t border-[#E2E8F0] bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div aria-live="polite" className="min-w-0 text-xs">
              {error ? (
                <p className="flex items-start gap-1.5 font-medium text-[#B91C1C]">
                  <AlertCircle className="mt-px w-4 h-4 shrink-0" /> {error}
                </p>
              ) : (
                <p className="text-[#475569]">{changes ? `${changes} unsaved ${changes === 1 ? 'change' : 'changes'}` : 'No changes yet'}</p>
              )}
            </div>
            <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
              <button type="button" onClick={requestClose} disabled={saving} className="h-10 rounded-lg border border-[#CBD5E1] px-5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving || !changes} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#044D3A] px-6 text-sm font-medium text-white shadow-sm hover:bg-[#033c2d] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:ring-offset-2 disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed">
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}