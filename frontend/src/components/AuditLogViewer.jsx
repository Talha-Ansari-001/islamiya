import { useState, useEffect, useCallback } from 'react';
import { FileSpreadsheet, Loader2, Search, Activity } from 'lucide-react';
import api from '../api';

export default function AuditLogViewer() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/auth/audit-logs');
      setLogs(res.data || []);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const filteredLogs = logs.filter(
    (log) =>
      log.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action_type?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.target_entity?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#0F172A] tracking-tight">System Audit Logs</h2>
            <p className="text-[10px] text-[#475569] font-medium mt-0.5">
              Comprehensive activity tracker recording logins, changes, and modifications with before/after state
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-3 h-3 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search action, user..."
            className="w-full pl-8 pr-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm">
        {loading ? (
          <div className="py-12 text-center text-[#475569]">
            <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#044D3A]" />
            <span className="text-[10px] mt-2 block font-medium">Loading audit logs...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="py-12 text-center text-[#475569] text-[10px]">No audit logs found.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[10px] border-collapse">
              <thead>
                <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-medium uppercase tracking-tight text-[#475569]">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Action Type</th>
                  <th className="py-3 px-4">Target Entity</th>
                  <th className="py-3 px-4">Changes (Before / After)</th>
                  <th className="py-3 px-4">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] font-medium">
                {filteredLogs.map((log) => (
                  <tr key={log.log_id} className="hover:bg-[#F8FAFC]/50">
                    <td className="py-3 px-4 font-mono text-[#475569]">
                      {new Date(log.created_at).toLocaleString('en-GB')}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#0F172A]">{log.username || 'System'}</td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2.5 py-1 rounded-lg text-[10px] font-medium bg-[#F1F5F9] text-[#475569] border border-[#E2E8F0]">
                        {log.action_type}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#475569]">{log.target_entity || '—'} (ID: {log.target_id || '—'})</td>
                    <td className="py-3 px-4 font-mono text-[10px] text-[#475569] max-w-xs truncate">
                      {log.before_data || log.after_data ? (
                        <div className="space-y-1">
                          {log.before_data && <div><span className="text-[#B91C1C] font-bold">Before:</span> {JSON.stringify(log.before_data)}</div>}
                          {log.after_data && <div><span className="text-[#044D3A] font-bold">After:</span> {JSON.stringify(log.after_data)}</div>}
                        </div>
                      ) : (
                        <span className="text-[#94A3B8]">No data payload</span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#475569]">{log.ip_address}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
