import { useState, useRef, useEffect } from 'react';
import {
  X, Loader2, ShieldCheck, UserPlus, Eye, EyeOff,
  UploadCloud, ImagePlus, Trash2, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { createStudent, uploadStudentPhoto, removeStudentPhoto } from '../api';

const STANDARDS = ['Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_SIZE_BYTES = 2 * 1024 * 1024;

const initialForm = {
  gr_no: '', first_name: '', middle_name: '', last_name: '',
  gender: 'Male', dob: '', blood_group: '', aadhaar: '', father_aadhaar: '', mother_aadhaar: '', mother_name: '',
  height_cm: '', weight_kg: '',
  address_line: '', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
  contact_no: '', emergency_contact_no: '', guardian_email: '',
  academic_year: '2026-2027', std: '1st', division: 'A', roll_no: '',
  is_transferred: false, last_school_attended: '', last_school_std: '', last_school_result: '',
  last_school_udise_no: '', last_school_uid_no: '',
};

const initialPhoto = {
  file: null, previewUrl: null, uploading: false, progress: 0,
  uploaded: false, filename: null, error: null,
};

// Order matches the order on screen, so the first error is the topmost one.
const REQUIRED = ['roll_no', 'gr_no', 'first_name', 'last_name', 'dob', 'address_line', 'contact_no'];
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

const validateForm = (form) => {
  const errors = {};
  REQUIRED.forEach((key) => {
    if (!String(form[key]).trim()) errors[key] = 'This field is required';
  });
  if (form.roll_no && !/^[1-9]\d*$/.test(form.roll_no)) errors.roll_no = 'Enter a whole number, 1 or more';
  if (form.dob && form.dob > todayISO()) errors.dob = 'Date of birth cannot be in the future';
  PHONE_FIELDS.forEach((key) => {
    if (form[key] && form[key].length !== 10) errors[key] = 'Enter a 10-digit mobile number';
  });
  AADHAAR_FIELDS.forEach((key) => {
    if (form[key] && form[key].replace(/\s/g, '').length !== 12) errors[key] = 'Must be exactly 12 digits';
  });
  SCHOOL_ID_FIELDS.forEach((key) => {
    if (form.is_transferred && form[key] && form[key].length !== 11) errors[key] = 'Must be exactly 11 digits';
  });
  if (form.pincode && form.pincode.length !== 6) errors.pincode = 'Enter a 6-digit PIN code';
  if (form.guardian_email && !/^\S+@\S+\.\S+$/.test(form.guardian_email)) errors.guardian_email = 'Enter a valid email address';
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
      <label htmlFor={`add-${name}`} className="text-xs font-medium text-[#334155]">
        {label}
        {required && <span className="text-[#DC2626]" aria-hidden="true"> *</span>}
      </label>
      {children}
      {error ? (
        <p id={`add-${name}-msg`} className="text-xs text-[#B91C1C]">{error}</p>
      ) : hint ? (
        <p id={`add-${name}-msg`} className="text-xs text-[#64748B]">{hint}</p>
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

export default function AddStudentModal({ academicYear = '2026-2027', onClose, onSuccess }) {
  const [form, setForm] = useState({ ...initialForm, academic_year: academicYear });
  const [photo, setPhoto] = useState(initialPhoto);
  const [dragOver, setDragOver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [visible, setVisible] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);

  const fileInputRef = useRef(null);
  const dialogRef = useRef(null);
  const busy = saving || photo.uploading;
  const filled = REQUIRED.filter((key) => String(form[key]).trim()).length;

  const requestClose = () => {
    if (busy) return;
    if (dirty && !window.confirm('Discard this admission? The details you entered will be lost.')) return;
    if (photo.filename) removeStudentPhoto(photo.filename);
    onClose();
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') requestClose();
      if (e.key !== 'Tab') return;
      // Keep keyboard focus inside the dialog.
      const items = dialogRef.current.querySelectorAll('button:not(:disabled), input:not([type="file"]), select');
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
    document.getElementById('add-roll_no')?.focus();
    return () => { document.body.style.overflow = previous; };
  }, []);

  useEffect(() => () => {
    if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
  }, [photo.previewUrl]);

  const handleChange = (e) => {
    const { name } = e.target;
    const value = formatValue(name, e.target.value);
    setForm((prev) => ({ ...prev, [name]: value }));
    setFieldErrors((prev) => ({ ...prev, [name]: undefined }));
    setDirty(true);
  };

  const bind = (name) => ({
    id: `add-${name}`,
    name,
    value: form[name],
    onChange: handleChange,
    className: controlClass(fieldErrors[name]),
    'aria-invalid': Boolean(fieldErrors[name]),
    'aria-describedby': `add-${name}-msg`,
    'aria-required': REQUIRED.includes(name),
  });

  const fieldProps = (name) => ({ name, error: fieldErrors[name], required: REQUIRED.includes(name) });

  const processFile = (file) => {
    if (!file || busy) return;
    let problem = null;
    if (!ACCEPTED_TYPES.has(file.type)) problem = 'Use a JPG, PNG or WEBP image.';
    else if (file.size > MAX_SIZE_BYTES) problem = `Photo is ${(file.size / 1024 / 1024).toFixed(2)} MB. The limit is 2 MB.`;

    // A rejected file leaves the current photo as it is.
    if (problem) {
      setPhoto((prev) => ({ ...prev, error: problem }));
      return;
    }
    if (photo.filename) removeStudentPhoto(photo.filename);
    setPhoto({ ...initialPhoto, file, previewUrl: URL.createObjectURL(file) });
    setDirty(true);
  };

  const handleRemovePhoto = () => {
    if (photo.filename) removeStudentPhoto(photo.filename);
    setPhoto(initialPhoto);
  };

  const uploadPhotoToServer = async (grNo) => {
    setPhoto((p) => ({ ...p, uploading: true, progress: 0, error: null }));
    try {
      const result = await uploadStudentPhoto(
        photo.file,
        grNo,
        (pct) => setPhoto((p) => ({ ...p, progress: pct }))
      );
      setPhoto((p) => ({ ...p, uploading: false, uploaded: true, progress: 100, filename: result.filename }));
      return result.filename;
    } catch (uploadErr) {
      const msg = uploadErr.response?.data?.error || 'Photo upload failed. Try again, or remove the photo and save without it.';
      setPhoto((p) => ({ ...p, uploading: false, progress: 0, error: msg }));
      throw new Error(msg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError('');

    const errors = validateForm(form);
    setFieldErrors(errors);
    const invalid = Object.keys(errors);
    if (invalid.length) {
      setError(invalid.length === 1 ? 'Please fix the highlighted field.' : `Please fix the ${invalid.length} highlighted fields.`);
      // Focus the topmost invalid control as it appears in the DOM.
      const selector = invalid.map((key) => `[name="${key}"]`).join(',');
      dialogRef.current.querySelector(selector)?.focus();
      return;
    }

    setSaving(true);
    try {
      let filename = photo.uploaded ? photo.filename : null;
      if (photo.file && !photo.uploaded) {
        filename = await uploadPhotoToServer(form.gr_no.trim());
      }

      const trimmed = Object.fromEntries(Object.entries(form).map(([k, v]) => [k, typeof v === 'string' ? v.trim() : v]));
      await createStudent({
        ...trimmed,
        roll_no: parseInt(form.roll_no, 10),
        photo_filename: filename || null,
      });

      onSuccess();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to save student admission.');
    } finally {
      setSaving(false);
    }
  };

  const aadhaarInput = (name, label, className) => (
    <Field {...fieldProps(name)} label={label} className={className}>
      <div className="relative">
        <input {...bind(name)} type={visible[name] ? 'text' : 'password'} inputMode="numeric" autoComplete="off" placeholder="1234 5678 9012" className={`${controlClass(fieldErrors[name])} pr-11`} />
        <button
          type="button"
          onClick={() => setVisible((v) => ({ ...v, [name]: !v[name] }))}
          aria-label={`${visible[name] ? 'Hide' : 'Show'} ${label}`}
          className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-md text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#044D3A] cursor-pointer"
        >
          {visible[name] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </Field>
  );

  const smallButton = 'flex items-center gap-1.5 rounded-md border border-[#CBD5E1] px-2.5 py-1.5 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm sm:p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-student-title"
        className="flex h-full w-full max-w-5xl flex-col overflow-hidden bg-white shadow-xl sm:h-auto sm:max-h-[92vh] sm:rounded-2xl"
      >
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#044D3A] text-white">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="add-student-title" className="text-base font-semibold text-[#044D3A] sm:text-lg">New Student Admission</h3>
              <p className="truncate text-xs text-[#475569]">H.M.Y. Matru English School • Session {form.academic_year}</p>
            </div>
          </div>
          <button type="button" onClick={requestClose} disabled={busy} aria-label="Close" className="shrink-0 rounded-lg p-2 text-[#475569] hover:bg-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#044D3A] disabled:opacity-40 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          <div className="flex-1 space-y-4 overflow-y-auto bg-[#F8FAFC] p-3 sm:p-6">
            <Section title="Class allocation">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Field {...fieldProps('std')} label="Standard">
                  <select {...bind('std')}>{STANDARDS.map((s) => <option key={s} value={s}>{s}</option>)}</select>
                </Field>
                <Field {...fieldProps('division')} label="Division">
                  <select {...bind('division')}>{DIVISIONS.map((d) => <option key={d} value={d}>Division {d}</option>)}</select>
                </Field>
                <Field {...fieldProps('roll_no')} label="Roll No">
                  <input {...bind('roll_no')} type="number" min="1" inputMode="numeric" placeholder="e.g. 1" />
                </Field>
                <Field {...fieldProps('academic_year')} label="Academic Year">
                  <input {...bind('academic_year')} />
                </Field>
              </div>
            </Section>

            <Section title="Student details" description="Enter names as they should appear on school records.">
              <div className="flex flex-col gap-5 md:flex-row">
                <div className="flex shrink-0 flex-col items-center gap-2 md:w-36">
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={photo.previewUrl ? 'Change student photo' : 'Upload student photo'}
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => { e.preventDefault(); setDragOver(false); processFile(e.dataTransfer.files?.[0]); }}
                    className={`relative flex h-36 w-32 flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border-2 border-dashed transition-colors focus:outline-none focus:ring-2 focus:ring-[#044D3A] cursor-pointer ${
                      dragOver ? 'border-[#044D3A] bg-[#ECFDF5]' : 'border-[#CBD5E1] bg-[#F8FAFC] hover:border-[#044D3A] hover:bg-[#ECFDF5]'
                    }`}
                  >
                    {photo.previewUrl ? (
                      <img src={photo.previewUrl} alt="Student preview" className="h-full w-full object-cover" />
                    ) : (
                      <>
                        <UploadCloud className="w-7 h-7 text-[#64748B]" />
                        <span className="px-2 text-center text-xs font-medium text-[#334155]">Click or drop photo</span>
                      </>
                    )}
                    {photo.uploading && (
                      <span className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/60 text-white">
                        <Loader2 className="w-5 h-5 animate-spin" />
                        <span className="text-xs font-semibold">{photo.progress}%</span>
                      </span>
                    )}
                    {photo.uploaded && <CheckCircle2 className="absolute right-1.5 top-1.5 w-5 h-5 rounded-full bg-white text-[#044D3A]" />}
                  </button>

                  {photo.previewUrl ? (
                    <div className="flex gap-2">
                      <button type="button" disabled={busy} onClick={() => fileInputRef.current?.click()} className={smallButton}>
                        <ImagePlus className="w-3.5 h-3.5" /> Change
                      </button>
                      <button type="button" disabled={busy} onClick={handleRemovePhoto} aria-label="Remove photo" className={smallButton}>
                        <Trash2 className="w-3.5 h-3.5 text-[#B91C1C]" />
                      </button>
                    </div>
                  ) : (
                    <p className="text-center text-xs text-[#64748B]">JPG, PNG or WEBP<br />up to 2 MB</p>
                  )}
                  {photo.error && <p role="alert" className="text-center text-xs text-[#B91C1C]">{photo.error}</p>}
                  <input
                    ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden"
                    onChange={(e) => { processFile(e.target.files?.[0]); e.target.value = ''; }}
                  />
                </div>

                <div className="grid flex-1 grid-cols-1 content-start gap-4 sm:grid-cols-6">
                  <Field {...fieldProps('gr_no')} label="General Register (GR) No" className="sm:col-span-6">
                    <input {...bind('gr_no')} placeholder="e.g. HMY-2026-009" />
                  </Field>
                  <Field {...fieldProps('first_name')} label="First Name" className="sm:col-span-2">
                    <input {...bind('first_name')} placeholder="Student's name" />
                  </Field>
                  <Field {...fieldProps('middle_name')} label="Middle Name" hint="Father's name" className="sm:col-span-2">
                    <input {...bind('middle_name')} />
                  </Field>
                  <Field {...fieldProps('last_name')} label="Surname" className="sm:col-span-2">
                    <input {...bind('last_name')} placeholder="Family name" />
                  </Field>
                  <Field {...fieldProps('mother_name')} label="Mother's Name" className="sm:col-span-2">
                    <input {...bind('mother_name')} />
                  </Field>
                  <Field {...fieldProps('dob')} label="Date of Birth" className="sm:col-span-2">
                    <input {...bind('dob')} type="date" max={todayISO()} />
                  </Field>
                  <Field {...fieldProps('gender')} label="Gender" className="sm:col-span-2">
                    <select {...bind('gender')}>{GENDERS.map((g) => <option key={g} value={g}>{g}</option>)}</select>
                  </Field>
                  <Field {...fieldProps('blood_group')} label="Blood Group" className="sm:col-span-2">
                    <select {...bind('blood_group')}>
                      <option value="">Not known</option>
                      {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                    </select>
                  </Field>
                  <Field {...fieldProps('height_cm')} label="Height (cm)" className="sm:col-span-2">
                    <input {...bind('height_cm')} type="number" min="0" step="0.1" placeholder="e.g. 105" />
                  </Field>
                  <Field {...fieldProps('weight_kg')} label="Weight (kg)" className="sm:col-span-2">
                    <input {...bind('weight_kg')} type="number" min="0" step="0.1" placeholder="e.g. 15" />
                  </Field>
                </div>
              </div>
            </Section>

            <Section title="Parent contact & address">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
                <Field {...fieldProps('contact_no')} label="Contact No" className="sm:col-span-2">
                  <input {...bind('contact_no')} type="tel" inputMode="numeric" placeholder="10-digit parent mobile" />
                </Field>
                <Field {...fieldProps('emergency_contact_no')} label="Emergency Contact" className="sm:col-span-2">
                  <input {...bind('emergency_contact_no')} type="tel" inputMode="numeric" placeholder="10-digit mobile" />
                </Field>
                <Field {...fieldProps('guardian_email')} label="Guardian Email" className="sm:col-span-2">
                  <input {...bind('guardian_email')} type="email" placeholder="parent@example.com" />
                </Field>
                <Field {...fieldProps('address_line')} label="Residential Address" className="sm:col-span-6">
                  <input {...bind('address_line')} placeholder="House/Building, Mohalla, Area" />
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
                  onChange={(e) => { const checked = e.target.checked; setForm((prev) => ({ ...prev, is_transferred: checked })); setDirty(true); }}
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
              title="Identity numbers (optional)"
              description={<span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 shrink-0 text-[#044D3A]" /> Encrypted with AES-256 before being stored.</span>}
            >
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {aadhaarInput('aadhaar', "Student's Aadhaar")}
                {aadhaarInput('father_aadhaar', "Father's Aadhaar")}
                {aadhaarInput('mother_aadhaar', "Mother's Aadhaar")}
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
                <p className="text-[#475569]">{filled} of {REQUIRED.length} required fields filled</p>
              )}
            </div>
            <div className="flex shrink-0 flex-col-reverse gap-2 sm:flex-row">
              <button type="button" onClick={requestClose} disabled={busy} className="h-10 rounded-lg border border-[#CBD5E1] px-5 text-sm font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={busy} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-[#044D3A] px-6 text-sm font-medium text-white shadow-sm hover:bg-[#033c2d] focus:outline-none focus:ring-2 focus:ring-[#044D3A] focus:ring-offset-2 disabled:opacity-60 cursor-pointer">
                {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                {photo.uploading ? `Uploading photo… ${photo.progress}%` : saving ? 'Saving…' : 'Save Admission'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}