import { useState, useEffect } from 'react';
import { subjectAPI } from '../services/api';
import {
  Search, AlertCircle, CheckCircle, Clock,
  BookOpen, GraduationCap, Send,
} from 'lucide-react';

const statusBadge = (status) => {
  const map = {
    pending:  'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    approved: 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400',
    rejected: 'bg-red-100  text-red-600  dark:bg-red-500/10  dark:text-red-400',
  };
  return map[status] || '';
};

const typeBadge = (type) => {
  const map = {
    elective:      'bg-purple-100 text-purple-700 dark:bg-purple-500/10 dark:text-purple-400',
    open_elective: 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400',
  };
  return map[type] || 'bg-gray-100 text-gray-600';
};

const typeLabel = (type) => {
  const map = { elective: 'Elective', open_elective: 'Open Elective' };
  return map[type] || type;
};

const JoinClass = () => {
  const [subjects, setSubjects] = useState([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);
  const [message, setMessage] = useState('');
  const [msgTarget, setMsgTarget] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      const res = await subjectAPI.getAvailableForEnrollment();
      if (res.success) setSubjects(res.data);
    } catch {
      setError('Failed to load available subjects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchSubjects(); }, []);

  /* ─── Request to join ─── */
  const handleJoin = async (subject) => {
    try {
      setJoiningId(subject._id);
      setError('');
      setSuccess('');
      const res = await subjectAPI.join(subject._id, message);
      if (res.success) {
        setSuccess(res.message || 'Join request sent! Waiting for teacher approval.');
        setMessage('');
        setMsgTarget(null);
        fetchSubjects();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to send join request');
    } finally {
      setJoiningId(null);
    }
  };

  /* ─── Filter ─── */
  const filtered = subjects.filter((s) => {
    if (filterType !== 'all' && s.type !== filterType) return false;
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.code?.toLowerCase().includes(q) ||
      s.classroomId?.name?.toLowerCase().includes(q) ||
      s.classroomId?.courseId?.name?.toLowerCase().includes(q) ||
      s.classroomId?.courseId?.departmentId?.name?.toLowerCase().includes(q) ||
      s.teachers?.some((t) => `${t.firstName} ${t.lastName}`.toLowerCase().includes(q))
    );
  });

  return (
    <div className="max-w-5xl mx-auto p-8 max-md:p-4">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl max-md:text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">
          Join a Subject
        </h1>
        <p className="text-sm text-gray-500 dark:text-gray-400">
          Browse available elective &amp; open-elective subjects and request to enrol
        </p>
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-green-50 text-green-600 border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20">
          {success.toLowerCase().includes('pending') || success.toLowerCase().includes('request')
            ? <Clock size={16} className="shrink-0" />
            : <CheckCircle size={16} className="shrink-0" />}
          {success}
        </div>
      )}

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { key: 'all', label: 'All' },
          { key: 'elective', label: 'Electives' },
          { key: 'open_elective', label: 'Open Electives' },
        ].map((f) => (
          <button
            key={f.key}
            onClick={() => setFilterType(f.key)}
            className={`px-4 py-2 rounded-xl text-[13px] font-semibold border transition-all cursor-pointer ${
              filterType === f.key
                ? 'bg-teal-600 text-white border-transparent'
                : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="relative mb-5">
        <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by subject name, code, teacher, or department..."
          className="w-full pl-11 pr-4 py-3 border border-gray-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all text-sm"
        />
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm">
          <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mb-4" />
          Loading subjects...
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
          <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-1">
            {search || filterType !== 'all' ? 'No matching subjects' : 'No available subjects'}
          </h3>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            {search ? 'Try a different search term.' : 'There are no elective subjects available for your course right now.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((sub) => {
            const status     = sub.enrollmentStatus;
            const isPending  = status === 'pending';
            const isApproved = status === 'approved';
            const isRejected = status === 'rejected';

            return (
              <div
                key={sub._id}
                className={`bg-white dark:bg-slate-800 border rounded-2xl p-5 transition-all ${
                  isApproved
                    ? 'border-green-300 dark:border-green-600/40'
                    : isPending
                      ? 'border-amber-300 dark:border-amber-600/40'
                      : 'border-gray-200 dark:border-slate-700 hover:shadow-lg hover:border-teal-300 dark:hover:border-teal-600'
                }`}
              >
                {/* Badges row */}
                <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${typeBadge(sub.type)}`}>
                    {typeLabel(sub.type)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {sub.classroomId?.courseId?.departmentId?.code && (
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide bg-indigo-100 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-400">
                        {sub.classroomId.courseId.departmentId.code}
                      </span>
                    )}
                    {status && (
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${statusBadge(status)}`}>
                        {status === 'approved' ? 'Enrolled' : status}
                      </span>
                    )}
                  </div>
                </div>

                {/* Name + code */}
                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-0.5">{sub.name}</h3>
                <p className="text-[12px] font-mono text-gray-400 dark:text-gray-500 mb-2">{sub.code}</p>

                {/* Credits + Semester */}
                <div className="flex items-center gap-4 text-xs text-gray-400 dark:text-gray-500 mb-3">
                  <span className="flex items-center gap-1"><GraduationCap size={12} /> {sub.credits || 3} credits</span>
                  {sub.semester && <span>Sem {sub.semester}</span>}
                </div>

                {/* Course / Classroom */}
                <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-3">
                  {sub.classroomId?.courseId?.name} · {sub.classroomId?.name}
                </p>

                {/* Teachers */}
                {sub.teachers?.length > 0 && (
                  <div className="text-xs text-gray-400 dark:text-gray-500 mb-4">
                    <span className="font-medium text-gray-500 dark:text-gray-400">Teacher: </span>
                    {sub.teachers.map((t) => `${t.firstName} ${t.lastName}`).join(', ')}
                  </div>
                )}

                {/* Actions */}
                {isApproved ? (
                  <div className="w-full py-2.5 rounded-xl text-[13px] font-semibold bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400 text-center">
                    <CheckCircle size={14} className="inline mr-1.5 -mt-0.5" /> Enrolled
                  </div>
                ) : isPending ? (
                  <div className="w-full py-2.5 rounded-xl text-[13px] font-semibold bg-amber-50 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400 text-center border border-amber-200 dark:border-amber-500/20">
                    <Clock size={14} className="inline mr-1.5 -mt-0.5" /> Request Pending
                  </div>
                ) : (
                  <>
                    {msgTarget === sub._id && (
                      <input
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder="Message to teacher (optional)"
                        className="w-full px-3 py-2 mb-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:border-teal-500 transition-all"
                      />
                    )}
                    <div className="flex gap-2">
                      <button
                        onClick={() => setMsgTarget(msgTarget === sub._id ? null : sub._id)}
                        className="p-2.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-400 hover:text-teal-600 transition-all cursor-pointer"
                        title="Add message"
                      >
                        <Send size={14} />
                      </button>
                      <button
                        onClick={() => handleJoin(sub)}
                        disabled={joiningId === sub._id}
                        className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold bg-deep text-white hover:bg-deep-dark transition-all cursor-pointer border-none disabled:opacity-60"
                      >
                        {joiningId === sub._id ? 'Sending...' : isRejected ? 'Re-request' : 'Request to Join'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default JoinClass;
