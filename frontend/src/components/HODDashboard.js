import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../contexts/AuthContext';
import AcademicCalendar from './AcademicCalendar';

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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="card w-full max-w-md p-6 animate-fade-in">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-gray-900 dark:text-white text-lg">Final Decision – HOD</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 text-xl">&times;</button>
        </div>

        <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl p-4 mb-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-gray-500">Student</span><span className="font-medium text-gray-800 dark:text-gray-200">{leave.studentName}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Reg No.</span><span className="font-medium text-gray-800 dark:text-gray-200">{leave.registerNumber}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Type</span><span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${TYPE_META[leave.leaveType]?.cls}`}>{leave.leaveType}</span></div>
          <div className="flex justify-between"><span className="text-gray-500">Duration</span><span className="font-medium text-gray-800 dark:text-gray-200">{new Date(leave.fromDate).toLocaleDateString('en-IN')} → {new Date(leave.toDate).toLocaleDateString('en-IN')}</span></div>
          <div className="flex justify-between gap-2"><span className="text-gray-500 shrink-0">Reason</span><span className="font-medium text-gray-800 dark:text-gray-200 text-right">{leave.reason}</span></div>
          {leave.advisorRemarks && (
            <div className="mt-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <span className="text-xs text-gray-400 block mb-0.5">Advisor Remarks:</span>
              <span className="text-sm text-indigo-700 dark:text-indigo-300 italic">"{leave.advisorRemarks}"</span>
            </div>
          )}
        </div>

        <div className="mb-4">
          <p className="form-label">Final Decision</p>
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setAction('approve')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${action === 'approve' ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300' : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:border-emerald-300'}`}>
              ✅ Grant Leave
            </button>
            <button type="button" onClick={() => setAction('reject')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-all ${action === 'reject' ? 'border-red-500 bg-red-50 dark:bg-red-900/30 text-red-700 dark:text-red-300' : 'border-gray-200 dark:border-gray-700 text-gray-500 hover:border-red-300'}`}>
              ❌ Reject Leave
            </button>
          </div>
        </div>

        <div className="mb-5">
          <label className="form-label">HOD Remarks</label>
          <textarea rows={3} value={remarks} onChange={e => setRemarks(e.target.value)} placeholder="Add official remarks..." className="form-input resize-none" />
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button
            onClick={async () => { if (!action) return; setBusy(true); await onSubmit(leave.id, action, remarks); setBusy(false); }}
            disabled={!action || busy}
            className={`flex-1 py-2.5 rounded-xl text-sm font-semibold text-white transition-all disabled:opacity-50 ${action === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700' : action === 'reject' ? 'bg-red-600 hover:bg-red-700' : 'bg-gray-400'}`}
          >
            {busy ? 'Submitting...' : action === 'approve' ? 'Confirm Grant' : action === 'reject' ? 'Confirm Rejection' : 'Select Decision'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsChart({ data }) {
  const max = Math.max(...Object.values(data), 1);
  const bars = [
    { label: 'Sick',      value: data.sick,      color: 'bg-red-400' },
    { label: 'Casual',    value: data.casual,    color: 'bg-blue-400' },
    { label: 'Emergency', value: data.emergency, color: 'bg-orange-400' },
  ];
  return (
    <div className="flex items-end gap-6 h-24 px-4">
      {bars.map(b => (
        <div key={b.label} className="flex flex-col items-center gap-1 flex-1">
          <span className="text-xs font-semibold text-gray-600 dark:text-gray-400">{b.value}</span>
          <div className="w-full rounded-t-lg transition-all duration-500" style={{ height: `${(b.value / max) * 80}px`, minHeight: '4px' }}>
            <div className={`w-full h-full rounded-t-lg ${b.color}`} />
          </div>
          <span className="text-xs text-gray-400 dark:text-gray-500">{b.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function HODDashboard() {
  const [leaves, setLeaves]         = useState([]);
  const [analytics, setAnalytics]   = useState(null);
  const [loading, setLoading]       = useState(true);
  const [selected, setSelected]     = useState(null);
  const [notification, setNotification] = useState(null);
  const [filterStatus, setFilterStatus] = useState('advisor_approved');
  const [filterType, setFilterType]     = useState('all');
  const [search, setSearch]             = useState('');
  const { user } = useAuth();

  const fetchData = useCallback(async () => {
    try {
      const [leavesRes, analyticsRes] = await Promise.all([
        axios.get('/leaves/department'),
        axios.get('/leaves/analytics')
      ]);
      setLeaves(leavesRes.data.leaves || []);
      setAnalytics(analyticsRes.data.analytics);
    } catch {
      setNotification({ type: 'error', msg: 'Failed to load data.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAction = async (leaveId, action, remarks) => {
    try {
      await axios.put(`/leaves/hod-action/${leaveId}`, { action, remarks });
      setNotification({ type: 'success', msg: `Leave ${action}d successfully!` });
      setSelected(null);
      fetchData();
    } catch (err) {
      setNotification({ type: 'error', msg: err.response?.data?.message || 'Action failed.' });
      setSelected(null);
    }
  };

  const downloadReport = () => {
    const lines = [
      'HOD LEAVE ANALYTICS REPORT',
      `Department: ${user?.department}`,
      `HOD: ${user?.name}`,
      `Generated: ${new Date().toLocaleString('en-IN')}`,
      '─'.repeat(60),
      '',
      `Total Leaves        : ${analytics?.totalLeaves || 0}`,
      `Pending             : ${analytics?.pendingLeaves || 0}`,
      `Advisor Approved    : ${analytics?.advisorApprovedLeaves || 0}`,
      `HOD Approved        : ${analytics?.hodApprovedLeaves || 0}`,
      `Rejected            : ${analytics?.rejectedLeaves || 0}`,
      `Cancelled           : ${analytics?.cancelledLeaves || 0}`,
      '',
      'Leave Type Breakdown:',
      `  Sick              : ${analytics?.leaveTypeBreakdown?.sick || 0}`,
      `  Casual            : ${analytics?.leaveTypeBreakdown?.casual || 0}`,
      `  Emergency         : ${analytics?.leaveTypeBreakdown?.emergency || 0}`,
      '',
      '─'.repeat(60),
      'INDIVIDUAL LEAVE RECORDS',
      '',
      ...leaves.map((l, i) => [
        `${i + 1}. ${l.studentName} (${l.registerNumber})`,
        `   Type     : ${l.leaveType}`,
        `   Duration : ${new Date(l.fromDate).toDateString()} → ${new Date(l.toDate).toDateString()}`,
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
    a.href = url; a.download = `HOD_leave_report_${user?.department?.replace(/ /g, '_')}.txt`;
    a.click(); URL.revokeObjectURL(url);
  };

  const filtered = leaves.filter(l => {
    const matchStatus = filterStatus === 'all' || l.status === filterStatus;
    const matchType   = filterType   === 'all' || l.leaveType === filterType;
    const matchSearch = !search || l.studentName.toLowerCase().includes(search.toLowerCase()) || l.registerNumber?.toLowerCase().includes(search.toLowerCase());
    return matchStatus && matchType && matchSearch;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {notification && (
        <div className={notification.type === 'success' ? 'alert-success' : 'alert-error'}>
          <span>{notification.type === 'success' ? '✅' : '⚠️'}</span>
          <span>{notification.msg}</span>
          <button className="ml-auto text-xs opacity-60 hover:opacity-100" onClick={() => setNotification(null)}>✕</button>
        </div>
      )}

      {/* Hero */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-lg shadow-amber-200 dark:shadow-amber-900">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold">HOD Dashboard 🏛️</h2>
            <p className="text-amber-100 mt-1 text-sm">{user?.name} · {user?.department} · Final leave approval authority</p>
          </div>
          <button onClick={downloadReport} className="flex items-center gap-2 px-5 py-2.5 bg-white text-amber-700 font-bold rounded-xl text-sm hover:bg-amber-50 transition-colors shadow-md">
            ⬇️ Download Report
          </button>
        </div>
      </div>

      {/* Main Layout containing Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">

      {/* Analytics Cards */}
      {analytics && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { icon: '📊', label: 'Total',       value: analytics.totalLeaves,         cls: 'text-gray-900 dark:text-white' },
            { icon: '⏳', label: 'Pending',      value: analytics.pendingLeaves,       cls: 'text-yellow-600 dark:text-yellow-400' },
            { icon: '🔵', label: 'Adv. Approved',value: analytics.advisorApprovedLeaves,cls: 'text-blue-600 dark:text-blue-400' },
            { icon: '✅', label: 'HOD Approved', value: analytics.hodApprovedLeaves,   cls: 'text-green-600 dark:text-green-400' },
            { icon: '❌', label: 'Rejected',     value: analytics.rejectedLeaves,      cls: 'text-red-600 dark:text-red-400' },
            { icon: '🚫', label: 'Cancelled',    value: analytics.cancelledLeaves,     cls: 'text-gray-500 dark:text-gray-400' },
          ].map(s => (
            <div key={s.label} className="stat-card py-4 px-4 text-center items-center">
              <span className="text-2xl">{s.icon}</span>
              <p className={`text-2xl font-bold ${s.cls}`}>{s.value}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400 font-medium">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Leave type chart */}
      {analytics?.leaveTypeBreakdown && (
        <div className="card p-5">
          <h3 className="font-semibold text-gray-800 dark:text-white mb-4 text-sm">📊 Leave Type Breakdown</h3>
          <AnalyticsChart data={analytics.leaveTypeBreakdown} />
        </div>
      )}

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3 items-center">
        <input
          type="text"
          placeholder="🔍 Search student name or reg no..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="form-input flex-1 min-w-[200px] py-2"
        />
        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="form-input w-auto py-2 min-w-[180px]">
          <option value="all">All Statuses</option>
          <option value="advisor_approved">Advisor Approved ← Pending HOD</option>
          <option value="pending">Pending (Advisor)</option>
          <option value="hod_approved">HOD Approved</option>
          <option value="rejected">Rejected</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <select value={filterType} onChange={e => setFilterType(e.target.value)} className="form-input w-auto py-2 min-w-[140px]">
          <option value="all">All Types</option>
          <option value="sick">Sick</option>
          <option value="casual">Casual</option>
          <option value="emergency">Emergency</option>
        </select>
        {(search || filterStatus !== 'advisor_approved' || filterType !== 'all') && (
          <button onClick={() => { setSearch(''); setFilterStatus('advisor_approved'); setFilterType('all'); }} className="btn-secondary py-2 text-xs">
            Reset
          </button>
        )}
      </div>

      {/* Table */}
      <div className="card">
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex items-center justify-between">
          <h3 className="font-semibold text-gray-800 dark:text-white">
            Leave Requests <span className="text-xs font-normal text-gray-400 ml-1">({filtered.length} shown)</span>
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
                {['Student', 'Reg No.', 'Type', 'Duration', 'Reason', 'Adv. Remarks', 'Status', 'Action'].map(h => (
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
                    <td className="table-cell max-w-[120px] truncate text-xs" title={leave.reason}>{leave.reason}</td>
                    <td className="table-cell max-w-[120px] truncate text-xs italic text-gray-500 dark:text-gray-400" title={leave.advisorRemarks}>{leave.advisorRemarks || '—'}</td>
                    <td className="table-cell"><StatusBadge status={leave.status} /></td>
                    <td className="table-cell">
                      {leave.status === 'advisor_approved' ? (
                        <button onClick={() => setSelected(leave)} className="btn-primary text-xs py-1.5 px-3">
                          Decide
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
        <div className="xl:col-span-1 space-y-6">
          <AcademicCalendar />
        </div>
      </div>

      {selected && <ActionModal leave={selected} onClose={() => setSelected(null)} onSubmit={handleAction} />}
    </div>
  );
}
