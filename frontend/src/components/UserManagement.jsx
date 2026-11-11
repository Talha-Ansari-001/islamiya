import { useState, useEffect, useCallback } from 'react';
import { Shield, UserPlus, Users, Loader2, CheckCircle2, AlertCircle, ChevronDown, Lock } from 'lucide-react';
import api from '../api';

const ROLES = [
  { value: 'staff', label: 'Principal (Directory, Exports, Marks, Certificates)' },
  { value: 'accountant', label: 'Accountant (Fees, Register, Certificates)' },
  { value: 'admin', label: 'Admin (Full ERP Access)' },
];

export default function UserManagement() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('staff');

  const [resettingUserId, setResettingUserId] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data || []);
    } catch (err) {
      console.error('Failed to load users:', err);
      setError(err.response?.data?.error || 'Failed to fetch ERP users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim() || !fullName.trim()) {
      setError('Please fill in all required user fields.');
      return;
    }

    setSubmitting(true);
    setError('');
    setSuccess('');

    try {
      await api.post('/auth/users', {
        username: username.trim(),
        password,
        role,
        full_name: fullName.trim(),
      });

      setSuccess(`User ${username} created`);
      setUsername('');
      setPassword('');
      setFullName('');
      setRole('staff');
      fetchUsers();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Failed to create user:', err);
      setError(err.response?.data?.error || 'Failed to create user account.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (userId) => {
    if (!newPassword || newPassword.trim().length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    try {
      await api.put(`/auth/users/${userId}/reset-password`, { new_password: newPassword });
      setSuccess('Password updated');
      setResettingUserId(null);
      setNewPassword('');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to reset password.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-[#044D3A] text-white flex items-center justify-center shadow-sm">
          <Shield className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-[#0F172A] tracking-tight">User Management & Roles</h2>
          <p className="text-[10px] text-[#475569] font-medium mt-0.5">
            Create individual ERP accounts and configure role-based permissions
          </p>
        </div>
      </div>

      {success && (
        <div className="p-4 rounded-lg bg-[#ECFDF5] border border-[#044D3A]/20 text-[#044D3A] text-[10px] font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-3 h-3 text-[#044D3A]" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-lg bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[10px] font-medium flex items-center gap-2">
          <AlertCircle className="w-3 h-3 shrink-0 text-[#B91C1C]" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 shadow-sm lg:col-span-1 space-y-4">
          <h3 className="text-[10px] font-medium text-[#475569] uppercase tracking-tight flex items-center gap-2">
            <UserPlus className="w-3 h-3 text-[#044D3A]" />
            Create New Account
          </h3>

          <form onSubmit={handleCreateUser} className="space-y-3">
            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. rahul_staff"
                className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                required
              />
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Password</label>
              <div className="relative">
                <Lock className="w-3 h-3 text-[#475569] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-8 pr-3 py-2 bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg text-[10px] font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-medium text-[#475569] mb-1 uppercase tracking-tight">Role Assignment</label>
              <div className="relative">
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                  className="w-full bg-[#F8FAFC] border border-[#E2E8F0] rounded-lg px-3 py-2 text-[10px] font-medium text-[#0F172A] appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                >
                  <option value="staff">Principal</option>
                  <option value="accountant">Accountant</option>
                  <option value="admin">Admin</option>
                </select>
                <ChevronDown className="w-3 h-3 text-[#475569] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 rounded-lg bg-[#044D3A] hover:bg-[#033c2d] text-white text-[10px] font-medium shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-3 h-3 animate-spin" /> : <span>Create Account</span>}
            </button>
          </form>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden shadow-sm lg:col-span-2">
          <div className="p-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <h3 className="text-[10px] font-medium text-[#475569] uppercase tracking-tight flex items-center gap-2">
              <Users className="w-3 h-3 text-[#044D3A]" />
              Active System Accounts ({users.length})
            </h3>
          </div>

          {loading ? (
            <div className="py-12 text-center text-[#475569]">
              <Loader2 className="w-5 h-5 animate-spin mx-auto text-[#044D3A]" />
              <span className="text-[10px] mt-2 block font-medium">Loading ERP users...</span>
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-[#475569] text-[10px]">No users found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-[#F8FAFC] border-b border-[#E2E8F0] text-[10px] font-medium uppercase tracking-tight text-[#475569]">
                    <th className="py-3 px-4">Name</th>
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Created Date</th>
                    <th className="py-3 px-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E8F0] font-medium">
                  {users.map((u) => (
                    <tr key={u.user_id} className="hover:bg-[#F8FAFC]/50">
                      <td className="py-3 px-4 font-medium text-[#0F172A]">{u.full_name}</td>
                      <td className="py-3 px-4 font-mono text-[#475569]">{u.username}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-medium ${u.role === 'admin'
                            ? 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'
                            : u.role === 'accountant'
                              ? 'bg-[#F0FDFA] text-[#0F766E] border border-[#0F766E]/20'
                              : 'bg-[#ECFDF5] text-[#044D3A] border border-[#044D3A]/20'
                          }`}
                        >
                          {u.role === 'staff' ? 'Principal' : u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#475569] text-[10px]">
                        {new Date(u.created_at).toLocaleDateString('en-GB')}
                      </td>
                      <td className="py-3 px-4">
                        {resettingUserId === u.user_id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="password"
                              placeholder="New pass..."
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              className="w-28 px-2 py-1 bg-[#F8FAFC] border border-[#94A3B8] rounded-lg text-[10px]"
                            />
                            <button
                              onClick={() => handleResetPassword(u.user_id)}
                              className="px-2 py-1 bg-[#044D3A] text-white rounded-lg text-[10px] font-medium cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setResettingUserId(null)}
                              className="px-2 py-1 bg-[#F1F5F9] text-[#0F172A] rounded-lg text-[10px] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => { setResettingUserId(u.user_id); setNewPassword(''); }}
                            className="text-[10px] text-[#044D3A] font-medium hover:underline cursor-pointer"
                          >
                            Reset Password
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
