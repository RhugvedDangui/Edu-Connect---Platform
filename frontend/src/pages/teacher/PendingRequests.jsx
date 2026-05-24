import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { classroomAPI, subjectAPI } from '../../services/api';
import {
  Clock, CheckCircle, XCircle, AlertCircle, Users, BookOpen,
  ArrowRight, Inbox,
} from 'lucide-react';

const tabCls = (active) =>
  `flex items-center gap-2 px-5 py-2.5 rounded-xl text-[14px] font-semibold border transition-all cursor-pointer ${
    active
      ? 'bg-teal-600 text-white border-transparent'
      : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:text-gray-900 dark:hover:text-gray-100'
  }`;

const PendingRequests = () => {
  const navigate = useNavigate();
  const [tab, setTab] = useState('course');
  const [courseRequests, setCourseRequests] = useState([]);
  const [subjectRequests, setSubjectRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [actionLoading, setActionLoading] = useState(null);

  const flash = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 3000); };

  const loadAll = async () => {
    try {
      setLoading(true);
      setError('');
      const [cr, sr] = await Promise.all([
        classroomAPI.getPendingRequests(),
        subjectAPI.getPendingRequests(),
      ]);
      if (cr.success) setCourseRequests(cr.data);
      if (sr.success) setSubjectRequests(sr.data);
    } catch {
      setError('Failed to load pending requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  /* ── Course request action ── */
  const handleCourseAction = async (membershipId, status) => {
    try {
      setActionLoading(membershipId);
      await classroomAPI.updateMembership(membershipId, status);
      flash(`Course request ${status}`);
      loadAll();
    } catch { setError('Failed to update course request'); }
    finally { setActionLoading(null); }
  };

  /* ── Subject request action ── */
  const handleSubjectAction = async (enrollmentId, status) => {
    try {
      setActionLoading(enrollmentId);
      await subjectAPI.updateEnrollment(enrollmentId, status);
      flash(`Subject enrollment ${status}`);
      loadAll();
    } catch (err) { setError(err.response?.data?.message || 'Failed to update subject request'); }
    finally { setActionLoading(null); }
  };

  const totalCourse  = courseRequests.length;
  const totalSubject = subjectRequests.length;

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mb-4" />
        Loading requests...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8 max-md:p-4">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl max-md:text-lg font-bold text-gray-900 dark:text-gray-100 mb-1">Pending Requests</h1>
        {(totalCourse + totalSubject) > 0 && (
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {totalCourse + totalSubject} pending request{totalCourse + totalSubject !== 1 ? 's' : ''} across your classrooms & subjects
          </p>
        )}
      </div>

      {/* Alerts */}
      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">
          <AlertCircle size={16} className="shrink-0" /> {error}
        </div>
      )}
      {successMsg && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-green-50 text-green-600 border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20">
          <CheckCircle size={16} className="shrink-0" /> {successMsg}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button onClick={() => setTab('course')} className={tabCls(tab === 'course')}>
          <Users size={16} /> Course Requests {totalCourse > 0 && `(${totalCourse})`}
        </button>
        <button onClick={() => setTab('subject')} className={tabCls(tab === 'subject')}>
          <BookOpen size={16} /> Subject Requests {totalSubject > 0 && `(${totalSubject})`}
        </button>
      </div>

      {/* ═══ COURSE REQUESTS ═══ */}
      {tab === 'course' && (
        totalCourse === 0 ? (
          <EmptyState icon={Inbox} message="No pending course requests" />
        ) : (
          <div className="flex flex-col gap-3">
            {courseRequests.map((m) => (
              <div key={m._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                    {m.userId?.firstName?.[0]}{m.userId?.lastName?.[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{m.userId?.firstName} {m.userId?.lastName}</p>
                    <p className="text-xs text-gray-400">{m.userId?.email}</p>
                    <p className="text-xs text-teal-600 dark:text-teal-400 font-medium mt-0.5">
                      {m.classroomId?.name || 'Classroom'}
                    </p>
                    {m.requestMessage && <p className="text-xs text-gray-400 italic mt-0.5">"{m.requestMessage}"</p>}
                  </div>
                </div>
                <div className="flex gap-2 max-md:w-full">
                  <ActionButtons id={m._id} loading={actionLoading} onApprove={() => handleCourseAction(m._id, 'approved')} onReject={() => handleCourseAction(m._id, 'rejected')} />
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {/* ═══ SUBJECT REQUESTS ═══ */}
      {tab === 'subject' && (
        totalSubject === 0 ? (
          <EmptyState icon={Inbox} message="No pending subject requests" />
        ) : (
          <div className="flex flex-col gap-3">
            {subjectRequests.map((r) => (
              <div key={r._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
                    {r.userId?.firstName?.[0]}{r.userId?.lastName?.[0]}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{r.userId?.firstName} {r.userId?.lastName}</p>
                    <p className="text-xs text-gray-400">{r.userId?.email}</p>
                    <p className="text-xs text-indigo-500 dark:text-indigo-400 font-medium mt-0.5">
                      {r.subjectId?.code} — {r.subjectId?.name}
                    </p>
                    {r.subjectId?.classroomId?.name && (
                      <p className="text-xs text-gray-400 mt-0.5">{r.subjectId.classroomId.name}</p>
                    )}
                    {r.requestMessage && <p className="text-xs text-gray-400 italic mt-0.5">"{r.requestMessage}"</p>}
                  </div>
                </div>
                <div className="flex gap-2 max-md:w-full">
                  <ActionButtons id={r._id} loading={actionLoading} onApprove={() => handleSubjectAction(r._id, 'approved')} onReject={() => handleSubjectAction(r._id, 'rejected')} />
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
};

/* ── Shared components ── */
const EmptyState = ({ icon: Icon, message }) => (
  <div className="text-center py-16">
    <Icon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
    <p className="text-gray-400 font-medium">{message}</p>
  </div>
);

const ActionButtons = ({ id, loading, onApprove, onReject }) => (
  <>
    <button onClick={onApprove} disabled={loading === id}
      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-green-100 text-green-700 hover:bg-green-600 hover:text-white dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
      <CheckCircle size={16} /> {loading === id ? '...' : 'Approve'}
    </button>
    <button onClick={onReject} disabled={loading === id}
      className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-red-100 text-red-600 hover:bg-red-600 hover:text-white dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
      <XCircle size={16} /> Reject
    </button>
  </>
);

export default PendingRequests;
