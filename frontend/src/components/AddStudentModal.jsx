import { useState, useRef, useCallback, useEffect } from 'react';
import {
  X, Loader2, ShieldCheck, UserPlus, Eye, EyeOff,
  UploadCloud, ImagePlus, Trash2, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { createStudent, uploadStudentPhoto, removeStudentPhoto } from '../api';

// ─────────────────────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────────────────────
const STANDARDS  = ['Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS  = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ACCEPTED_TYPES  = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ACCEPTED_LABEL  = '.jpg, .jpeg, .png, .webp';
const MAX_SIZE_BYTES  = 2 * 1024 * 1024; // 2 MB
const MAX_SIZE_LABEL  = '2 MB';

const initialForm = {
  gr_no: '', first_name: '', middle_name: '', last_name: '',
  gender: 'Male', dob: '', blood_group: '', aadhaar: '', father_aadhaar: '', mother_aadhaar: '',
  address_line: '', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
  contact_no: '', emergency_contact_no: '', guardian_email: '',
  academic_year: '2026-2027', std: '1st', division: 'A', roll_no: '',
};

// ─────────────────────────────────────────────────────────────────────────────
// Photo Upload State Shape
// ─────────────────────────────────────────────────────────────────────────────
const initialPhoto = {
  file      : null,    // File object (local, before upload)
  previewUrl: null,    // object URL for <img> preview
  uploading : false,   // currently uploading to server?
  progress  : 0,       // 0-100 upload progress
  uploaded  : false,   // successfully uploaded to server?
  filename  : null,    // server-side filename (e.g. "HMY-2026-009.jpg")
  serverUrl : null,    // relative URL returned by server
  error     : null,    // validation / upload error message
  isDragOver: false,   // drag-over state for drop zone styling
};

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function AddStudentModal({ academicYear = '2026-2027', onClose, onSuccess }) {
  const [form,   setForm]   = useState({ ...initialForm, academic_year: academicYear });
  const [photo,  setPhoto]  = useState({ ...initialPhoto });
  const [saving, setSaving] = useState(false);
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [showFatherAadhaar, setShowFatherAadhaar] = useState(false);
  const [showMotherAadhaar, setShowMotherAadhaar] = useState(false);
  const [error,  setError]  = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !photo.uploading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving, photo.uploading]);

  // ── Shared class helpers ───────────────────────────────────────────────────
  const inputClass =
    'border border-slate-300 rounded-xl px-3.5 py-2 text-xs sm:text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] bg-white transition';
  const labelClass = 'text-xs font-semibold text-slate-600 mb-1';

  // ── Form field change ──────────────────────────────────────────────────────
  
  const handleAadhaarChange = (e) => {
    let val = e.target.value.replace(/[^0-9]/g, '');
    let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    if (formatted.length > 14) formatted = formatted.substring(0, 14);
    setForm((prev) => ({ ...prev, [e.target.name]: formatted }));
  };

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  // ── Photo validation (client-side) ────────────────────────────────────────
  const validateFile = (file) => {
    if (!ACCEPTED_TYPES.has(file.type)) {
      return `Invalid file type "${file.type}". Only ${ACCEPTED_LABEL} are allowed.`;
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File is too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Maximum is ${MAX_SIZE_LABEL}.`;
    }
    return null;
  };

  // ── Process a selected/dropped file (preview only, no upload yet) ──────────
  const processFile = useCallback((file) => {
    // Revoke any previous object URL to avoid memory leaks
    setPhoto((prev) => {
      if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return prev;
    });

    const validationError = validateFile(file);
    if (validationError) {
      setPhoto((prev) => ({
        ...prev,
        file: null, previewUrl: null,
        uploaded: false, uploading: false,
        filename: null, serverUrl: null,
        error: validationError,
      }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhoto((prev) => ({
      ...prev,
      file, previewUrl,
      uploaded: false, uploading: false,
      progress: 0, filename: null, serverUrl: null,
      error: null,
    }));
  }, []);

  // ── File input change ──────────────────────────────────────────────────────
  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    // Reset so the same file can be selected again
    e.target.value = '';
  };

  // ── Drag-and-drop handlers ─────────────────────────────────────────────────
  const handleDragOver  = (e) => { e.preventDefault(); setPhoto((p) => ({ ...p, isDragOver: true  })); };
  const handleDragLeave = ()  =>                        setPhoto((p) => ({ ...p, isDragOver: false }));
  const handleDrop      = (e) => {
    e.preventDefault();
    setPhoto((p) => ({ ...p, isDragOver: false }));
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  // ── Upload to server (triggered on form submit, not on file pick) ──────────
  const uploadPhotoToServer = async (grNo) => {
    if (!photo.file) return null; // No photo chosen — optional

    setPhoto((p) => ({ ...p, uploading: true, progress: 0, error: null }));
    try {
      const result = await uploadStudentPhoto(
        photo.file,
        grNo,
        (pct) => setPhoto((p) => ({ ...p, progress: pct }))
      );
      setPhoto((p) => ({
        ...p,
        uploading : false,
        uploaded  : true,
        progress  : 100,
        filename  : result.filename,
        serverUrl : result.url,
      }));
      return result.filename;
    } catch (uploadErr) {
      const msg =
        uploadErr.response?.data?.error ||
        'Photo upload failed. Please try again or skip the photo.';
      setPhoto((p) => ({ ...p, uploading: false, progress: 0, error: msg }));
      throw new Error(msg);
    }
  };

  // ── Remove / change photo ──────────────────────────────────────────────────
  const handleRemovePhoto = () => {
    if (photo.filename) removeStudentPhoto(photo.filename);
    if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    setPhoto({ ...initialPhoto });
  };

  // ── Form submit ────────────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // Required field validation
    if (
      !form.gr_no || !form.first_name || !form.last_name ||
      !form.dob || !form.contact_no || !form.address_line || !form.roll_no
    ) {
      setError('Please fill in all required fields indicated with *.');
      return;
    }

    // Issues 2 & 3 Fix: Validation errors clear photo.file in processFile; upload errors are retryable
    setSaving(true);
    try {
      // Step 1: Upload photo (if a file was selected)
      let resolvedFilename = null;
      if (photo.file && !photo.uploaded) {
        resolvedFilename = await uploadPhotoToServer(form.gr_no.trim());
      } else if (photo.uploaded) {
        resolvedFilename = photo.filename;
      }

      // Step 2: Save student record with resolved filename
      await createStudent({
        ...form,
        roll_no      : parseInt(form.roll_no, 10),
        photo_filename: resolvedFilename || null,
      });

      onSuccess();
    } catch (err) {
      if (!photo.error) {
        const msg =
          err.response?.data?.message ||
          err.response?.data?.error ||
          err.message ||
          'Failed to save student admission.';
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div role="dialog" aria-modal="true" aria-labelledby="add-student-title" className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-4 sm:my-6 animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">

        {/* ── Header - Sticky ──────────────────────────────────────────────── */}
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-6 py-4 sm:py-5 border-b border-slate-200/80 bg-[#EAF8F4] shrink-0 shadow-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shadow-xs shrink-0">
              <UserPlus className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 id="add-student-title" className="text-base sm:text-lg font-bold text-[#044D3A] truncate">
                New Student Admission &amp; Enrollment
              </h3>
              <p className="text-[11px] sm:text-xs text-slate-500 truncate sm:whitespace-normal">
                H.M.Y. Matru English School • Academic Session {form.academic_year}
              </p>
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
            <div className="flex items-start gap-2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-xs font-medium">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {/* ── 1. Class & Academic Allocation ──────────────────────────────── */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              1. Class &amp; Academic Allocation
            </legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-200/80">
              <div className="flex flex-col">
                <label htmlFor="add-std" className={labelClass}>Standard *</label>
                <select id="add-std" name="std" value={form.std} onChange={handleChange} className={inputClass}>
                  {STANDARDS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-division" className={labelClass}>Division *</label>
                <select id="add-division" name="division" value={form.division} onChange={handleChange} className={inputClass}>
                  {DIVISIONS.map((d) => <option key={d} value={d}>Division {d}</option>)}
                </select>
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-roll-no" className={labelClass}>Roll No *</label>
                <input
                  id="add-roll-no" type="number" name="roll_no" value={form.roll_no}
                  onChange={handleChange} min="1" placeholder="e.g. 1"
                  className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-academic-year" className={labelClass}>Academic Year</label>
                <input
                  id="add-academic-year" name="academic_year" value={form.academic_year}
                  onChange={handleChange} className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* ── 2. Student Master Details ────────────────────────────────────── */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              2. Student Master Details
            </legend>

            {/* Photo Upload + Name/Identity grid side by side */}
            <div className="flex flex-col sm:flex-row gap-4">

              {/* ── Photo Upload Component ────────────────────────────────── */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                <span className={labelClass}>Student Photo</span>

                {photo.previewUrl ? (
                  /* ── Preview State ─────────────────────────────────────── */
                  <div className="relative group">
                    <img
                      src={photo.previewUrl}
                      alt="Student preview"
                      className="w-20 h-20 rounded-2xl object-cover border-2 border-[#044D3A]/30 shadow-sm"
                    />

                    {/* Upload progress overlay */}
                    {photo.uploading && (
                      <div className="absolute inset-0 rounded-2xl bg-black/50 flex flex-col items-center justify-center gap-1">
                        <Loader2 className="w-5 h-5 text-white animate-spin" />
                        <span className="text-white text-[10px] font-bold">{photo.progress}%</span>
                      </div>
                    )}

                    {/* Uploaded tick */}
                    {photo.uploaded && !photo.uploading && (
                      <div className="absolute -top-1.5 -right-1.5 bg-emerald-500 rounded-full p-0.5 shadow">
                        <CheckCircle2 className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}

                    {/* Remove / Change buttons (visible on hover) */}
                    {!photo.uploading && (
                      <div className="absolute inset-0 rounded-2xl bg-black/60 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          title="Change photo"
                          onClick={() => fileInputRef.current?.click()}
                          className="p-1.5 bg-white/20 hover:bg-white/40 rounded-lg transition"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-white" />
                        </button>
                        <button
                          type="button"
                          title="Remove photo"
                          onClick={handleRemovePhoto}
                          className="p-1.5 bg-red-500/70 hover:bg-red-500 rounded-lg transition"
                        >
                          <Trash2 className="w-3.5 h-3.5 text-white" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ── Drop Zone ─────────────────────────────────────────── */
                  <div
                    role="button"
                    tabIndex={0}
                    aria-label="Upload student photo"
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={(e) => e.key === 'Enter' && fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={[
                      'w-20 h-20 rounded-2xl border-2 border-dashed flex flex-col items-center justify-center gap-1',
                      'cursor-pointer transition select-none',
                      photo.isDragOver
                        ? 'border-[#044D3A] bg-[#EAF8F4] scale-105'
                        : photo.error
                          ? 'border-red-400 bg-red-50'
                          : 'border-slate-300 bg-slate-50 hover:border-[#044D3A] hover:bg-[#EAF8F4]',
                    ].join(' ')}
                  >
                    <UploadCloud className={`w-6 h-6 ${photo.error ? 'text-red-400' : 'text-slate-400'}`} />
                    <span className="text-[9px] text-slate-400 font-medium text-center leading-tight px-1">
                      Click or<br />Drop photo
                    </span>
                  </div>
                )}

                {/* File type / size hint */}
                <p className="text-[10px] text-slate-400 text-center leading-tight w-20">
                  {ACCEPTED_LABEL}<br />max {MAX_SIZE_LABEL}
                </p>

                {/* Photo validation / upload error */}
                {photo.error && (
                  <p className="text-[10px] text-red-600 font-medium text-center leading-tight w-24 -mt-1">
                    {photo.error}
                  </p>
                )}

                {/* Success label */}
                {photo.uploaded && !photo.error && (
                  <p className="text-[10px] text-emerald-600 font-semibold text-center leading-tight w-24 -mt-1">
                    ✓ Saved as<br />{photo.filename}
                  </p>
                )}

                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/jpg,image/png,image/webp"
                  onChange={handleFileInput}
                  className="hidden"
                />
              </div>

              {/* ── Name / Identity Fields ────────────────────────────────── */}
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col sm:col-span-2">
                  <label htmlFor="add-gr-no" className={labelClass}>General Register (GR) No *</label>
                  <input
                    id="add-gr-no" name="gr_no" value={form.gr_no} onChange={handleChange}
                    placeholder="e.g. HMY-2026-009" className={inputClass}
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-first-name" className={labelClass}>First Name *</label>
                  <input
                    id="add-first-name" name="first_name" value={form.first_name} onChange={handleChange}
                    placeholder="Given name" className={inputClass}
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-middle-name" className={labelClass}>Middle Name</label>
                  <input
                    id="add-middle-name" name="middle_name" value={form.middle_name} onChange={handleChange}
                    placeholder="Father's name" className={inputClass}
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-last-name" className={labelClass}>Last Name / Surname *</label>
                  <input
                    id="add-last-name" name="last_name" value={form.last_name} onChange={handleChange}
                    placeholder="Family name" className={inputClass}
                  />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-gender" className={labelClass}>Gender *</label>
                  <select id="add-gender" name="gender" value={form.gender} onChange={handleChange} className={inputClass}>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-dob" className={labelClass}>Date of Birth *</label>
                  <input id="add-dob" type="date" name="dob" value={form.dob} onChange={handleChange} className={inputClass} />
                </div>
                <div className="flex flex-col sm:col-span-2">
                  <label htmlFor="add-blood-group" className={labelClass}>Blood Group</label>
                  <select id="add-blood-group" name="blood_group" value={form.blood_group} onChange={handleChange} className={inputClass}>
                    <option value="">Select (Optional)</option>
                    {BLOOD_GROUPS.map((bg) => <option key={bg} value={bg}>{bg}</option>)}
                  </select>
                </div>
              </div>
            </div>
          </fieldset>

          {/* ── Identity & Parent Aadhaar Compliance (Issue 1 Fix) ──────────── */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-[#EAF8F4] to-emerald-50/50 border border-[#044D3A]/20 space-y-4">
            <div className="flex items-center gap-2 text-[#044D3A]">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <div>
                <label className="text-xs font-bold uppercase tracking-wider block">
                  Identity Protection (AES-256 Encrypted on Storage)
                </label>
                <p className="text-[11px] text-slate-500 font-normal">
                  Identity records are encrypted with AES-256-CBC and binary initialization vectors before database commit.
                </p>
              </div>
            </div>
            
            {/* Student Aadhaar */}
            <div className="flex flex-col">
              <label htmlFor="add-aadhaar" className={labelClass}>Student's Identity Number</label>
              <div className="relative">
                <input
                  id="add-aadhaar" type={showAadhaar ? "text" : "password"}
                  name="aadhaar" value={form.aadhaar} onChange={handleAadhaarChange}
                  placeholder="Enter 12-digit number (e.g. 1234 5678 9012)"
                  maxLength={14} className={inputClass + ' pr-10'}
                />
                <button type="button" onClick={() => setShowAadhaar(!showAadhaar)} className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer">
                  {showAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                </button>
              </div>
            </div>

            {/* Parent Identity Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#044D3A]/10">
              <div className="flex flex-col">
                <label htmlFor="add-father-aadhaar" className={labelClass}>Father's Identity Number</label>
                <div className="relative">
                  <input
                    id="add-father-aadhaar" type={showFatherAadhaar ? "text" : "password"}
                    name="father_aadhaar"
                    value={form.father_aadhaar}
                    onChange={handleAadhaarChange}
                    placeholder="Enter 12-digit number"
                    maxLength={14}
                    className={inputClass + ' pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowFatherAadhaar(!showFatherAadhaar)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showFatherAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-mother-aadhaar" className={labelClass}>Mother's Identity Number</label>
                <div className="relative">
                  <input
                    id="add-mother-aadhaar" type={showMotherAadhaar ? "text" : "password"}
                    name="mother_aadhaar"
                    value={form.mother_aadhaar}
                    onChange={handleAadhaarChange}
                    placeholder="Enter 12-digit number"
                    maxLength={14}
                    className={inputClass + ' pr-10'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowMotherAadhaar(!showMotherAadhaar)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showMotherAadhaar ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* ── 3. Residence & Parent Contact ────────────────────────────────── */}
          <fieldset>
            <legend className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              3. Residence &amp; Parent Contact
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col sm:col-span-2">
                <label htmlFor="add-address-line" className={labelClass}>Residential Address *</label>
                <input
                  id="add-address-line" name="address_line" value={form.address_line} onChange={handleChange}
                  placeholder="House/Building, Mohalla, Area" className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-city" className={labelClass}>City</label>
                <input id="add-city" name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-contact-no" className={labelClass}>Contact No *</label>
                <input
                  id="add-contact-no" name="contact_no" value={form.contact_no} onChange={handleChange}
                  placeholder="Primary parent mobile" className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-emergency-contact-no" className={labelClass}>Emergency Contact</label>
                <input
                  id="add-emergency-contact-no" name="emergency_contact_no" value={form.emergency_contact_no} onChange={handleChange}
                  placeholder="Secondary phone" className={inputClass}
                />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-guardian-email" className={labelClass}>Guardian Email</label>
                <input
                  id="add-guardian-email" type="email" name="guardian_email" value={form.guardian_email} onChange={handleChange}
                  placeholder="parent@example.com" className={inputClass}
                />
              </div>
            </div>
          </fieldset>

          {/* ── Form Actions ─────────────────────────────────────────────────── */}
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-slate-200/80 shrink-0">
            <button
              type="button" onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 border border-slate-300 text-slate-700 font-bold rounded-xl hover:bg-slate-50 hover:shadow-xs focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 cursor-pointer text-xs sm:text-sm text-center"
            >
              Cancel
            </button>
            <button
              type="submit" disabled={saving || photo.uploading}
              className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-bold rounded-xl hover:bg-[#033c2d] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-all duration-200 shadow-xs disabled:opacity-60 cursor-pointer text-xs sm:text-sm text-center"
            >
              {(saving || photo.uploading) && <Loader2 className="w-4 h-4 animate-spin" />}
              {photo.uploading
                ? `Uploading Photo… ${photo.progress}%`
                : saving
                  ? 'Creating Admission…'
                  : 'Confirm & Save Admission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}