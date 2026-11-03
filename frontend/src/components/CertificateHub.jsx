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

const STANDARDS = [
    'Jr. KG', 'Sr. KG',
    '1st', '2nd', '3rd', '4th', '5th',
    '6th', '7th', '8th', '9th', '10th',
];

const DIVISIONS = ['Division A', 'Division B', 'Division C', 'Division D'];

// Shared HTML Escape Helper (matches printReceipt.js)
const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatDate = (d) => {
    if (!d) return '________________';
    const dateObj = new Date(d);
    if (isNaN(dateObj.getTime())) return esc(d);
    return dateObj.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }).replace(/\//g, '-');
};

function buildCertificateHtml(data) {
    const studentName = esc(data.full_name || `${data.first_name || ''} ${data.last_name || ''}`.trim());
    const refNo = esc(data.ref_no);
    const issueDate = esc(data.issue_date ? data.issue_date.slice(0, 10) : new Date().toISOString().slice(0, 10));
    const academicYear = esc(data.academic_year);
    const std = esc(data.std || data.selectedStd || '');
    const place = esc(data.place || 'BHIWANDI');
    
    const formattedDob = formatDate(data.dob || data.date_of_birth);
    const birthPlace = data.birth_place ? esc(data.birth_place) : '________________';
    const caste = data.caste ? esc(data.caste) : '________________';

    return `<!DOCTYPE html>
<html>
  <head>
    <title>Bonafide & Character Certificate - ${studentName}</title>
    <style>
      @page { size: A4; margin: 15mm; }
      body { 
        font-family: 'Times New Roman', Times, serif; 
        margin: 0; 
        padding: 20px; 
        color: #111; 
        background: #fff;
        -webkit-print-color-adjust: exact;
      }
      .cert-container {
        border: 4px double #044D3A;
        padding: 35px;
        position: relative;
        min-height: 95vh;
        box-sizing: border-box;
      }
      .watermark {
        position: absolute;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        font-size: 80px;
        color: rgba(4, 77, 58, 0.03);
        font-weight: bold;
        z-index: 0;
        pointer-events: none;
        text-align: center;
        letter-spacing: 5px;
      }
      .header { text-align: center; border-bottom: 2px solid #044D3A; padding-bottom: 15px; margin-bottom: 25px; position: relative; z-index: 1; }
      .header h2 { margin: 0; font-size: 22px; font-weight: bold; color: #044D3A; letter-spacing: 0.5px; }
      .header p { margin: 4px 0; font-size: 12px; color: #333; }
      
      .meta-row { display: flex; justify-content: space-between; font-weight: bold; margin-bottom: 35px; font-size: 13px; position: relative; z-index: 1; }
      
      .title-box { text-align: center; margin-bottom: 40px; position: relative; z-index: 1; }
      .title { display: inline-block; font-size: 16px; font-weight: bold; text-decoration: underline; text-underline-offset: 4px; letter-spacing: 1px; color: #044D3A; }
      
      .content { font-size: 15px; text-align: justify; line-height: 2.2; position: relative; z-index: 1; }
      .fill { border-bottom: 1px dotted #444; display: inline-block; padding: 0 10px; font-weight: bold; color: #000; min-width: 150px; text-align: center; }
      
      .place-date { margin-top: 30px; font-size: 13px; position: relative; z-index: 1; }
      
      .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 90px; font-size: 14px; font-weight: bold; position: relative; z-index: 1; }
      .footer div { text-align: center; width: 200px; border-top: 1px solid #333; padding-top: 8px; }
      
      @media print { 
        body { padding: 0; }
        .cert-container { border: 4px double #000; }
      }
    </style>
  </head>
  <body>
    <div class="cert-container">
      <div class="watermark">HMYMES</div>
      
      <div class="header">
        <h2>H. M. Y. MATRU ENGLISH SCHOOL</h2>
        <p>Hafiz Nagar, Dargah Diwan Shah, Narpoli, Bhiwandi-421305, Dist. Thane</p>
        <p style="font-size: 11px; font-style: italic; margin-top: 2px;">(Recognised by Government of Maharashtra)</p>
      </div>
      
      <div class="meta-row">
        <span>Ref. No.: ${refNo}</span>
        <span>Date: ${issueDate}</span>
      </div>

      <div class="title-box">
        <div class="title">BONAFIDE AND CHARACTER CERTIFICATE</div>
      </div>

      <div class="content">
        <p>This is to certify that Master / Kumari <span class="fill" style="min-width: 320px;">${studentName}</span><br>
        is a bonafide student of this institute. He / She is studying in the standard <span class="fill" style="min-width: 90px;">${std}</span><br>
        during the academic year <span class="fill" style="min-width: 140px;">${academicYear}</span>.<br>
        His / Her Date of Birth according to the school general register is <span class="fill" style="min-width: 180px;">${formattedDob}</span>.<br>
        His / Her Place of Birth as per record is <span class="fill" style="min-width: 220px;">${birthPlace}</span>.<br>
        His / Her Caste / Category as per record is <span class="fill" style="min-width: 180px;">${caste}</span>.<br>
        During his / her stay in this school, he / she bears a good moral character.</p>
      </div>

      <div class="place-date">
        <strong>Place:</strong> <span class="fill" style="min-width: 150px;">${place}</span>
      </div>

      <div class="footer">
        <div>Clerk / Office Seal</div>
        <div>Principal Signature</div>
      </div>
    </div>
  </body>
</html>`;
}

function printHtmlQuietly(htmlContent) {
    const iframe = document.createElement('iframe');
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

    setTimeout(() => {
        win.focus();
        win.print();
    }, 250);

    setTimeout(cleanup, 5 * 60 * 1000);
}

export default function CertificateHub({ academicYear = '2026-2027' }) {
    const [activeTab, setActiveTab] = useState('issue'); // 'issue' | 'history'

    const [selectedStd, setSelectedStd] = useState('1st');
    const [selectedDivision, setSelectedDivision] = useState('Division A');
    const [students, setStudents] = useState([]);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedStudent, setSelectedStudent] = useState(null);

    const [nextRefNo, setNextRefNo] = useState('');
    const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
    const [place, setPlace] = useState('BHIWANDI');
    const [issuing, setIssuing] = useState(false);

    const [history, setHistory] = useState([]);
    const [loadingHistory, setLoadingHistory] = useState(false);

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
                    div_name: selectedDivision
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
            setNextRefNo(res.data.ref_no || `HMYMES/BONA-2026-001`);
        } catch (err) {
            setNextRefNo(`HMYMES/BONA-2026-001`);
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

    // Issue & Print (saves to DB first)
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
                place: place,
            });

            const html = buildCertificateHtml({
                ...selectedStudent,
                ref_no: nextRefNo,
                issue_date: issueDate,
                academic_year: academicYear,
                place: place,
                std: selectedStudent.std || selectedStd,
            });

            printHtmlQuietly(html);

            setSuccessToast(`Certificate ${nextRefNo} issued and recorded successfully!`);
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

    // Dedicated Re-Print handler (does NOT call /issue or modify sequence)
    const handleReprint = (row) => {
        const html = buildCertificateHtml({
            full_name: row.full_name,
            ref_no: row.ref_no,
            issue_date: row.issue_date,
            academic_year: row.academic_year,
            std: row.std,
            division: row.division,
            dob: row.dob,
            birth_place: row.birth_place,
            caste: row.caste,
            place: row.place,
        });
        printHtmlQuietly(html);
    };

    return (
        <div className="space-y-6">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shadow-md">
                        <Award className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold tracking-tight text-slate-800">
                            Certificate Issuance &amp; Registry
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">
                            Issue official Bonafide &amp; Character certificates with automated serial tracking
                        </p>
                    </div>
                </div>

                <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 shrink-0">
                    <button
                        onClick={() => setActiveTab('issue')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'issue' ? 'bg-white text-[#044D3A] shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        <PlusCircle className="w-4 h-4" />
                        <span>Issue Certificate</span>
                    </button>
                    <button
                        onClick={() => setActiveTab('history')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${activeTab === 'history' ? 'bg-white text-[#044D3A] shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                        <History className="w-4 h-4" />
                        <span>Issued Log ({history.length})</span>
                    </button>
                </div>
            </div>

            {successToast && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>{successToast}</span>
                    </div>
                    <button onClick={() => setSuccessToast('')}>✕</button>
                </div>
            )}

            {error && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                </div>
            )}

            {activeTab === 'issue' ? (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs lg:col-span-1">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                            <UserCheck className="w-4 h-4 text-[#044D3A]" />
                            1. Select Student &amp; Class
                        </h3>

                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Standard</label>
                                <div className="relative">
                                    <select
                                        value={selectedStd}
                                        onChange={(e) => setSelectedStd(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                                    >
                                        {STANDARDS.map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Division</label>
                                <div className="relative">
                                    <select
                                        value={selectedDivision}
                                        onChange={(e) => setSelectedDivision(e.target.value)}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-2 text-xs font-bold text-slate-800 appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                                    >
                                        {DIVISIONS.map((d) => (
                                            <option key={d} value={d}>{d}</option>
                                        ))}
                                    </select>
                                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                                </div>
                            </div>
                        </div>

                        <div className="relative pt-1">
                            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 translate-y-0.5" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search student or GR No..."
                                className="w-full pl-9 pr-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                            />
                        </div>

                        <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1">
                            {loadingStudents ? (
                                <div className="py-12 text-center text-slate-400">
                                    <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#044D3A]" />
                                    <span className="text-xs mt-2 block">Loading class students...</span>
                                </div>
                            ) : filteredStudents.length === 0 ? (
                                <div className="py-10 text-center text-xs text-slate-400">No students found in {selectedStd} • {selectedDivision}.</div>
                            ) : (
                                filteredStudents.map((st) => {
                                    const name = st.full_name || `${st.first_name || ''} ${st.last_name || ''}`.trim();
                                    const isSelected = selectedStudent?.student_id === st.student_id;
                                    return (
                                        <div
                                            key={st.student_id}
                                            onClick={() => setSelectedStudent(st)}
                                            className={`p-3 rounded-xl border text-xs cursor-pointer transition-all ${isSelected
                                                    ? 'border-[#044D3A] bg-[#EAF8F4] font-bold text-[#044D3A] shadow-xs'
                                                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                                }`}
                                        >
                                            <div className="font-bold">{name}</div>
                                            <div className="text-[10px] text-slate-400 font-mono mt-0.5 flex justify-between">
                                                <span>GR: {st.gr_no}</span>
                                                <span>Roll: {st.roll_no || '—'}</span>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>

                    <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-5 shadow-xs lg:col-span-2 flex flex-col justify-between">
                        <div className="space-y-4">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                                <FileText className="w-4 h-4 text-[#044D3A]" />
                                2. Certificate Details &amp; Preview Settings
                            </h3>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Serial Ref. No.</label>
                                    <input
                                        type="text"
                                        value={nextRefNo}
                                        onChange={(e) => setNextRefNo(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono font-bold text-slate-800"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Issue Date</label>
                                    <input
                                        type="date"
                                        value={issueDate}
                                        onChange={(e) => setIssueDate(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800"
                                    />
                                </div>

                                <div>
                                    <label className="block text-[11px] font-bold uppercase text-slate-500 mb-1">Place</label>
                                    <input
                                        type="text"
                                        value={place}
                                        onChange={(e) => setPlace(e.target.value)}
                                        className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 uppercase"
                                    />
                                </div>
                            </div>

                            <div className="border border-slate-200 bg-slate-50/70 rounded-2xl p-4 sm:p-6 space-y-3 font-serif text-sm">
                                <div className="text-center border-b border-slate-300 pb-3">
                                    <h4 className="font-bold text-base">H. M. Y. MATRU ENGLISH SCHOOL</h4>
                                    <p className="text-[10px] text-slate-600">Hafiz Nagar, Dargah Diwan Shah, Narpoli, Bhiwandi-421305</p>
                                </div>

                                <div className="flex justify-between text-xs font-bold font-sans">
                                    <span>Ref. No.: {nextRefNo}</span>
                                    <span>Date: {issueDate}</span>
                                </div>

                                <div className="text-center font-bold underline text-xs tracking-wide">
                                    BONAFIDE AND CHARACTER CERTIFICATE
                                </div>

                                <div className="text-xs space-y-2 leading-relaxed">
                                    <p>
                                        This is to certify that <span className="font-bold underline">{selectedStudent ? (selectedStudent.full_name || `${selectedStudent.first_name || ''} ${selectedStudent.last_name || ''}`) : '[ Select Student ]'}</span>
                                        {' '}is a bonafide student of this institute. He / She is studying in <span className="font-bold underline">{selectedStudent?.std || selectedStd}</span> class during academic year <span className="font-bold underline">{academicYear}</span>.
                                    </p>
                                    <p>
                                        His / Her Date of Birth: <span className="font-bold underline">{formatDate(selectedStudent?.dob || selectedStudent?.date_of_birth)}</span>
                                    </p>
                                    <p>
                                        His / Her Place of Birth: <span className="font-bold underline">{selectedStudent?.birth_place || selectedStudent?.place_of_birth || '________________'}</span>
                                    </p>
                                    <p>
                                        His / Her Caste: <span className="font-bold underline">{selectedStudent?.caste || selectedStudent?.category || '________________'}</span>
                                    </p>
                                    <p>He / She bears a good moral character.</p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={handlePrintAndIssue}
                                disabled={!selectedStudent || issuing}
                                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#044D3A] hover:bg-[#06634b] text-white text-xs font-bold shadow-md transition cursor-pointer disabled:opacity-50"
                            >
                                {issuing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Printer className="w-4 h-4" />}
                                <span>Print &amp; Issue Certificate</span>
                            </button>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs">
                    {loadingHistory ? (
                        <div className="py-20 text-center text-slate-400">
                            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#044D3A]" />
                            <span className="text-xs mt-2 block">Loading certificate audit logs...</span>
                        </div>
                    ) : history.length === 0 ? (
                        <div className="py-16 text-center text-xs text-slate-400">No certificates issued yet.</div>
                    ) : (
                        <div className="overflow-x-auto m-4 sm:m-6 mt-0">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <th className="py-3 px-4">Ref. No.</th>
                                        <th className="py-3 px-4">Student Name</th>
                                        <th className="py-3 px-4">Standard</th>
                                        <th className="py-3 px-4">Issue Date</th>
                                        <th className="py-3 px-4">Place</th>
                                        <th className="py-3 px-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium">
                                    {history.map((row) => (
                                        <tr key={row.certificate_id} className="hover:bg-slate-50/70">
                                            <td className="py-3.5 px-4 font-mono font-bold text-slate-800">{row.ref_no}</td>
                                            <td className="py-3.5 px-4 font-bold text-slate-900">{row.full_name}</td>
                                            <td className="py-3.5 px-4 text-slate-600">{row.std} • {row.division || 'Div A'}</td>
                                            <td className="py-3.5 px-4 text-slate-600">{row.issue_date ? row.issue_date.slice(0, 10) : '—'}</td>
                                            <td className="py-3.5 px-4 text-slate-600">{row.place}</td>
                                            <td className="py-3.5 px-4 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => handleReprint(row)}
                                                    className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
                                                >
                                                    Re-Print
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}