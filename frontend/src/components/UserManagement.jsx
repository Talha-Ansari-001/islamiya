import { useState, useEffect, useCallback } from 'react';
import { Shield, UserPlus, Users, Loader2, CheckCircle2, AlertCircle, ChevronDown, Lock } from 'lucide-react';
import api from '../api';

const ROLES = [
    { value: 'staff', label: 'Staff (Directory, Exports, Marks, Certificates)' },
    { value: 'accountant', label: 'Accountant (Fees, Register, Certificates)' },
    { value: 'admin', label: 'Admin (Full ERP Access)' },
];

export default function UserManagement() {
    const [users, setUsers] = useState([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');

    // New User Form State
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

            setSuccess(`User "${username}" created successfully!`);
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
            setSuccess('Password updated successfully!');
            setResettingUserId(null);
            setNewPassword('');
            setTimeout(() => setSuccess(''), 4000);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to reset password.');
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-xs flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#044D3A] text-white flex items-center justify-center shadow-md">
                    <Shield className="w-6 h-6" />
                </div>
                <div>
                    <h2 className="text-xl font-bold tracking-tight text-slate-800">User Management &amp; Roles</h2>
                    <p className="text-xs text-slate-500 font-medium mt-0.5">
                        Create individual ERP accounts and configure role-based permissions
                    </p>
                </div>
            </div>

            {success && (
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{success}</span>
                </div>
            )}

            {error && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                    <span>{error}</span>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Create User Form */}
                <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 shadow-xs lg:col-span-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <UserPlus className="w-4 h-4 text-[#044D3A]" />
                        Create New Account
                    </h3>

                    <form onSubmit={handleCreateUser} className="space-y-4">
                        <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Full Name</label>
                            <input
                                type="text"
                                value={fullName}
                                onChange={(e) => setFullName(e.target.value)}
                                placeholder="e.g. Rahul Sharma"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Username</label>
                            <input
                                type="text"
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                placeholder="e.g. rahul_staff"
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                                required
                            />
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Password</label>
                            <div className="relative">
                                <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="••••••••"
                                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                                    required
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-[10px] font-bold uppercase text-slate-400 mb-1">Role Assignment</label>
                            <div className="relative">
                                <select
                                    value={role}
                                    onChange={(e) => setRole(e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 appearance-none focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A] cursor-pointer"
                                >
                                    <option value="staff">Staff</option>
                                    <option value="accountant">Accountant</option>
                                    <option value="admin">Admin</option>
                                </select>
                                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 rounded-xl bg-[#044D3A] hover:bg-[#06634b] text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                        >
                            {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Create Account</span>}
                        </button>
                    </form>
                </div>

                {/* User List Table */}
                <div className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs lg:col-span-2">
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between">
                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                            <Users className="w-4 h-4 text-[#044D3A]" />
                            Active System Accounts ({users.length})
                        </h3>
                    </div>

                    {loading ? (
                        <div className="py-20 text-center text-slate-400">
                            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#044D3A]" />
                            <span className="text-xs mt-2 block">Loading ERP users...</span>
                        </div>
                    ) : users.length === 0 ? (
                        <div className="py-16 text-center text-xs text-slate-400">No users found.</div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                                <thead>
                                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                        <th className="py-3 px-4">Name</th>
                                        <th className="py-3 px-4">Username</th>
                                        <th className="py-3 px-4">Role</th>
                                        <th className="py-3 px-4">Created Date</th>
                                        <th className="py-3 px-4">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 font-medium">
                                    {users.map((u) => (
                                        <tr key={u.user_id} className="hover:bg-slate-50/70">
                                            <td className="py-3.5 px-4 font-bold text-slate-900">{u.full_name}</td>
                                            <td className="py-3.5 px-4 font-mono text-slate-600">{u.username}</td>
                                            <td className="py-3.5 px-4">
                                                <span
                                                    className={`inline-block px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider ${u.role === 'admin'
                                                        ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                                        : u.role === 'accountant'
                                                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        }`}
                                                >
                                                    {u.role}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-slate-500 text-[11px]">
                                                {new Date(u.created_at).toLocaleDateString('en-GB')}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                {resettingUserId === u.user_id ? (
                                                    <div className="flex items-center gap-1.5">
                                                        <input
                                                            type="password"
                                                            placeholder="New pass..."
                                                            value={newPassword}
                                                            onChange={(e) => setNewPassword(e.target.value)}
                                                            className="w-28 px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-xs"
                                                        />
                                                        <button
                                                            onClick={() => handleResetPassword(u.user_id)}
                                                            className="px-2 py-1 bg-[#044D3A] text-white rounded-lg text-[10px] font-bold cursor-pointer"
                                                        >
                                                            Save
                                                        </button>
                                                        <button
                                                            onClick={() => setResettingUserId(null)}
                                                            className="px-2 py-1 bg-slate-200 text-slate-700 rounded-lg text-[10px] cursor-pointer"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        onClick={() => { setResettingUserId(u.user_id); setNewPassword(''); }}
                                                        className="text-xs text-[#044D3A] font-bold hover:underline cursor-pointer"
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