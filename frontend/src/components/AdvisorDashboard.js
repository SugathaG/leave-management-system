import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import AcademicCalendar from './AcademicCalendar';

const LEAVE_TYPES = ['sick', 'casual', 'emergency'];
const TYPE_META = {
  sick:      { icon: '🤒', cls: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' },
  casual:    { icon: '🏖️', cls: 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' },
  emergency: { icon: '🚨', cls: 'bg-orange-50 dark:bg-orange-900/20 text-orange-700 dark:text-orange-300' },
};

const StatusBadge = ({ status }) => {
  const map = {
    pending:          { cls: 'badge-pending',          label: '⏳ Pending' },
    advisor_approved: { cls: 'badge-advisor-approved', label: '✅ Advisor Approved' },
    hod_approved:     { cls: 'badge-hod-approved',     label: '🎉 HOD Approved' },
    rejected:         { cls: 'badge-rejected',         label: '❌ Rejected' },
    cancelled:        { cls: 'badge-cancelled',        label: '🚫 Cancelled' },
  };
  const s = map[status] || { cls: 'badge-cancelled', label: status };
  return <span className={s.cls}>{s.label}</span>;
};

function ActionModal({ leave, onClose, onSubmit }) {
  const [action, setAction]   = useState('');
  const [remarks, setRemarks] = useState('');
  const [busy, setBusy]       = useState(false);

  const handleSubmit = async () => {
    if (!action) return;
    setBusy(true);
    await onSubmit(leave.id, action, remarks);
    setBusy(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="card w-full max-w-md p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-lg">Review Leave Request</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl leading-none">&times;</button>
        </div>

        {/* Leave details */}
        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl p-4 mb-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Student</span><span className="font-medium text-gray-800 dark:text-gray-200">{leave.studentName}</span></div>
          <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Reg No.</span><span className="font-medium text-gray-800 dark:text-gray-200">{leave.registerNumber}</span></div>
          <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Type</span><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TYPE_META[leave.leaveType]?.cls}`}>{leave.leaveType}</span></div>
          <div className="flex justify-between"><span className="text-gray-500 dark:text-gray-400">Duration</span><span className="font-medium text-gray-800 dark:text-gray-200">{new Date(leave.fromDate).toLocaleDateString('en-IN')} → {new Date(leave.toDate).toLocaleDateString('en-IN')}</span></div>
          <div className="flex justify-between gap-2"><span className="text-gray-500 dark:text-gray-400 shrink-0">Reason</span><span className="font-medium text-gray-800 dark:text-gray-200 text-right">{leave.reason}</span></div>
        </div>

        {/* Action */}
        <div className="mb-4">
          <p className="form-label">Your Decision</p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setAction('approve')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${action === 'approve' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-emerald-300'}`}
            >✅ Approve</button>
            <button
              type="button"
              onClick={() => setAction('reject')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${action === 'reject' ? 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300' : 'border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-400 hover:border-red-300'}`}
            >❌ Reject</button>
          </div>
        </div>

        <div className="mb-5">
          <label className="form-label">Remarks (optional)</label>
          <textarea
            rows={3}
            value={remarks}
            onChange={e => setRemarks(e.target.value)}
            placeholder="Add your comments or reason..."
            className="form-input resize-none"
          />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button
            onClick={handleSubmit}
            disabled={!action || busy}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed ${action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : action === 'reject' ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-400'}`}
          >
            {busy ? 'Submitting...' : action === 'approve' ? 'Confirm Approval' : action === 'reject' ? 'Confirm Rejection' : 'Select an action'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdvisorDashboard() {
  const [leaves, setLeaves]         = useState([]);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [notification, setNotification] = useState(null);
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterType, setFilterType]     = useState('all');
  const [search, setSearch]             = useState('');
  const { user } = useAuth();

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await axios.get('/leaves/department');
      setLeaves(res.data.leaves || []);
    } catch {
      setNotification({ type: 'error', msg: 'Failed to load leave requests.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const handleAction = async (leaveId, action, remarks) => {
    try {
      await axios.put(`/leaves/advisor-action/${leaveId}`, { action, remarks });
      setNotification({ type: 'success', msg: `Leave request ${action}d successfully!` });
      setSelected(null);
      fetchLeaves();
    } catch (err) {
      setNotification({ type: 'error', msg: err.response?.data?.message || 'Action failed.' });
      setSelected(null);
    }
  };

  const filtered = leaves.filter(l => {
    const matchStatus = filterStatus === 'all' || l.status === filterStatus;
    const matchType   = filterType   === 'all' || l.leaveType === filterType;
    const matchSearch = !search || l.studentName.toLowerCase().includes(search.toLowerCase()) || l.registerNumber?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchType && matchSearch;
  });

  const stats = {
    total:    leaves.length,
    pending:  leaves.filter(l => l.status === 'pending').length,
    approved: leaves.filter(l => l.status === 'advisor_approved').length,
    rejected: leaves.filter(l => l.status === 'rejected').length,
  };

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

      {/* Hero */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-700 text-white shadow-lg shadow-emerald-200 dark:shadow-emerald-900">
        <h2 className="text-2xl font-bold">Advisor Dashboard 👨‍🏫</h2>
        <p className="text-emerald-200 mt-1 text-sm">{user?.name} · {user?.department} · Review and approve student leave requests</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="stat-card"><div className="text-2xl">📊</div><p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.total}</p><p className="text-xs text-gray-500 dark:text-gray-400">Total Requests</p></div>
        <div className="stat-card"><div className="text-2xl">⏳</div><p className="text-2xl font-bold text-yellow-600 dark:text-yellow-400">{stats.pending}</p><p className="text-xs text-gray-500 dark:text-gray-400">Pending Review</p></div>
        <div className="stat-card"><div className="text-2xl">✅</div><p className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.approved}</p><p className="text-xs text-gray-500 dark:text-gray-400">Forwarded to HOD</p></div>
        <div className="stat-card"><div className="text-2xl">❌</div><p className="text-2xl font-bold text-red-600 dark:text-red-400">{stats.rejected}</p><p className="text-xs text-gray-500 dark:text-gray-400">Rejected</p></div>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="🔍 Search student name or reg no..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="form-input flex-1 min-w-[200px] py-2"
        />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="form-input w-auto py-2 min-w-[160px]">
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="advisor_approved">Forwarded</option>
          <option value="rejected">Rejected</option>
          <option value="hod_approved">HOD Approved</option>
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="form-input w-auto py-2 min-w-[140px]">
          <option value="all">All Types</option>
          {LEAVE_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
        </select>
        {(search || filterStatus !== 'all' || filterType !== 'all') && (
          <button onClick={() => { setSearch(''); setFilterStatus('all'); setFilterType('all'); }} className="btn-secondary py-2 text-xs">
            Clear Filters
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800 dark:text-white">
            Leave Requests <span className="ml-2 text-xs font-normal text-gray-400">({filtered.length} shown)</span>
          </h3>
        </div>

        {loading ? (
          <div className="p-10 text-center text-gray-400"><svg className="animate-spin w-8 h-8 mx-auto mb-2" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Loading...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center"><p className="text-4xl mb-3">📭</p><p className="text-gray-500 dark:text-gray-400 font-medium">No requests found</p></div>
        ) : (
          <div className="table-container rounded-none rounded-b-2xl">
            <table className="w-full">
              <thead><tr>
                {['Student', 'Reg No.', 'Type', 'Duration', 'Reason', 'Status', 'Submitted', 'Action'].map(h => (
                  <th key={h} className="table-header">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {filtered.map(leave => (
                  <tr key={leave.id} className="table-row">
                    <td className="table-cell font-medium text-gray-900 dark:text-white">{leave.studentName}</td>
                    <td className="table-cell text-xs">{leave.registerNumber}</td>
                    <td className="table-cell">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TYPE_META[leave.leaveType]?.cls}`}>
                        {TYPE_META[leave.leaveType]?.icon} {leave.leaveType}
                      </span>
                    </td>
                    <td className="table-cell text-xs whitespace-nowrap">
                      {new Date(leave.fromDate).toLocaleDateString('en-IN')} – {new Date(leave.toDate).toLocaleDateString('en-IN')}
                    </td>
                    <td className="table-cell max-w-[140px] truncate text-xs" title={leave.reason}>{leave.reason}</td>
                    <td className="table-cell"><StatusBadge status={leave.status} /></td>
                    <td className="table-cell text-xs text-gray-400">{new Date(leave.createdAt).toLocaleDateString('en-IN')}</td>
                    <td className="table-cell">
                      {leave.status === 'pending' ? (
                        <button onClick={() => setSelected(leave)} className="btn-primary text-xs py-1.5 px-3">
                          Review
                        </button>
                      ) : (
                        <span className="text-xs text-gray-400 dark:text-gray-600">—</span>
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

      {/* Action Modal */}
      {selected && (
        <ActionModal leave={selected} onClose={() => setSelected(null)} onSubmit={handleAction} />
      )}
    </div>
  );
}
