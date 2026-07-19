import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Stethoscope, Key, Mail, RefreshCw, AlertCircle } from 'lucide-react';

const Login = () => {
  const { handleLogin } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await axios.post('/api/auth/login', { email, password });
      if (res.data.success) {
        handleLogin(res.data.token, res.data.user);
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err?.response?.data?.error || 'Authentication failed. Please verify credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-900 px-6 transition-colors duration-200">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-8 shadow-xl">
        <div className="text-center space-y-2 mb-8">
          <Link to="/" className="inline-flex items-center gap-2 font-bold text-2xl">
            <Stethoscope className="w-8 h-8" style={{ color: '#3B82F6' }} />
            <span 
              style={{
                backgroundImage: 'linear-gradient(90deg, #3B82F6 0%, #14B8A6 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              MediGuide
            </span>
          </Link>
          <p className="text-xs text-slate-400">Your Smart Healthcare Companion</p>
          <h2 className="text-xl font-semibold dark:text-white">Welcome back</h2>
          <p className="text-xs text-slate-400">Enter your credentials to control your schedule</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 text-danger-600 rounded-xl p-4 flex gap-2 text-sm dark:bg-red-950/20 dark:border-red-900 dark:text-red-400">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="john@example.com"
                className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-500 uppercase">Password</label>
            <div className="relative">
              <Key className="absolute left-3 top-3.5 w-5 h-5 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary-500 dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-3.5 rounded-xl shadow-lg hover:shadow-blue-500/10 transition-all flex items-center justify-center gap-2 text-sm mt-8"
          >
            {submitting ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Log In'}
          </button>
        </form>

        <p className="text-xs text-center text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold hover:underline" style={{ color: '#3B82F6' }}>
            Register now
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
