import { Fragment, useState, useEffect, useCallback, useRef } from 'react';
import { Activity, Loader2, Search, RefreshCw, ChevronRight, ChevronDown, AlertCircle } from 'lucide-react';
import api from '../api';

const PAGE_SIZE = 25;
// Never show these values on screen, even if the server sends them.
const SENSITIVE = /aadhaar|password|token|secret|_iv$|^iv$/i;

// The payload can arrive as an object, a JSON string, or a doubly encoded string.
const parseData = (raw) => {
  let value = raw;
  for (let i = 0; i < 2 && typeof value === 'string'; i += 1) {
    try { value = JSON.parse(value); } catch { break; }
  }
  if (value === null || value === undefined || value === '') return null;
  return typeof value === 'object' && !Array.isArray(value) ? value : { value };
};

const toTitle = (text = '') =>
  String(text).toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase());

const display = (key, value) => {
  if (value === undefined || value === null || value === '') return '—';
  if (SENSITIVE.test(key)) return '•••••• (hidden)';
  if (typeof value === 'object') {
    return JSON.stringify(value, (k, v) => (k && SENSITIVE.test(k) ? '(hidden)' : v));
  }
  return String(value);
};

// Turns the browser's user-agent text into something readable.
// Browsers do not share the computer's own name.
const describeDevice = (ua) => {
  if (!ua) return null;
  const find = (list) => list.find(([pattern]) => pattern.test(ua))?.[1];
  const os = find([
    [/iPhone/, 'iPhone'], [/iPad/, 'iPad'], [/Android/, 'Android'],
    [/Windows/, 'Windows'], [/CrOS/, 'ChromeOS'], [/Mac OS X/, 'Mac'], [/Linux/, 'Linux'],
  ]);
  const browser = find([
    [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\/|Opera/, 'Opera'], [/SamsungBrowser/, 'Samsung Internet'],
    [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari'],
  ]);
  if (!os && !browser) return ua.slice(0, 40);
  const type = /iPad|Tablet|Android(?!.*Mobile)/.test(ua) ? 'Tablet' : /Mobi|iPhone/.test(ua) ? 'Phone' : 'Computer';
  return { name: `${browser || 'Unknown browser'} on ${os || 'unknown system'}`, type };
};

const actionStyle = (action = '') => {
  if (/DELETE|VOID|FAIL/.test(action)) return 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]';
  if (/CREATE|COLLECT|SUCCESS/.test(action)) return 'bg-[#ECFDF5] text-[#166534] border-[#BBF7D0]';
  if (/UPDATE|EDIT|ARCHIVE|VIEW_AADHAAR/.test(action)) return 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]';
  return 'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0]';
};

const prepare = (log) => {
  const before = parseData(log.before_data);
  const after = parseData(log.after_data);
  const data = { ...before, ...after };
  const name = data.student_name || data.full_name || data.receipt_no || data.username
    || [data.first_name, data.last_name].filter(Boolean).join(' ');
  const entity = log.target_entity ? toTitle(log.target_entity).replace(/s$/, '') : '';
  const date = new Date(log.created_at);
  return {
    ...log,
    before,
    after,
    name,
    device: describeDevice(log.user_agent),
    target: entity ? `${entity}${log.target_id ? ` #${log.target_id}` : ''}` : '—',
    user: log.username || 'System',
    date,
  };
};

function Changes({ before, after }) {
  if (!before && !after) return <p className="text-xs text-[#64748B]">No extra details were recorded.</p>;
  const keys = Object.keys({ ...before, ...after });
  const both = before && after;

  return (
    <div className="max-h-80 overflow-auto rounded-lg border border-[#E2E8F0] bg-white">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-[#F1F5F9] text-[#475569]">
          <tr>
            <th className="px-3 py-2 font-medium">Field</th>
            {before && <th className="px-3 py-2 font-medium">Before</th>}
            {after && <th className="px-3 py-2 font-medium">After</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-[#E2E8F0]">
          {keys.map((key) => {
            const changed = both && key in before && key in after && JSON.stringify(before[key]) !== JSON.stringify(after[key]);
            return (
              <tr key={key} className={changed ? 'bg-[#FFFBEB]' : ''}>
                <td className="px-3 py-1.5 font-medium text-[#334155]">{toTitle(key)}</td>
                {before && <td className="break-all px-3 py-1.5 text-[#475569]">{display(key, before[key])}</td>}
                {after && <td className="break-all px-3 py-1.5 text-[#0F172A]">{display(key, after[key])}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

const controlClass =
  'h-10 rounded-lg border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#044D3A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20';

export default function AuditLogViewer() {
  const [logs, setLogs] = useState([]);
  const [total, setTotal] = useState(0);
  const [options, setOptions] = useState({ actions: [], users: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', action: '', user: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState(null);
  const requestRef = useRef(0);

  const fetchLogs = useCallback(async () => {
    const id = ++requestRef.current;
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/auth/audit-logs', { params: { ...filters, page, limit: PAGE_SIZE } });
      if (id !== requestRef.current) return; // a newer request has started
      setLogs(data.rows.map(prepare));
      setTotal(data.total);
      setOptions({ actions: data.actions, users: data.users });
    } catch (err) {
      if (id !== requestRef.current) return;
      console.error('Failed to fetch audit logs:', err);
      setLogs([]);
      setTotal(0);
      setError(err.response?.data?.error || 'Could not load audit logs.');
    } finally {
      if (id === requestRef.current) setLoading(false);
    }
  }, [filters, page]);

  // Short delay so typing in the search box does not send a request per key.
  useEffect(() => {
    const timeout = setTimeout(fetchLogs, 250);
    return () => clearTimeout(timeout);
  }, [fetchLogs]);

  const setFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
    setOpenId(null);
  };

  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const hasFilters = Object.values(filters).some(Boolean);
  const clearFilters = () => {
    setFilters({ search: '', action: '', user: '', from: '', to: '' });
    setPage(1);
  };
  const goTo = (next) => {
    setPage(next);
    setOpenId(null);
  };
  const pageButton = 'rounded-lg border border-[#CBD5E1] px-3 py-1.5 font-medium text-[#334155] hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer';

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#044D3A] text-white">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-xl font-semibold tracking-tight text-[#0F172A]">Audit Logs</h2>
            <p className="text-xs text-[#475569]">Who did what, and when. Click a row to see the details.</p>
          </div>
        </div>
        <button type="button" onClick={fetchLogs} disabled={loading} className={`${controlClass} flex shrink-0 items-center gap-2 font-medium disabled:opacity-60 cursor-pointer`}>
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-[#E2E8F0] bg-white p-3 lg:grid-cols-6">
        <div className="relative col-span-2">
          <Search className="absolute left-3 top-1/2 w-4 h-4 -translate-y-1/2 text-[#64748B]" />
          <input type="search" aria-label="Search logs" placeholder="Search name, ID, action, IP…" value={filters.search} onChange={(e) => setFilter('search', e.target.value)} className={`${controlClass} w-full pl-9`} />
        </div>
        <select aria-label="Filter by action" value={filters.action} onChange={(e) => setFilter('action', e.target.value)} className={controlClass}>
          <option value="">All actions</option>
          {options.actions.map((a) => <option key={a} value={a}>{toTitle(a)}</option>)}
        </select>
        <select aria-label="Filter by user" value={filters.user} onChange={(e) => setFilter('user', e.target.value)} className={controlClass}>
          <option value="">All users</option>
          {options.users.map((u) => <option key={u} value={u}>{u}</option>)}
        </select>
        <input type="date" aria-label="From date" title="From date" value={filters.from} onChange={(e) => setFilter('from', e.target.value)} className={controlClass} />
        <input type="date" aria-label="To date" title="To date" value={filters.to} onChange={(e) => setFilter('to', e.target.value)} className={controlClass} />
      </div>

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#B91C1C]">
          <AlertCircle className="w-4 h-4 shrink-0" /> {error}
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
        {loading ? (
          <div className="py-16 text-center text-sm text-[#475569]">
            <Loader2 className="mx-auto mb-2 w-6 h-6 animate-spin text-[#044D3A]" /> Loading audit logs…
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-sm text-[#475569]">
            {error ? 'Press Refresh to try again.' : 'No audit logs found.'}
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="mx-auto mt-2 block font-medium text-[#044D3A] underline cursor-pointer">Clear filters</button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-xs text-[#475569]">
                <tr>
                  <th className="w-10 px-3 py-3"><span className="sr-only">Details</span></th>
                  <th className="px-3 py-3 font-medium">Date & time</th>
                  <th className="px-3 py-3 font-medium">User</th>
                  <th className="px-3 py-3 font-medium">Action</th>
                  <th className="px-3 py-3 font-medium">Record</th>
                  <th className="px-3 py-3 font-medium">Device & IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {logs.map((log) => {
                  const open = openId === log.log_id;
                  const toggle = () => setOpenId(open ? null : log.log_id);
                  return (
                    <Fragment key={log.log_id}>
                      <tr onClick={toggle} className={`cursor-pointer hover:bg-[#F8FAFC] ${open ? 'bg-[#F8FAFC]' : ''}`}>
                        <td className="px-3 py-2.5">
                          <button type="button" aria-expanded={open} aria-label="Show details" onClick={(e) => { e.stopPropagation(); toggle(); }} className="rounded p-1 text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#044D3A] cursor-pointer">
                            {open ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <div className="text-[#0F172A]">{log.date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</div>
                          <div className="text-xs text-[#64748B]">{log.date.toLocaleTimeString('en-IN')}</div>
                        </td>
                        <td className="px-3 py-2.5 font-medium text-[#0F172A]">{log.user}</td>
                        <td className="whitespace-nowrap px-3 py-2.5">
                          <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-medium ${actionStyle(log.action_type)}`}>{toTitle(log.action_type)}</span>
                        </td>
                        <td className="px-3 py-2.5">
                          <div className="text-[#0F172A]">{log.name || log.target}</div>
                          {log.name && <div className="text-xs text-[#64748B]">{log.target}</div>}
                        </td>
                        <td className="whitespace-nowrap px-3 py-2.5" title={log.user_agent || undefined}>
                          <div className="text-[#0F172A]">
                            {log.device ? log.device.name ?? log.device : <span className="text-[#94A3B8]">Device not recorded</span>}
                          </div>
                          <div className="text-xs text-[#64748B]">
                            {log.device?.type ? `${log.device.type} • ` : ''}
                            {log.ip_address === '::1' || log.ip_address === '127.0.0.1' ? 'Local' : log.ip_address || '—'}
                          </div>
                        </td>
                      </tr>
                      {open && (
                        <tr className="bg-[#F8FAFC]">
                          <td colSpan={6} className="px-4 pb-4 pt-1">
                            <Changes before={log.before} after={log.after} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {!loading && logs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0] px-4 py-3 text-xs text-[#475569]">
            <span>{(page - 1) * PAGE_SIZE + 1}–{(page - 1) * PAGE_SIZE + logs.length} of {total} entries</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1} onClick={() => goTo(page - 1)} className={pageButton}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages} onClick={() => goTo(page + 1)} className={pageButton}>Next</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}