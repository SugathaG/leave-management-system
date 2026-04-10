import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { checkLeaveConflict, EVENT_TYPES } from '../data/academicEvents';
import axios from 'axios';

const LEAVE_TYPES = [
  { id: 'sick',      label: 'Sick Leave',      icon: '🤒', desc: 'Medical illness or health condition' },
  { id: 'casual',    label: 'Casual Leave',    icon: '🏖️', desc: 'Personal work or short absence' },
  { id: 'emergency', label: 'Emergency Leave', icon: '🚨', desc: 'Urgent unforeseen situations' },
];

export default function LeaveApplication() {
  const navigate = useNavigate();
  const today = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    leaveType: '',
    fromDate: '',
    toDate: '',
    reason: '',
  });
  const [document, setDocument] = useState(null);
  const [loading, setLoading]   = useState(false);
  const [success, setSuccess]   = useState(false);
  const [error, setError]       = useState('');
  const [conflicts, setConflicts] = useState([]);
  const [showConflict, setShowConflict] = useState(false);

  const change = e => {
    setFormData(prev => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  // Check conflicts whenever both dates are set
  useEffect(() => {
    if (formData.fromDate && formData.toDate) {
      const found = checkLeaveConflict(formData.fromDate, formData.toDate);
      setConflicts(found);
    } else {
      setConflicts([]);
    }
  }, [formData.fromDate, formData.toDate]);

  const dayCount = () => {
    if (!formData.fromDate || !formData.toDate) return 0;
    const diff = (new Date(formData.toDate) - new Date(formData.fromDate)) / (1000 * 60 * 60 * 24);
    return diff >= 0 ? diff + 1 : 0;
  };

  const handleSubmit = async (e, force = false) => {
    if (e && e.preventDefault) e.preventDefault();
    setError('');

    if (!formData.leaveType) return setError('Please select a leave type.');
    if (!formData.fromDate)  return setError('Please select a start date.');
    if (!formData.toDate)    return setError('Please select an end date.');
    if (new Date(formData.toDate) < new Date(formData.fromDate)) return setError('End date must be after start date.');
    if (!formData.reason.trim()) return setError('Please provide a reason for leave.');

    // Intercept if conflicts and not forced through the modal
    if (conflicts.length > 0 && !force) {
      setShowConflict(true);
      return;
    }

    setShowConflict(false);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('leaveType', formData.leaveType);
      fd.append('fromDate',  formData.fromDate);
      fd.append('toDate',    formData.toDate);
      fd.append('reason',    formData.reason);
      if (document) fd.append('document', document);

      await axios.post('/leaves/apply', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setSuccess(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="max-w-lg mx-auto animate-fade-in">
        <div className="card p-10 text-center">
          <div className="w-20 h-20 mx-auto mb-5 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center text-4xl">
            🎉
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Leave Request Submitted!</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6">
            Your leave request has been submitted and is pending advisor review. You'll be notified once it's processed.
          </p>
          <div className="bg-gray-50 dark:bg-gray-800/60 rounded-xl p-4 text-sm text-left space-y-2 mb-6">
            <div className="flex justify-between"><span className="text-gray-500">Type</span><span className="font-semibold text-gray-800 dark:text-gray-200 capitalize">{formData.leaveType}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">From</span><span className="font-semibold text-gray-800 dark:text-gray-200">{new Date(formData.fromDate).toDateString()}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">To</span><span className="font-semibold text-gray-800 dark:text-gray-200">{new Date(formData.toDate).toDateString()}</span></div>
            <div className="flex justify-between"><span className="text-gray-500">Duration</span><span className="font-semibold text-gray-800 dark:text-gray-200">{dayCount()} day(s)</span></div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => { setSuccess(false); setFormData({ leaveType:'', fromDate:'', toDate:'', reason:'' }); setDocument(null); }} className="btn-secondary flex-1">
              Apply Another
            </button>
            <button onClick={() => navigate('/dashboard/leave-history')} className="btn-primary flex-1">
              View History
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fade-in">
      {/* Conflict Warning Modal */}
      {showConflict && conflicts.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="card w-full max-w-lg p-6 animate-fade-in border-2 border-amber-400 dark:border-amber-600">
            <div className="flex items-start gap-3 mb-4">
              <span className="text-3xl">⚠️</span>
              <div>
                <h3 className="font-bold text-gray-900 dark:text-white text-lg">Academic Calendar Conflict Detected!</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">Your selected leave dates overlap with important academic events:</p>
              </div>
            </div>
            <div className="space-y-2 mb-5 max-h-52 overflow-y-auto pr-1">
              {conflicts.map((c, i) => {
                const meta = EVENT_TYPES[c.type];
                return (
                  <div key={i} className={`flex items-start gap-2 p-3 rounded-xl text-sm ${meta?.badge}`}>
                    <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${meta?.dot}`} />
                    <div>
                      <span className="font-semibold">{new Date(c.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
                      <span className="mx-2 text-gray-300 dark:text-gray-600">·</span>
                      <span>{c.label}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-xl p-3 mb-5">
              <p className="text-xs text-amber-800 dark:text-amber-300 font-medium">⚡ Leaves during exam periods or academic events may not be approved. Please consult your advisor before applying.</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowConflict(false)}
                className="btn-secondary flex-1"
              >← Change Dates</button>
              <button
                onClick={async () => { setShowConflict(false); await handleSubmit({ preventDefault: () => {} }, true); }}
                className="flex-1 py-2.5 rounded-xl text-sm font-semibold bg-amber-500 hover:bg-amber-600 text-white transition-colors"
              >Submit Anyway →</button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div>
        <button onClick={() => navigate('/dashboard')} className="text-sm text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-indigo-400 mb-2 flex items-center gap-1">
          ← Back to Dashboard
        </button>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Apply for Leave 📝</h2>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">Fill in the details below. Your request goes to Advisor → HOD for approval.</p>
      </div>

      {/* Workflow info */}
      <div className="alert-info">
        <span>ℹ️</span>
        <span>Your request will be reviewed by your <strong>Advisor</strong> first, then forwarded to the <strong>HOD</strong> for final approval.</span>
      </div>

      <form onSubmit={handleSubmit} className="card p-6 space-y-6">
        {/* Leave Type */}
        <div>
          <label className="form-label">Leave Type <span className="text-red-500">*</span></label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
            {LEAVE_TYPES.map(type => (
              <button
                key={type.id}
                type="button"
                onClick={() => setFormData(prev => ({ ...prev, leaveType: type.id }))}
                className={`p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                  formData.leaveType === type.id
                    ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30'
                    : 'border-gray-200 dark:border-gray-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:bg-gray-50 dark:hover:bg-gray-800/50'
                }`}
              >
                <span className="text-2xl block mb-1.5">{type.icon}</span>
                <p className={`text-sm font-semibold ${formData.leaveType === type.id ? 'text-indigo-700 dark:text-indigo-300' : 'text-gray-800 dark:text-gray-200'}`}>{type.label}</p>
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{type.desc}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="fromDate" className="form-label">Start Date <span className="text-red-500">*</span></label>
            <input
              id="fromDate" name="fromDate" type="date"
              min={today}
              value={formData.fromDate}
              onChange={change}
              required
              className="form-input"
            />
          </div>
          <div>
            <label htmlFor="toDate" className="form-label">End Date <span className="text-red-500">*</span></label>
            <input
              id="toDate" name="toDate" type="date"
              min={formData.fromDate || today}
              value={formData.toDate}
              onChange={change}
              required
              className="form-input"
            />
          </div>
        </div>

        {/* Duration indicator */}
        {dayCount() > 0 && (
          <div className="flex items-center gap-2 text-sm text-indigo-600 dark:text-indigo-400 -mt-2">
            <span>📅</span>
            <span className="font-semibold">{dayCount()} day{dayCount() > 1 ? 's' : ''}</span> of leave requested
          </div>
        )}

        {/* Live conflict banner */}
        {conflicts.length > 0 && (
          <div className="rounded-xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 animate-fade-in">
            <div className="flex items-center gap-2 mb-3">
              <span className="text-xl">⚠️</span>
              <p className="text-sm font-bold text-amber-800 dark:text-amber-300">
                {conflicts.length} Academic Calendar Conflict{conflicts.length > 1 ? 's' : ''} Detected
              </p>
            </div>
            <div className="space-y-1.5">
              {conflicts.slice(0, 4).map((c, i) => {
                const meta = EVENT_TYPES[c.type];
                return (
                  <div key={i} className={`flex items-start gap-2 px-3 py-1.5 rounded-lg text-xs ${meta?.badge}`}>
                    <span className={`w-2 h-2 rounded-full mt-0.5 shrink-0 ${meta?.dot}`} />
                    <span className="font-semibold mr-1">{new Date(c.date + 'T00:00:00').toLocaleDateString('en-IN', { day:'2-digit', month:'short' })}:</span>
                    <span>{c.label}</span>
                  </div>
                );
              })}
              {conflicts.length > 4 && <p className="text-xs text-amber-700 dark:text-amber-400 pl-4">+{conflicts.length - 4} more conflicts…</p>}
            </div>
            <p className="text-xs text-amber-700 dark:text-amber-400 mt-2 font-medium">💡 Leaves during these dates may be rejected. You can still submit — your advisor will review.</p>
          </div>
        )}

        {/* Reason */}
        <div>
          <label htmlFor="reason" className="form-label">Reason <span className="text-red-500">*</span></label>
          <textarea
            id="reason" name="reason"
            rows={4}
            value={formData.reason}
            onChange={change}
            placeholder="Briefly explain the reason for your leave..."
            required
            maxLength={500}
            className="form-input resize-none"
          />
          <p className="text-xs text-gray-400 dark:text-gray-600 mt-1 text-right">{formData.reason.length}/500</p>
        </div>

        {/* Document upload */}
        <div>
          <label className="form-label">Supporting Document <span className="text-gray-400 font-normal">(Optional)</span></label>
          <div className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors ${document ? 'border-indigo-400 bg-indigo-50 dark:bg-indigo-900/20' : 'border-gray-300 dark:border-gray-600 hover:border-indigo-400 dark:hover:border-indigo-600'}`}>
            {document ? (
              <div>
                <p className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">📎 {document.name}</p>
                <p className="text-xs text-gray-400 mt-0.5">{(document.size / 1024).toFixed(1)} KB</p>
                <button type="button" onClick={() => setDocument(null)} className="text-xs text-red-500 hover:underline mt-2">Remove</button>
              </div>
            ) : (
              <label htmlFor="doc-upload" className="cursor-pointer">
                <span className="text-3xl block mb-2">📁</span>
                <p className="text-sm text-gray-600 dark:text-gray-400">Click to upload or drag & drop</p>
                <p className="text-xs text-gray-400 dark:text-gray-600 mt-1">PDF, DOC, DOCX, JPG, PNG — Max 5MB</p>
                <input id="doc-upload" type="file" accept=".pdf,.doc,.docx,.jpg,.jpeg,.png" className="hidden" onChange={e => setDocument(e.target.files[0])} />
              </label>
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="alert-error">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        {/* Submit */}
        <div className="flex gap-3 pt-2">
          <button type="button" onClick={() => navigate('/dashboard')} className="btn-secondary flex-1">
            Cancel
          </button>
          <button type="submit" disabled={loading} className="btn-primary flex-1 py-3">
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Submitting...
              </span>
            ) : '📤 Submit Leave Request'}
          </button>
        </div>
      </form>
    </div>
  );
}
