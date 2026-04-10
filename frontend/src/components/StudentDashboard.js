import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import AcademicCalendar from './AcademicCalendar';

const StatusBadge = ({ status }) => {
  const map = {
    pending:          { cls: 'badge-pending',          label: '⏳ Pending' },
    advisor_approved: { cls: 'badge-advisor-approved', label: '✅ Advisor Approved' },
    hod_approved:     { cls: 'badge-hod-approved',     label: '🎉 Approved' },
    rejected:         { cls: 'badge-rejected',         label: '❌ Rejected' },
    cancelled:        { cls: 'badge-cancelled',        label: '🚫 Cancelled' },
  };
  const s = map[status] || { cls: 'badge-cancelled', label: status };
  return <span className={s.cls}>{s.label}</span>;
};

const StatCard = ({ icon, label, value, color }) => (
  <div className="stat-card">
    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl ${color}`}>
      {icon}
    </div>
    <p className="text-2xl font-bold text-gray-900 dark:text-white mt-1">{value}</p>
    <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{label}</p>
  </div>
);

export default function StudentDashboard() {
  const [leaves, setLeaves]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [notification, setNotification] = useState(null);
  const { user }  = useAuth();
  const navigate  = useNavigate();

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await axios.get('/leaves/my-leaves');
      setLeaves(res.data.leaves || []);
    } catch {
      setNotification({ type: 'error', msg: 'Failed to load leave history.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const handleCancel = async (leaveId) => {
    if (!window.confirm('Cancel this leave request?')) return;
    try {
      await axios.put(`/leaves/cancel/${leaveId}`);
      setNotification({ type: 'success', msg: 'Leave request cancelled.' });
      fetchLeaves();
    } catch (err) {
      setNotification({ type: 'error', msg: err.response?.data?.message || 'Could not cancel.' });
    }
  };

  const downloadReport = () => {
    const lines = [
      'LEAVE REPORT',
      `Student: ${user?.name} (${user?.registerNumber})`,
      `Department: ${user?.department}`,
      `Generated: ${new Date().toLocaleString('en-IN')}`,
      '─'.repeat(60),
      '',
      ...leaves.map((l, i) => [
        `${i + 1}. Leave Type : ${l.leaveType.toUpperCase()}`,
        `   From       : ${new Date(l.fromDate).toDateString()}`,
        `   To         : ${new Date(l.toDate).toDateString()}`,
        `   Status     : ${l.status.replace('_', ' ').toUpperCase()}`,
        `   Reason     : ${l.reason}`,
        l.advisorRemarks ? `   Advisor    : ${l.advisorRemarks}` : '',
        l.hodRemarks     ? `   HOD Remark : ${l.hodRemarks}`     : '',
        '',
      ].filter(Boolean).join('\n')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `leave_report_${user?.registerNumber}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  const stats = {
    total:    leaves.length,
    pending:  leaves.filter(l => l.status === 'pending').length,
    approved: leaves.filter(l => l.status === 'hod_approved').length,
    rejected: leaves.filter(l => l.status === 'rejected').length,
  };

  const recentLeaves = leaves.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Notification */}
      {notification && (
        <div className={notification.type === 'success' ? 'alert-success' : 'alert-error'}>
          <span>{notification.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{notification.msg}</span>
          <button className="ml-auto text-xs opacity-60 hover:opacity-100" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      {/* Hero banner */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 text-white shadow-lg shadow-indigo-200 dark:shadow-indigo-900">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0]}! 🎓</h2>
            <p className="text-indigo-200 mt-1 text-sm">Reg No: {user?.registerNumber} · {user?.department}</p>
          </div>
          <button
            onClick={() => navigate('/dashboard/apply-leave')}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-indigo-700 font-bold rounded-xl text-sm hover:bg-indigo-50 transition-colors shadow-md"
          >
            <span>📝</span> Apply for Leave
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <StatCard icon="📊" label="Total Leaves"    value={stats.total}    color="bg-indigo-50 dark:bg-indigo-900/20" />
        <StatCard icon="⏳" label="Pending"         value={stats.pending}  color="bg-yellow-50 dark:bg-yellow-900/20" />
        <StatCard icon="✅" label="Approved"        value={stats.approved} color="bg-green-50 dark:bg-green-900/20" />
        <StatCard icon="❌" label="Rejected"        value={stats.rejected} color="bg-red-50 dark:bg-red-900/20" />
      </div>

      {/* Leave Status Guide */}
      <div className="card p-5">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">📚 Leave Approval Workflow</h3>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="badge-pending">⏳ Pending</span>
          <span className="text-gray-400">→</span>
          <span className="badge-advisor-approved">✅ Advisor Approved</span>
          <span className="text-gray-400">→</span>
          <span className="badge-hod-approved">🎉 HOD Approved (Final)</span>
          <span className="text-gray-300 dark:text-gray-600 mx-1">|</span>
          <span className="badge-rejected">❌ Rejected</span>
        </div>
      </div>

      {/* Main content + Calendar */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">

      {/* Recent Leaves */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800 dark:text-white">Recent Leave Requests</h3>
          <div className="flex gap-2">
            {leaves.length > 0 && (
              <button onClick={downloadReport} className="btn-secondary text-xs px-3 py-1.5 gap-1.5">
                <span>⬇️</span> Download Report
              </button>
            )}
            <button onClick={() => navigate('/dashboard/leave-history')} className="text-xs text-indigo-600 dark:text-indigo-400 hover:underline font-medium">
              View all →
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-8 text-center text-gray-400 dark:text-gray-600">
            <svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
            </svg>
            Loading leaves...
          </div>
        ) : recentLeaves.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-4xl mb-3">📭</p>
            <p className="text-gray-500 dark:text-gray-400 font-medium">No leave requests yet</p>
            <p className="text-gray-400 dark:text-gray-600 text-sm mt-1">Click "Apply for Leave" to get started</p>
          </div>
        ) : (
          <div className="table-container rounded-none rounded-b-2xl">
            <table className="w-full">
              <thead>
                <tr>
                  {['Type', 'From', 'To', 'Reason', 'Status', 'Action'].map(h => (
                    <th key={h} className="table-header">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recentLeaves.map(leave => (
                  <tr key={leave.id} className="table-row">
                    <td className="table-cell">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold ${
                        leave.leaveType === 'sick'      ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' :
                        leave.leaveType === 'casual'    ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' :
                        'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300'
                      }`}>
                        {leave.leaveType === 'sick' ? '🤒' : leave.leaveType === 'casual' ? '🏖️' : '🚨'}
                        {leave.leaveType.charAt(0).toUpperCase() + leave.leaveType.slice(1)}
                      </span>
                    </td>
                    <td className="table-cell text-xs">{new Date(leave.fromDate).toLocaleDateString('en-IN')}</td>
                    <td className="table-cell text-xs">{new Date(leave.toDate).toLocaleDateString('en-IN')}</td>
                    <td className="table-cell max-w-[150px] truncate text-xs" title={leave.reason}>{leave.reason}</td>
                    <td className="table-cell"><StatusBadge status={leave.status} /></td>
                    <td className="table-cell">
                      {leave.status === 'pending' && (
                        <button onClick={() => handleCancel(leave.id)} className="text-xs text-red-600 dark:text-red-400 hover:underline font-medium">
                          Cancel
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

        {/* Right Column: Calendar */}
        <div className="xl:col-span-1 space-y-6">
          <AcademicCalendar />
        </div>
      </div>
    </div>
  );
}
