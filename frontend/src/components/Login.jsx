import { useState } from 'react';
import { Lock, User, Loader2, ShieldAlert } from 'lucide-react';
import { login } from '../api';

export default function Login({ onLoginSuccess, sessionMessage = '' }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please enter both username and password.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const data = await login({ username, password });
      if (data.success) {
        // JWT is now set as HttpOnly cookie by backend (C-02); store only non-sensitive user data
        localStorage.setItem('hmy_user', JSON.stringify(data.user));
        // Set an 8-hour session expiration timer for UI logout
        localStorage.setItem('hmy_session_expiry', String(Date.now() + 8 * 60 * 60 * 1000));

        onLoginSuccess(data.user);
      }
    } catch (err) {
      console.error('Login failed:', err);
      if (!err.response) {
        const isTimeout = err.code === 'ECONNABORTED' || /timeout/i.test(err.message || '');
        setError(
          isTimeout
            ? 'Server is waking up (cold start) and timed out. Please click Sign In again to retry.'
            : 'Unable to reach the server. It may be starting up or your connection was interrupted — please retry.'
        );
      } else if (err.response.status === 401) {
        setError(err.response.data?.error || 'Invalid username or password.');
      } else {
        setError(err.response.data?.error || 'Sign in failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const displayError = error || sessionMessage;

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-slate-200/90 rounded-3xl p-8 shadow-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 bg-[#044D3A] text-white rounded-2xl mx-auto flex items-center justify-center shadow-md text-xl font-black">
            H
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800">H.M.Y. Matru English School</h1>
          <p className="text-xs text-slate-500 font-medium">Sign in to your ERP account</p>
        </div>

        {displayError && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
            <span>{displayError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-username" className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Username</label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-username"
                name="username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                required
              />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#044D3A]/20 focus:border-[#044D3A]"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#044D3A] hover:bg-[#06634b] text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Sign In</span>}
          </button>
        </form>

        <div className="text-center text-[10px] text-slate-400 font-medium">
          Quantify Infotech • Secure School Management ERP
        </div>
      </div>
    </div>
  );
}