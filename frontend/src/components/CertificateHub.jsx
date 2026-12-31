import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Award,
  Search,
  Printer,
  Loader2,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  History,
  PlusCircle,
  ChevronDown,
} from 'lucide-react';
import api from '../api';
import { toCalendarDate } from '../utils/date';
import { DeleteBonafideModal } from './DeleteBonafideModal';

const STANDARDS = [
  'Jr. KG', 'Sr. KG',
  '1st', '2nd', '3rd', '4th', '5th',
  '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

// Shared HTML Escape Helper
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// Backend origin: photos are served by the API server, not by the Vite/frontend host
const API_ORIGIN = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000').replace(/\/+$/, '');
const photoUrl = (filename) =>
  !filename ? '' : /^https?:\/\//i.test(filename) ? filename : `${API_ORIGIN}/uploads/${filename}`;

// Calendar date 'YYYY-MM-DD' -> 'DD-MM-YYYY'; timestamps are normalised to the local day first.
const formatDate = (d) => {
  if (!d) return '________________';
  const calendar = toCalendarDate(d);
  return calendar ? calendar.split('-').reverse().join('-') : esc(d);
};

// Certificate layout: A5 landscape
// Passport photo box: 3.5 cm wide x 4.5 cm tall (portrait rectangle).
const CERT_PAGE = 'A5 landscape';
const PHOTO_W = '35mm';
const PHOTO_H = '45mm';

function buildCertificateHtml(data) {
  const studentName = esc(data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim());
  const refNo = esc(data.ref_no);
  const grNo = esc(data.gr_no || '');
  const issueDate = esc(toCalendarDate(data.issue_date) || toCalendarDate(new Date()));
  const academicYear = esc(data.academic_year);
  const std = esc(data.std || data.selectedStd || '');
  const place = esc(data.place || 'BHIWANDI');
  const photoSrc = data.photo_filename ? esc(photoUrl(data.photo_filename)) : '';

  const formattedDob = formatDate(data.dob || data.date_of_birth);
  const birthPlace = data.birth_place ? esc(data.birth_place) : '________________';
  const caste = data.caste ? esc(data.caste) : '________________';
  const UDISE_No = 27210204708;

  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8" />
    <title>Bonafide & Character Certificate - ${studentName}</title>
    <style>
      @page { size: ${CERT_PAGE}; margin: 6mm; }
      * { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; background: #fff; }
      body {
        font-family: 'Times New Roman', Times, serif;
        color: #111;
        -webkit-print-color-adjust: exact; print-color-adjust: exact;
      }
      .cert {
        position: relative;
        border: 1px solid #222;
        padding: 14px 28px 14px;
        min-height: calc(100vh - 4px);
        overflow: hidden;
        display: flex; flex-direction: column;
      }
      .cert > * { flex-shrink: 0; }
      .watermark {
        position: absolute; top: 50%; left: 50%;
        transform: translate(-50%, -50%);
        font-size: 86px; font-weight: bold; letter-spacing: 6px;
        color: rgba(4, 77, 58, 0.04);
        pointer-events: none; z-index: 0; white-space: nowrap;
      }
      .header { position: relative; z-index: 1; text-align: center; border-bottom: 2px solid #044D3A; padding-bottom: 6px; margin-bottom: 8px; }
      .header h2 { margin: 0; font-size: 20px; font-weight: bold; color: #044D3A; letter-spacing: 0.5px; }
      .header p { margin: 2px 0 0; font-size: 11px; color: #333; }
      .header p.rec { position: relative; font: 10px bold; }
      .header p.rec .udise { position: absolute; left: 0; top: 0; white-space: nowrap; }

      .top { position: relative; z-index: 1; height: 92px; }
      .meta-left { font-weight: bold; font-size: 12px; }
      .meta-left div { margin-bottom: 5px; }
      .dots { font-weight: normal; border-bottom: 1px dotted #444; display: inline-block; min-width: 150px; padding-bottom: 1px; }
      .date { position: absolute; top: 0; right: 0; font-weight: bold; font-size: 12px; }
      .date span { font-weight: bold; }
      .photo {
        position: absolute; top: 22px; right: 0;
        width: ${PHOTO_W}; height: ${PHOTO_H};
        border: 1.2px solid #222; background: #fafafa;
        display: flex; align-items: center; justify-content: center;
        text-align: center; font-size: 8px; line-height: 1.3; color: #666; padding: 2px;
        overflow: hidden;
      }
      .photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .title { position: absolute; left: 0; right: 0; top: 50px; padding-right: 16px; text-align: center; }
      .title span { display: inline-block; font-size: 13.5px; font-weight: bold; color: #044D3A; letter-spacing: 0.6px; text-decoration: underline; text-underline-offset: 3px; }

      .content { position: relative; z-index: 1; margin-top: 2px; font-size: 13px; line-height: 1.9; text-align: left; }
      .content p { margin: 0; }
      .content .line { white-space: nowrap; display: block; }
      .fill { display: inline-block; border-bottom: 1px dotted #444; padding: 0 6px; font-weight: bold; color: #000; text-align: center; }

      .place-row { position: relative; z-index: 1; margin-top: 14px; font-weight: bold; font-size: 12px; white-space: nowrap; }
      .place-row .fill { min-width: 110px; font-weight: bold; }
      .sigs-row { position: relative; z-index: 1; margin-top: auto; padding-top: 24px; margin-right: 14px; display: flex; justify-content: flex-end; gap: 130px; font-size: 12px; }
      .sig { width: 170px; text-align: center; border-top: 1px solid #333; padding-top: 5px; font-weight: bold; }
    </style>
  </head>
  <body>
    <div class="cert">
      <div class="watermark">HMYMES</div>

      <div class="header">
        <h2>H. M. Y. MATRU ENGLISH SCHOOL</h2>
        <p>Hafiz Nagar, Dargah Diwan Shah, Narpoli, Bhiwandi-421305, Dist. Thane</p>
        <p class="rec"><span class="udise">UDISE No. : ${UDISE_No}</span>(Recognised by Government of Maharashtra)</p>
      </div>

      <div class="top">
        <div class="meta-left">
          <div>Ref. No.: <span class="dots">${refNo}</span></div>
          <div>Gr. No.: <span class="dots">${grNo}</span></div>
        </div>
        <div class="date">Date: ${issueDate}</div>
        <div class="photo">${photoSrc ? `<img src="${photoSrc}" alt="" />` : 'Affix Passport Photo<br>(3.5 &times; 4.5 cm)'}</div>
        <div class="title"><span>BONAFIDE AND CHARACTER CERTIFICATE</span></div>
      </div>

      <div class="content">
        <p>
          <span class="line">This is to certify that Master / Kumari <span class="fill" style="min-width: 230px;">${studentName}</span></span>
          <span class="line">is a bonafide student of this institute. He / She is studying in the standard <span class="fill" style="min-width: 60px;">${std}</span></span>
          <span class="line">during the academic year <span class="fill" style="min-width: 100px;">${academicYear}</span>.</span>
          <span class="line">His / Her Date of Birth according to the school general register is <span class="fill" style="min-width: 110px;">${formattedDob}</span>.</span>
          <span class="line">His / Her Place of Birth as per record is <span class="fill" style="min-width: 140px;">${birthPlace}</span>.</span>
          <span class="line">His / Her Caste / Category as per record is <span class="fill" style="min-width: 130px;">${caste}</span>.</span>
          <span class="line">During his / her stay in this school, he / she bears a good moral character.</span>
        </p>
      </div>

      <div class="place-row">Place: <span class="fill">${place}</span></div>

      <div class="sigs-row">
        <div class="sig">Clerk / Office Seal</div>
        <div class="sig">Principal Signature</div>
      </div>
    </div>
  </body>
</html>`;
}

function waitForImages(doc, timeoutMs = 3000) {
  return new Promise((resolve) => {
    const pending = Array.from(doc.images || []).filter((img) => !img.complete);
    if (pending.length === 0) return resolve();
    let left = pending.length;
    const done = () => { left -= 1; if (left <= 0) resolve(); };
    pending.forEach((img) => {
      img.addEventListener('load', done);
      img.addEventListener('error', done);
    });
    setTimeout(resolve, timeoutMs);
  });
}

function printHtmlQuietly(htmlContent) {
  const iframe = document.createElement('iframe');
  iframe.setAttribute('aria-hidden', 'true');
  iframe.style.position = 'fixed';
  iframe.style.width = '0px';
  iframe.style.height = '0px';
  iframe.style.border = 'none';
  document.body.appendChild(iframe);

  let removed = false;
  const cleanup = () => {
    if (removed) return;
    removed = true;
    iframe.remove();
  };

  const win = iframe.contentWindow;
  const doc = win.document;
  doc.open();
  doc.write(htmlContent);
  doc.close();

  win.onafterprint = cleanup;

  setTimeout(async () => {
    await waitForImages(doc);
    win.focus();
    win.print();
  }, 150);

  setTimeout(cleanup, 5 * 60 * 1000);
}

export default function CertificateHub({ academicYear = '2026-2027', currentUser }) {
  const [activeTab, setActiveTab] = useState('issue');

  const [selectedStd, setSelectedStd] = useState('1st');
  const [selectedDivision, setSelectedDivision] = useState('Division A');
  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStudent, setSelectedStudent] = useState(null);

  const [nextRefNo, setNextRefNo] = useState('');
  const [issueDate, setIssueDate] = useState(() => toCalendarDate(new Date()));
  const [place, setPlace] = useState('BHIWANDI');
  const [issuing, setIssuing] = useState(false);

  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const [certToDelete, setCertToDelete] = useState(null);
  const [isDeletingCert, setIsDeletingCert] = useState(false);

  const [error, setError] = useState('');
  const [successToast, setSuccessToast] = useState('');

  const fetchStudents = useCallback(async () => {
    setLoadingStudents(true);
    setError('');
    try {
      const res = await api.get('/fees/students-by-class', {
        params: {
          academic_year: academicYear,
          std: selectedStd,
          div_name: selectedDivision,
        },
      });
      setStudents(res.data || []);
    } catch (err) {
      console.error('Failed to load students by class:', err);
      setError('Failed to load students for this class and division.');
      setStudents([]);
    } finally {
      setLoadingStudents(false);
    }
  }, [academicYear, selectedStd, selectedDivision]);

  const fetchNextRef = useCallback(async () => {
    try {
      const res = await api.get('/certificates/next-ref', { params: { academic_year: academicYear } });
      setNextRefNo(res.data.ref_no || 'HMYMES/BONA-2026-001');
    } catch (_) {
      setNextRefNo('HMYMES/BONA-2026-001');
    }
  }, [academicYear]);

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await api.get('/certificates/history');
      setHistory(res.data || []);
    } catch (err) {
      console.error('Failed to fetch certificate history:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
    fetchNextRef();
    fetchHistory();
  }, [fetchStudents, fetchNextRef, fetchHistory]);

  useEffect(() => {
    setSelectedStudent(null);
  }, [selectedStd, selectedDivision]);

  const filteredStudents = useMemo(() => {
    if (!searchQuery.trim()) return students;
    const q = searchQuery.toLowerCase().trim();
    return students.filter(
      (s) =>
        (s.full_name || `${s.first_name || ''} ${s.last_name || ''}`)?.toLowerCase().includes(q) ||
        s.gr_no?.toLowerCase().includes(q)
    );
  }, [students, searchQuery]);

  const handlePrintAndIssue = async () => {
    if (!selectedStudent) {
      setError('Please select a student first.');
      return;
    }

    setIssuing(true);
    setError('');

    try {
      await api.post('/certificates/issue', {
        student_id: selectedStudent.student_id,
        academic_year: academicYear,
        ref_no: nextRefNo,
        issue_date: issueDate,
        place,
      });

      const html = buildCertificateHtml({
        ...selectedStudent,
        ref_no: nextRefNo,
        issue_date: issueDate,
        academic_year: academicYear,
        place,
        std: selectedStudent.std || selectedStd,
      });

      printHtmlQuietly(html);

      setSuccessToast(`Certificate ${nextRefNo} issued and recorded`);
      setSelectedStudent(null);
      fetchNextRef();
      fetchHistory();
      setTimeout(() => setSuccessToast(''), 5000);
    } catch (err) {
      console.error('Failed to issue certificate:', err);
      setError(err.response?.data?.error || 'Failed to issue certificate. Please check network connection.');
    } finally {
      setIssuing(false);
    }
  };

  const handleReprint = (row) => {
    const html = buildCertificateHtml({
      full_name: row.full_name,
      ref_no: row.ref_no,
      gr_no: row.gr_no,
      issue_date: row.issue_date,
      academic_year: row.academic_year,
      std: row.std,
      division: row.division,
      dob: row.dob,
      birth_place: row.birth_place,
      caste: row.caste,
      place: row.place,
      photo_filename: row.photo_filename,
    });
    printHtmlQuietly(html);
  };

  const handleConfirmDeleteCertificate = async (cert) => {
    setIsDeletingCert(true);
    setError('');
    try {
      await api.delete(`/certificates/${cert.certificate_id}`);
      setHistory((prev) => prev.filter((item) => item.certificate_id !== cert.certificate_id));
      setSuccessToast(`Certificate ${cert.ref_no} deleted`);
      setCertToDelete(null);
      setTimeout(() => setSuccessToast(''), 5000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete certificate.');
    } finally {
      setIsDeletingCert(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-[#0F172A] tracking-tight">
              Bonafide Certificate Issuance & Registry
            </h2>
            <p className="text-[10px] text-[#475569] font-medium mt-0.5">
              Issue official Bonafide & Character certificates formatted for A5 paper
            </p>
          </div>
        </div>

        <div className="flex items-center bg-[#F1F5F9] p-1 rounded-lg border border-[#E2E8F0] shrink-0">
          <button
            onClick={() => setActiveTab('issue')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${activeTab === 'issue' ? 'bg-white text-[#044D3A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'}`}
          >
            <PlusCircle className="w-3 h-3" />
            <span>Issue Certificate</span>
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] font-medium transition-colors cursor-pointer ${activeTab === 'history' ? 'bg-white text-[#044D3A] shadow-sm' : 'text-[#475569] hover:text-[#0F172A]'}`}
          >
            <History className="w-3 h-3" />
            <span>Issued Log ({history.length})</span>
          </button>
        </div>
      </div>

      {successToast && (
        <div className="p-4 rounded-lg bg-[#ECFDF5] border border-[#044D3A]/20 text-[#044D3A] text-[10px] font-semibold flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
            <span>{successToast}</span>
          </div>
          <button onClick={() => setSuccessToast('')} className="text-[#044D3A] hover:text-[#033c2d]">✕</button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-medium flex items-center gap-2">
          <AlertCircle className="w-3 h-3 shrink-0 text-[#B91C1C]" />
          <span>{error}</span>
        </div>
      )}

      {activeTab === 'issue' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm lg:col-span-1 space-y-4">
            <h3 className="text-[10px] font-medium text-[#475569] uppercase tracking-tight flex items-center gap-2">
              <UserCheck className="w-3 h-3 text-[#044D3A]" />
              1. Select Student & Class
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Standard</label>
                <div className="relative">
                  <select
                    value={selectedStd}
                    onChange={(e) => setSelectedStd(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-2 text-[10px] font-medium text-[#0F172A] appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                  >
                    {STANDARDS.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-[#475569] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Division</label>
                <div className="relative">
                  <select
                    value={selectedDivision}
                    onChange={(e) => setSelectedDivision(e.target.value)}
                    className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-2.5 py-2 text-[10px] font-medium text-[#0F172A] appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                  >
                    {DIVISIONS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                  <ChevronDown className="w-3 h-3 text-[#475569] absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>
              </div>
            </div>

            <div className="relative pt-1">
              <Search className="w-3 h-3 text-[#475569] absolute left-3 top-1/2 translate-y-0.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student or GR No..."
                className="w-full pl-8 pr-3.5 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
              />
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
              {loadingStudents ? (
                <div className="py-10 text-center text-[#475569]">
                  <Loader2 className="w-4 h-4 animate-spin mx-auto text-[#044D3A]" />
                  <span className="text-[10px] mt-2 block font-medium">Loading class students...</span>
                </div>
              ) : filteredStudents.length === 0 ? (
                <div className="py-8 text-center text-[#475569] text-[10px]">No students found in {selectedStd} • {selectedDivision}.</div>
              ) : (
                filteredStudents.map((st) => {
                  const name = st.full_name || `${st.first_name || ''} ${st.last_name || ''}`.trim();
                  const isSelected = selectedStudent?.student_id === st.student_id;
                  return (
                    <div
                      key={st.student_id}
                      onClick={() => setSelectedStudent(st)}
                      className={`p-3 rounded-lg border text-[10px] cursor-pointer transition-colors ${isSelected
                        ? 'border-[#044D3A] bg-[#ECFDF5] font-medium text-[#044D3A] shadow-sm'
                        : 'border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#475569]'}`}
                    >
                      <div className="font-medium">{name}</div>
                      <div className="text-[10px] text-[#475569] font-mono mt-0.5 flex justify-between">
                        <span>GR: {st.gr_no}</span>
                        <span>Roll: {st.roll_no || '—'}</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm lg:col-span-2 flex flex-col justify-between space-y-4">
            <div className="space-y-4">
              <h3 className="text-[10px] font-medium text-[#475569] uppercase tracking-tight flex items-center gap-2">
                <FileText className="w-3 h-3 text-[#044D3A]" />
                2. Certificate Details & Preview Settings (A5 Format)
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Serial Ref. No.</label>
                  <input
                    type="text"
                    value={nextRefNo}
                    onChange={(e) => setNextRefNo(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-mono font-medium text-[#0F172A]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Issue Date</label>
                  <input
                    type="date"
                    value={issueDate}
                    onChange={(e) => setIssueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Place</label>
                  <input
                    type="text"
                    value={place}
                    onChange={(e) => setPlace(e.target.value)}
                    className="w-full px-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] uppercase"
                  />
                </div>
              </div>

              <div className="border border-[#E2E8F0] bg-[#F8FAFC]/50 rounded-lg p-3 sm:p-4 space-y-3 font-serif text-sm">
                <div className="text-center border-b border-[#94A3B8] pb-2">
                  <h4 className="font-medium text-base">H. M. Y. MATRU ENGLISH SCHOOL</h4>
                  <p className="text-[10px] text-[#475569]">Hafiz Nagar, Dargah Diwan Shah, Narpoli, Bhiwandi-421305</p>
                </div>

                <div className="flex justify-between items-start text-[10px] font-medium">
                  <div>
                    <div className="mb-1">Ref. No.: <span className="font-normal font-mono underline">{nextRefNo}</span></div>
                    <div>Gr. No.: <span className="font-normal font-mono underline">{selectedStudent?.gr_no || '______'}</span></div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-2">
                    <div>Date: <span className="font-normal">{issueDate}</span></div>
                    <div className="w-[3.5cm] h-[4.5cm] border border-[#94A3B8] bg-white flex items-center justify-center text-[9px] text-[#94A3B8] text-center p-1 leading-tight">
                      {selectedStudent?.photo_filename ? (
                        <img src={photoUrl(selectedStudent.photo_filename)} alt="Student" className="w-full h-full object-cover" />
                      ) : (
                        <span>Affix Passport Photo<br />(3.5 × 4.5 cm)</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="text-center font-medium underline text-[10px] tracking-tight">
                  BONAFIDE AND CHARACTER CERTIFICATE
                </div>

                <div className="text-[10px] space-y-2 leading-relaxed">
                  <p>
                    This is to certify that <span className="font-medium underline">{selectedStudent ? (selectedStudent.full_name || `${selectedStudent.first_name || ''} ${selectedStudent.last_name || ''}`) : '[ Select Student ]'}</span>
                    {' '}is a bonafide student of this institute. He / She is studying in <span className="font-medium underline">{selectedStudent?.std || selectedStd}</span> class during academic year <span className="font-medium underline">{academicYear}</span>.
                  </p>
                  <p>
                    His / Her Date of Birth: <span className="font-medium underline">{formatDate(selectedStudent?.dob || selectedStudent?.date_of_birth)}</span>
                  </p>
                  <p>
                    His / Her Place of Birth: <span className="font-medium underline">{selectedStudent?.birth_place || selectedStudent?.place_of_birth || '________________'}</span>
                  </p>
                  <p>
                    His / Her Caste: <span className="font-medium underline">{selectedStudent?.caste || selectedStudent?.category || '________________'}</span>
                  </p>
                  <p>He / She bears a good moral character.</p>
                </div>

                <div className="pt-2">
                  <div className="text-[10px] font-medium">
                    Place: <span className="underline font-normal">{place}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E2E8F0] flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handlePrintAndIssue}
                disabled={!selectedStudent || issuing}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#044D3A] hover:bg-[#033c2d] text-white text-[10px] font-medium shadow-sm transition-colors disabled:opacity-60 cursor-pointer"
              >
                {issuing ? <Loader2 className="w-3 h-3 animate-spin" /> : <Printer className="w-3 h-3" />}
                <span>Print & Issue Certificate</span>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm">
          {loadingHistory ? (
            <div className="py-16 text-center text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#044D3A]" />
              <span className="text-[10px] mt-2 block font-medium">Loading certificate audit logs...</span>
            </div>
          ) : history.length === 0 ? (
            <div className="py-12 text-center text-[#475569] text-[10px]">No certificates issued yet.</div>
          ) : (
            <div className="overflow-x-auto m-3 sm:m-5 mt-0">
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-medium uppercase tracking-tight text-[#475569]">
                    <th className="py-3 px-4">Ref. No.</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Standard</th>
                    <th className="py-3 px-4">Issue Date</th>
                    <th className="py-3 px-4">Place</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-medium">
                  {history.map((row) => (
                    <tr key={row.certificate_id} className="hover:bg-[#F8FAFC]/50">
                      <td className="py-3 px-4 font-mono font-medium text-[#0F172A]">{row.ref_no}</td>
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{row.full_name}</td>
                      <td className="py-3 px-4 text-[#475569]">{row.std} • {row.division || 'Div A'}</td>
                      <td className="py-3 px-4 text-[#475569]">{toCalendarDate(row.issue_date) || '—'}</td>
                      <td className="py-3 px-4 text-[#475569]">{row.place}</td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleReprint(row)}
                            className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-md hover:bg-gray-50 cursor-pointer"
                          >
                            Re-Print
                          </button>

                          {currentUser?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => setCertToDelete(row)}
                              className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <DeleteBonafideModal
        certificate={certToDelete}
        isDeleting={isDeletingCert}
        onCancel={() => setCertToDelete(null)}
        onConfirm={handleConfirmDeleteCertificate}
      />
    </div>
  );
}