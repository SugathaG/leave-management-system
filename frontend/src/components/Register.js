import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

const DEPARTMENTS = [
  'Computer Science', 'Information Technology', 'Electronics',
  'Electrical', 'Mechanical', 'Civil', 'Chemical', 'Biotechnology'
];

const roles = [
  { id: 'student', label: 'Student',  icon: '🎓' },
  { id: 'advisor', label: 'Advisor',  icon: '👨‍🏫' },
  { id: 'hod',     label: 'HOD',      icon: '🏛️' },
];

const EyeIcon = ({ open }) => open
  ? <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
  : <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21"/></svg>;

export default function Register() {
  const [role, setRole] = useState('student');
  const [formData, setFormData] = useState({
    name: '', department: '', email: '', password: '', confirmPassword: '',
    registerNumber: '', facultyId: ''
  });
  const [showPw, setShowPw] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError]    = useState('');
  const [loading, setLoading] = useState(false);

  const { register, isAuthenticated } = useAuth();
  const { isDark, toggleTheme }       = useTheme();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated) navigate('/dashboard', { replace: true });
  }, [isAuthenticated, navigate]);

  const change = e => setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) return setError('Passwords do not match');
    if (formData.password.length < 6) return setError('Password must be at least 6 characters');
    if (role === 'student' && !formData.registerNumber.trim()) return setError('Register number is required');
    if (role !== 'student' && !formData.facultyId.trim()) return setError('Faculty ID is required');

    setLoading(true);
    const result = await register({ ...formData, role });
    setLoading(false);

    if (result.success) navigate('/dashboard');
    else setError(result.error || 'Registration failed.');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-indigo-50 to-purple-50 dark:from-gray-950 dark:via-gray-900 dark:to-indigo-950 px-4 py-10">
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 p-2.5 rounded-xl bg-white dark:bg-gray-800 shadow-md border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:scale-110 transition-transform z-50"
      >
        {isDark ? '☀️' : '🌙'}
      </button>

      <div className="w-full max-w-lg animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-indigo mb-4 shadow-lg shadow-indigo-200 dark:shadow-indigo-900">
            <span className="text-3xl">🏫</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Create Account</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1 text-sm">Join the Leave Management System</p>
        </div>

        <div className="card p-8">
          {/* Role Tabs */}
          <div className="mb-6">
            <p className="form-label">Register as</p>
            <div className="grid grid-cols-3 gap-2">
              {roles.map(r => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => { setRole(r.id); setError(''); }}
                  className={`flex flex-col items-center py-3 rounded-xl border-2 text-xs font-semibold transition-all duration-200 ${
                    role === r.id
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300'
                      : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-indigo-300'
                  }`}
                >
                  <span className="text-xl mb-1">{r.icon}</span>
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Name */}
            <div>
              <label htmlFor="reg-name" className="form-label">Full Name</label>
              <input id="reg-name" name="name" type="text" required value={formData.name} onChange={change} placeholder="Enter your full name" className="form-input" />
            </div>

            {/* Department */}
            <div>
              <label htmlFor="reg-dept" className="form-label">Department</label>
              <select id="reg-dept" name="department" required value={formData.department} onChange={change} className="form-input">
                <option value="">Select Department</option>
                {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>

            {/* Role-specific ID */}
            {role === 'student' ? (
              <div>
                <label htmlFor="reg-regno" className="form-label">Register Number</label>
                <input id="reg-regno" name="registerNumber" type="text" required value={formData.registerNumber} onChange={change} placeholder="e.g. 22CS001" className="form-input" />
              </div>
            ) : (
              <div>
                <label htmlFor="reg-fid" className="form-label">Faculty ID</label>
                <input id="reg-fid" name="facultyId" type="text" required value={formData.facultyId} onChange={change} placeholder="e.g. FAC001" className="form-input" />
              </div>
            )}

            {/* Email */}
            <div>
              <label htmlFor="reg-email" className="form-label">Email Address</label>
              <input id="reg-email" name="email" type="email" required value={formData.email} onChange={change} placeholder="Enter email address" className="form-input" />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="reg-password" className="form-label">Password</label>
              <div className="relative">
                <input
                  id="reg-password" name="password"
                  type={showPw ? 'text' : 'password'}
                  required minLength={6}
                  value={formData.password} onChange={change}
                  placeholder="Minimum 6 characters"
                  className="form-input pr-11"
                />
                <button type="button" onClick={() => setShowPw(!showPw)} className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <EyeIcon open={showPw} />
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label htmlFor="reg-confirm" className="form-label">Confirm Password</label>
              <div className="relative">
                <input
                  id="reg-confirm" name="confirmPassword"
                  type={showConfirm ? 'text' : 'password'}
                  required value={formData.confirmPassword} onChange={change}
                  placeholder="Re-enter your password"
                  className="form-input pr-11"
                />
                <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="absolute inset-y-0 right-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                  <EyeIcon open={showConfirm} />
                </button>
              </div>
            </div>

            {/* Error */}
            {error && (
              <div className="alert-error">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
              {loading ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                  </svg>
                  Creating account...
                </span>
              ) : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-500 dark:text-gray-400 mt-6">
            Already have an account?{' '}
            <Link to="/login" className="text-indigo-600 dark:text-indigo-400 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
