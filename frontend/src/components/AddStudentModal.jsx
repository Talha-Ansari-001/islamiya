import { useState, useRef, useCallback, useEffect } from 'react';
import {
  X, Loader2, ShieldCheck, UserPlus, Eye, EyeOff,
  UploadCloud, ImagePlus, Trash2, CheckCircle2, AlertCircle,
} from 'lucide-react';
import { createStudent, uploadStudentPhoto, removeStudentPhoto } from '../api';

const STANDARDS = ['Jr. KG', 'Sr. KG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'];
const DIVISIONS = ['A', 'B', 'C', 'D'];
const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const ACCEPTED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const ACCEPTED_LABEL = '.jpg, .jpeg, .png, .webp';
const MAX_SIZE_BYTES = 2 * 1024 * 1024;
const MAX_SIZE_LABEL = '2 MB';

const initialForm = {
  gr_no: '', first_name: '', middle_name: '', last_name: '',
  gender: 'Male', dob: '', blood_group: '', aadhaar: '', father_aadhaar: '', mother_aadhaar: '', mother_name: '',
  height_cm: '', weight_kg: '',
  address_line: '', city: 'Bhiwandi', state: 'Maharashtra', pincode: '421302',
  contact_no: '', emergency_contact_no: '', guardian_email: '',
  academic_year: '2026-2027', std: '1st', division: 'A', roll_no: '',
};

const initialPhoto = {
  file: null, previewUrl: null, uploading: false, progress: 0,
  uploaded: false, filename: null, serverUrl: null, error: null, isDragOver: false,
};

export default function AddStudentModal({ academicYear = '2026-2027', onClose, onSuccess }) {
  const [form, setForm] = useState({ ...initialForm, academic_year: academicYear });
  const [photo, setPhoto] = useState({ ...initialPhoto });
  const [saving, setSaving] = useState(false);
  const [showAadhaar, setShowAadhaar] = useState(false);
  const [showFatherAadhaar, setShowFatherAadhaar] = useState(false);
  const [showMotherAadhaar, setShowMotherAadhaar] = useState(false);
  const [error, setError] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !saving && !photo.uploading) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, saving, photo.uploading]);

  const inputClass =
    'border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] sm:text-xs w-full focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] bg-white transition-colors';
  const labelClass = 'text-[10px] font-medium text-[#475569] mb-1';

  const handleAadhaarChange = (e) => {
    let val = e.target.value.replace(/[^0-9]/g, '');
    let formatted = val.match(/.{1,4}/g)?.join(' ') || val;
    if (formatted.length > 14) formatted = formatted.substring(0, 14);
    setForm((prev) => ({ ...prev, [e.target.name]: formatted }));
  };

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const validateFile = (file) => {
    if (!ACCEPTED_TYPES.has(file.type)) {
      return `Invalid file type "${file.type}". Only ${ACCEPTED_LABEL} are allowed.`;
    }
    if (file.size > MAX_SIZE_BYTES) {
      return `File is too large (${(file.size / 1024 / 1024).toFixed(2)} MB). Maximum is ${MAX_SIZE_LABEL}.`;
    }
    return null;
  };

  const processFile = useCallback((file) => {
    setPhoto((prev) => {
      if (prev.previewUrl) URL.revokeObjectURL(prev.previewUrl);
      return prev;
    });

    const validationError = validateFile(file);
    if (validationError) {
      setPhoto((prev) => ({ ...prev, file: null, previewUrl: null, uploaded: false, uploading: false, filename: null, serverUrl: null, error: validationError }));
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setPhoto((prev) => ({ ...prev, file, previewUrl, uploaded: false, uploading: false, progress: 0, filename: null, serverUrl: null, error: null }));
  }, []);

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e) => { e.preventDefault(); setPhoto((p) => ({ ...p, isDragOver: true })); };
  const handleDragLeave = () => setPhoto((p) => ({ ...p, isDragOver: false }));
  const handleDrop = (e) => {
    e.preventDefault();
    setPhoto((p) => ({ ...p, isDragOver: false }));
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const uploadPhotoToServer = async (grNo) => {
    if (!photo.file) return null;
    setPhoto((p) => ({ ...p, uploading: true, progress: 0, error: null }));
    try {
      const result = await uploadStudentPhoto(
        photo.file,
        grNo,
        (pct) => setPhoto((p) => ({ ...p, progress: pct }))
      );
      setPhoto((p) => ({ ...p, uploading: false, uploaded: true, progress: 100, filename: result.filename, serverUrl: result.url }));
      return result.filename;
    } catch (uploadErr) {
      const msg = uploadErr.response?.data?.error || 'Photo upload failed. Please try again or skip the photo.';
      setPhoto((p) => ({ ...p, uploading: false, progress: 0, error: msg }));
      throw new Error(msg);
    }
  };

  const handleRemovePhoto = () => {
    if (photo.filename) removeStudentPhoto(photo.filename);
    if (photo.previewUrl) URL.revokeObjectURL(photo.previewUrl);
    setPhoto({ ...initialPhoto });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.gr_no || !form.first_name || !form.last_name || !form.dob || !form.contact_no || !form.address_line || !form.roll_no) {
      setError('Please fill in all required fields indicated with *.');
      return;
    }

    setSaving(true);
    try {
      let resolvedFilename = null;
      if (photo.file && !photo.uploaded) {
        resolvedFilename = await uploadPhotoToServer(form.gr_no.trim());
      } else if (photo.uploaded) {
        resolvedFilename = photo.filename;
      }

      await createStudent({
        ...form,
        roll_no: parseInt(form.roll_no, 10),
        photo_filename: resolvedFilename || null,
      });

      onSuccess();
    } catch (err) {
      if (!photo.error) {
        const msg = err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to save student admission.';
        setError(msg);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-[#000000]/40 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" aria-labelledby="add-student-title" className="relative w-full max-w-lg bg-white rounded-lg shadow-lg border border-[#E2E8F0] overflow-hidden my-3 sm:my-4 flex flex-col max-h-[90vh]">
        <div className="sticky top-0 z-20 flex items-center justify-between px-4 sm:px-5 py-3 sm:py-4 border-b border-[#E2E8F0] bg-[#F8FAFC] shrink-0 shadow-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm shrink-0">
              <UserPlus className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 id="add-student-title" className="text-sm sm:text-base font-semibold text-[#044D3A] truncate">
                New Student Admission & Enrollment
              </h3>
              <p className="text-[10px] sm:text-xs text-[#475569] truncate sm:whitespace-normal">
                H.M.Y. Matru English School • Academic Session {form.academic_year}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-[#F8FAFC] rounded-lg transition-colors cursor-pointer text-[#475569] hover:text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A] shrink-0"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1">
          {error && (
            <div className="bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] px-4 py-3 rounded-lg text-[10px] font-medium">
              <AlertCircle className="w-3 h-3 shrink-0" />
              {error}
            </div>
          )}

          <fieldset>
            <legend className="text-[10px] font-medium text-[#475569] mb-3 uppercase tracking-tight">Class & Academic Allocation</legend>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F8FAFC] p-3 rounded-lg border border-[#E2E8F0]">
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
                <input id="add-roll-no" type="number" name="roll_no" value={form.roll_no} onChange={handleChange} min="1" placeholder="e.g. 1" className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-academic-year" className={labelClass}>Academic Year</label>
                <input id="add-academic-year" name="academic_year" value={form.academic_year} onChange={handleChange} className={inputClass} />
              </div>
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-[10px] font-medium text-[#475569] mb-3 uppercase tracking-tight">Student Master Details</legend>
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex flex-col items-center gap-2 shrink-0">
                <span className={labelClass}>Student Photo</span>
                {photo.previewUrl ? (
                  <div className="relative group">
                    <img src={photo.previewUrl} alt="Student preview" className="w-16 h-16 rounded-lg object-cover border-2 border-[#044D3A]/30 shadow-sm" />
                    {photo.uploading && (
                      <div className="absolute inset-0 rounded-lg bg-[#000000]/50 flex flex-col items-center justify-center gap-1">
                        <Loader2 className="w-4 h-4 text-white animate-spin" />
                        <span className="text-[10px] text-white font-bold">{photo.progress}%</span>
                      </div>
                    )}
                    {photo.uploaded && !photo.uploading && (
                      <div className="absolute -top-1 -right-1 bg-[#044D3A] rounded-full p-0.5 shadow">
                        <CheckCircle2 className="w-3 h-3 text-white" />
                      </div>
                    )}
                    {!photo.uploading && (
                      <div className="absolute inset-0 rounded-lg bg-[#000000]/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5">
                        <button type="button" title="Change photo" onClick={() => fileInputRef.current?.click()} className="p-1.5 bg-white/20 hover:bg-white/40 rounded-lg transition-colors">
                          <ImagePlus className="w-3 h-3 text-white" />
                        </button>
                        <button type="button" title="Remove photo" onClick={handleRemovePhoto} className="p-1.5 bg-[#B91C1C]/70 hover:bg-[#B91C1C] rounded-lg transition-colors">
                          <Trash2 className="w-3 h-3 text-white" />
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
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
                      'w-16 h-16 rounded-lg border-2 border-dashed flex flex-col items-center justify-center gap-1 cursor-pointer transition-select-none',
                      photo.isDragOver ? 'border-[#044D3A] bg-[#ECFDF5] scale-105' : photo.error ? 'border-[#FCA5A5] bg-[#FEF2F2]' : 'border-[#E2E8F0] bg-[#F8FAFC] hover:border-[#044D3A] hover:bg-[#ECFDF5]',
                    ].join(' ')}
                  >
                    <UploadCloud className={`w-5 h-5 ${photo.error ? 'text-[#FCA5A5]' : 'text-[#94A3B8]'}`} />
                    <span className="text-[9px] text-[#475569] font-medium text-center leading-tight px-1">Click or<br />Drop photo</span>
                  </div>
                )}
                <p className="text-[10px] text-[#475569] text-center leading-tight w-16">{ACCEPTED_LABEL}<br />max {MAX_SIZE_LABEL}</p>
                {photo.error && (
                  <p className="text-[10px] text-[#FCA5A5] font-medium text-center leading-tight w-24 -mt-1">{photo.error}</p>
                )}
                {photo.uploaded && !photo.error && (
                  <p className="text-[10px] text-[#044D3A] font-medium text-center leading-tight w-24 -mt-1">✓ Saved as<br />{photo.filename}</p>
                )}
                <input ref={fileInputRef} type="file" accept="image/jpeg,image/jpg,image/png,image/webp" onChange={handleFileInput} className="hidden" />
              </div>

              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex flex-col sm:col-span-2">
                  <label htmlFor="add-gr-no" className={labelClass}>General Register (GR) No *</label>
                  <input id="add-gr-no" name="gr_no" value={form.gr_no} onChange={handleChange} placeholder="e.g. HMY-2026-009" className={inputClass} />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-first-name" className={labelClass}>First Name *</label>
                  <input id="add-first-name" name="first_name" value={form.first_name} onChange={handleChange} placeholder="Given name" className={inputClass} />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-middle-name" className={labelClass}>Middle Name</label>
                  <input id="add-middle-name" name="middle_name" value={form.middle_name} onChange={handleChange} placeholder="Father's name" className={inputClass} />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-last-name" className={labelClass}>Last Name / Surname *</label>
                  <input id="add-last-name" name="last_name" value={form.last_name} onChange={handleChange} placeholder="Family name" className={inputClass} />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-mother-name" className={labelClass}>Mother's Name</label>
                  <input id="add-mother-name" name="mother_name" value={form.mother_name} onChange={handleChange} className={inputClass} placeholder="Mother's full name" />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-height" className={labelClass}>Height (cm)</label>
                  <input id="add-height" type="number" name="height_cm" value={form.height_cm} onChange={handleChange} className={inputClass} min="0" step="0.1" placeholder="e.g. 105" />
                </div>
                <div className="flex flex-col">
                  <label htmlFor="add-weight" className={labelClass}>Weight (kg)</label>
                  <input id="add-weight" type="number" name="weight_kg" value={form.weight_kg} onChange={handleChange} className={inputClass} min="0" step="0.1" placeholder="e.g. 15" />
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

          <div className="p-4 rounded-lg bg-[#ECFDF5]/40 border border-[#044D3A]/20 space-y-4">
            <div className="flex items-center gap-2 text-[#044D3A]">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <div>
                <label className="text-[10px] font-medium uppercase tracking-tight block">Identity Protection (AES-256 Encrypted on Storage)</label>
                <p className="text-[10px] text-[#475569] font-normal">Identity records are encrypted with AES-256-CBC and binary initialization vectors before database commit.</p>
              </div>
            </div>

            <div className="flex flex-col">
              <label htmlFor="add-aadhaar" className={labelClass}>Student's Identity Number</label>
              <div className="relative">
                <input
                  id="add-aadhaar" type={showAadhaar ? 'text' : 'password'}
                  name="aadhaar" value={form.aadhaar} onChange={handleAadhaarChange}
                  placeholder="Enter 12-digit number (e.g. 1234 5678 9012)"
                  maxLength={14} className={inputClass + ' pr-10'} />
                <button type="button" onClick={() => setShowAadhaar(!showAadhaar)} className="absolute right-3 top-2.5 text-[#475569] hover:text-[#0F172A] cursor-pointer">
                  {showAadhaar ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#044D3A]/10">
              <div className="flex flex-col">
                <label htmlFor="add-father-aadhaar" className={labelClass}>Father's Identity Number</label>
                <div className="relative">
                  <input id="add-father-aadhaar" type={showFatherAadhaar ? 'text' : 'password'} name="father_aadhaar" value={form.father_aadhaar} onChange={handleAadhaarChange} placeholder="Enter 12-digit number" maxLength={14} className={inputClass + ' pr-10'} />
                  <button type="button" onClick={() => setShowFatherAadhaar(!showFatherAadhaar)} className="absolute right-3 top-2.5 text-[#475569] hover:text-[#0F172A] cursor-pointer">
                    {showFatherAadhaar ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-mother-aadhaar" className={labelClass}>Mother's Identity Number</label>
                <div className="relative">
                  <input id="add-mother-aadhaar" type={showMotherAadhaar ? 'text' : 'password'} name="mother_aadhaar" value={form.mother_aadhaar} onChange={handleAadhaarChange} placeholder="Enter 12-digit number" maxLength={14} className={inputClass + ' pr-10'} />
                  <button type="button" onClick={() => setShowMotherAadhaar(!showMotherAadhaar)} className="absolute right-3 top-2.5 text-[#475569] hover:text-[#0F172A] cursor-pointer">
                    {showMotherAadhaar ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <fieldset>
            <legend className="text-[10px] font-medium text-[#475569] mb-3 uppercase tracking-tight">Residence & Parent Contact</legend>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex flex-col sm:col-span-2">
                <label htmlFor="add-address-line" className={labelClass}>Residential Address *</label>
                <input id="add-address-line" name="address_line" value={form.address_line} onChange={handleChange} placeholder="House/Building, Mohalla, Area" className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-city" className={labelClass}>City</label>
                <input id="add-city" name="city" value={form.city} onChange={handleChange} className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-contact-no" className={labelClass}>Contact No *</label>
                <input id="add-contact-no" name="contact_no" value={form.contact_no} onChange={handleChange} placeholder="Primary parent mobile" className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-emergency-contact-no" className={labelClass}>Emergency Contact</label>
                <input id="add-emergency-contact-no" name="emergency_contact_no" value={form.emergency_contact_no} onChange={handleChange} placeholder="Secondary phone" className={inputClass} />
              </div>
              <div className="flex flex-col">
                <label htmlFor="add-guardian-email" className={labelClass}>Guardian Email</label>
                <input id="add-guardian-email" type="email" name="guardian_email" value={form.guardian_email} onChange={handleChange} placeholder="parent@example.com" className={inputClass} />
              </div>
            </div>
          </fieldset>

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-3 border-t border-[#E2E8F0] shrink-0">
            <button type="button" onClick={onClose} className="w-full sm:w-auto px-5 py-2.5 border border-[#E2E8F0] text-[#0F172A] font-medium rounded-lg text-[10px] sm:text-xs hover:bg-[#F8FAFC] transition-colors cursor-pointer text-center">
              Cancel
            </button>
            <button type="submit" disabled={saving || photo.uploading} className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 bg-[#044D3A] text-white font-medium rounded-lg hover:bg-[#033c2d] hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[#044D3A] transition-colors shadow-sm disabled:opacity-60 cursor-pointer text-[10px] sm:text-xs text-center">
              {(saving || photo.uploading) && <Loader2 className="w-3 h-3 animate-spin" />}
              {photo.uploading ? `Uploading Photo… ${photo.progress}%` : saving ? 'Creating Admission…' : 'Confirm & Save Admission'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
