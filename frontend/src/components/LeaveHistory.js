import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';

const TYPE_META = {
  sick:      { icon: '🤒', cls: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' },
  casual:    { icon: '🏖️', cls: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' },
  emergency: { icon: '🚨', cls: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300' },
};

const STATUS_MAP = {
  pending:          { badge: 'badge-pending',          label: '⏳ Pending',          step: 0 },
  advisor_approved: { badge: 'badge-advisor-approved', label: '✅ Advisor Approved', step: 1 },
  hod_approved:     { badge: 'badge-hod-approved',     label: '🎉 Approved',         step: 2 },
  rejected:         { badge: 'badge-rejected',         label: '❌ Rejected',         step: -1 },
  cancelled:        { badge: 'badge-cancelled',        label: '🚫 Cancelled',        step: -1 },
};

function ProgressBar({ status }) {
  const s = STATUS_MAP[status] || STATUS_MAP.pending;
  if (s.step < 0) return null;
  return (
    <div className="flex items-center gap-1 mt-2">
      {['Student', 'Advisor', 'HOD'].map((step, i) => (
        <React.Fragment key={step}>
          <div className={`flex items-center gap-1 text-xs font-medium ${i <= s.step ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-300 dark:text-gray-600'}`}>
            <div className={`w-5 h-5 rounded-full flex items-center justify-center border-2 text-xs ${i <= s.step ? 'border-indigo-500 bg-indigo-500 text-white' : 'border-gray-200 dark:border-gray-700'}`}>
              {i <= s.step ? '✓' : i + 1}
            </div>
            <span className="hidden sm:inline">{step}</span>
          </div>
          {i < 2 && <div className={`flex-1 h-0.5 ${i < s.step ? 'bg-indigo-500' : 'bg-gray-200 dark:bg-gray-700'}`} />}
        </React.Fragment>
      ))}
    </div>
  );
}

function LeaveCard({ leave, onCancel }) {
  const [expanded, setExpanded] = useState(false);
  const sm = STATUS_MAP[leave.status] || STATUS_MAP.pending;
  const tm = TYPE_META[leave.leaveType] || {};
  const days = Math.ceil((new Date(leave.toDate) - new Date(leave.fromDate)) / (1000 * 60 * 60 * 24)) + 1;

  return (
    <div className="card overflow-hidden">
      <div className="p-5">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <span className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${tm.cls}`}>
              {tm.icon}
            </span>
            <div>
              <p className="font-semibold text-gray-800 dark:text-white text-sm capitalize">{leave.leaveType} Leave</p>
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                {new Date(leave.fromDate).toLocaleDateString('en-IN')} – {new Date(leave.toDate).toLocaleDateString('en-IN')} · {days} day{days > 1 ? 's' : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className={sm.badge}>{sm.label}</span>
            <button onClick={() => setExpanded(!expanded)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-lg leading-none transition-transform" style={{ transform: expanded ? 'rotate(180deg)' : 'none' }}>
              ▾
            </button>
          </div>
        </div>

        <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{leave.reason}</p>
        <ProgressBar status={leave.status} />
      </div>

      {expanded && (
        <div className="px-5 pb-5 border-t border-gray-100 dark:border-gray-700 pt-4 space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-xs text-gray-400 mb-0.5">Submitted</p>
              <p className="text-gray-700 dark:text-gray-300 font-medium">{new Date(leave.createdAt).toLocaleString('en-IN')}</p>
            </div>
            {leave.advisorActionDate && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">Advisor Decision</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">{new Date(leave.advisorActionDate).toLocaleDateString('en-IN')}</p>
              </div>
            )}
            {leave.hodActionDate && (
              <div>
                <p className="text-xs text-gray-400 mb-0.5">HOD Decision</p>
                <p className="text-gray-700 dark:text-gray-300 font-medium">{new Date(leave.hodActionDate).toLocaleDateString('en-IN')}</p>
              </div>
            )}
          </div>

          {leave.advisorRemarks && (
            <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-xl">
              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1">Advisor Remarks</p>
              <p className="text-sm text-blue-800 dark:text-blue-200 italic">"{leave.advisorRemarks}"</p>
            </div>
          )}

          {leave.hodRemarks && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 rounded-xl">
              <p className="text-xs font-semibold text-green-700 dark:text-green-300 mb-1">HOD Remarks</p>
              <p className="text-sm text-green-800 dark:text-green-200 italic">"{leave.hodRemarks}"</p>
            </div>
          )}

          {leave.status === 'pending' && (
            <button
              onClick={() => onCancel(leave.id)}
              className="btn-danger text-xs py-2 px-4"
            >
              🚫 Cancel Request
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function LeaveHistory() {
  const [leaves, setLeaves]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [notification, setNotification] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType]     = useState('all');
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

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this leave request?')) return;
    try {
      await axios.put(`/leaves/cancel/${id}`);
      setNotification({ type: 'success', msg: 'Leave request cancelled.' });
      fetchLeaves();
    } catch (err) {
      setNotification({ type: 'error', msg: err.response?.data?.message || 'Could not cancel.' });
    }
  };

  const downloadReport = () => {
    const lines = [
      'MY LEAVE HISTORY REPORT',
      `Student : ${user?.name}`,
      `Reg No  : ${user?.registerNumber}`,
      `Dept    : ${user?.department}`,
      `Date    : ${new Date().toLocaleString('en-IN')}`,
      '─'.repeat(60), '',
      ...filtered.map((l, i) => [
        `${i + 1}. ${l.leaveType.toUpperCase()} LEAVE`,
        `   Period   : ${new Date(l.fromDate).toDateString()} → ${new Date(l.toDate).toDateString()}`,
        `   Status   : ${l.status.replace('_', ' ').toUpperCase()}`,
        `   Reason   : ${l.reason}`,
        l.advisorRemarks ? `   Advisor  : ${l.advisorRemarks}` : '',
        l.hodRemarks     ? `   HOD      : ${l.hodRemarks}`     : '',
        '',
      ].filter(Boolean).join('\n')),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = `leave_history_${user?.registerNumber}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  const filtered = leaves.filter(l => {
    const okStatus = filterStatus === 'all' || l.status === filterStatus;
    const okType   = filterType   === 'all' || l.leaveType === filterType;
    return okStatus && okType;
  });

  // Summary counts
  const summary = {
    total:    leaves.length,
    pending:  leaves.filter(l => l.status === 'pending').length,
    approved: leaves.filter(l => l.status === 'hod_approved').length,
    rejected: leaves.filter(l => l.status === 'rejected').length,
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Leave History 📋</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">Track all your leave requests and their status</p>
        </div>
        <div className="flex gap-2">
          {leaves.length > 0 && (
            <button onClick={downloadReport} className="btn-secondary text-xs py-2 gap-1.5">⬇️ Export</button>
          )}
          <button onClick={() => navigate('/dashboard/apply-leave')} className="btn-primary text-xs py-2 gap-1.5">+ Apply</button>
        </div>
      </div>

      {/* Notification */}
      {notification && (
        <div className={notification.type === 'success' ? 'alert-success' : 'alert-error'}>
          <span>{notification.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{notification.msg}</span>
          <button className="ml-auto text-xs opacity-60 hover:opacity-100" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      {/* Summary */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Total',    value: summary.total,    cls: '' },
          { label: 'Pending',  value: summary.pending,  cls: 'text-yellow-600 dark:text-yellow-400' },
          { label: 'Approved', value: summary.approved, cls: 'text-green-600 dark:text-green-400' },
          { label: 'Rejected', value: summary.rejected, cls: 'text-red-600 dark:text-red-400' },
        ].map(s => (
          <div key={s.label} className="card p-4 text-center">
            <p className={`text-xl font-bold ${s.cls || 'text-gray-900 dark:text-white'}`}>{s.value}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="form-input w-auto py-2 min-w-[160px]">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="advisor_approved">Advisor Approved</option>
          <option value="hod_approved">HOD Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="form-input w-auto py-2 min-w-[130px]">
          <option value="all">All Types</option>
          <option value="sick">Sick</option>
          <option value="casual">Casual</option>
          <option value="emergency">Emergency</option>
        </select>
        {(filterStatus !== 'all' || filterType !== 'all') && (
          <button onClick={() => { setFilterStatus('all'); setFilterType('all'); }} className="btn-secondary text-xs py-2">Clear</button>
        )}
        <p className="ml-auto text-xs text-gray-400 self-center">{filtered.length} of {leaves.length} shown</p>
      </div>

      {/* Leave Cards */}
      {loading ? (
        <div className="card p-10 text-center text-gray-400">
          <svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
          </svg>
          Loading your leaves...
        </div>
      ) : filtered.length === 0 ? (
        <div className="card p-12 text-center">
          <p className="text-5xl mb-4">📭</p>
          <p className="text-gray-500 dark:text-gray-400 font-semibold text-lg">No leave records found</p>
          <p className="text-gray-400 dark:text-gray-600 text-sm mt-1 mb-5">
            {leaves.length === 0 ? "You haven't applied for any leave yet." : "No leaves match your current filter."}
          </p>
          {leaves.length === 0 && (
            <button onClick={() => navigate('/dashboard/apply-leave')} className="btn-primary mx-auto">
              📝 Apply for Leave
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map(leave => (
            <LeaveCard key={leave.id} leave={leave} onCancel={handleCancel} />
          ))}
        </div>
      )}
    </div>
  );
}
