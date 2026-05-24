import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { classroomAPI, subjectAPI } from '../../services/api';
import {
  ArrowLeft, Users, BookOpen, CheckCircle, XCircle, Clock, Plus, X,
  Copy, Eye, Lock, Trash2, Send, LogIn, UserCheck, ChevronRight,
} from 'lucide-react';

const inputCls = 'w-full px-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 outline-none transition-all';
const tabBtnCls = (active) =>
  `flex items-center gap-2 px-4 py-2.5 rounded-xl text-[14px] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
    active ? 'bg-teal-600 text-white border-transparent' : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:text-gray-900 dark:hover:text-gray-100'
  }`;

const ManageClassroom = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [classroom, setClassroom] = useState(null);
  const [members, setMembers] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [myEnrollments, setMyEnrollments] = useState([]);
  const [subjectRequests, setSubjectRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const flash = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 3000); };

  const loadAll = async () => {
    try {
      setLoading(true);
      const [cr, mb, sb] = await Promise.all([
        classroomAPI.get(id),
        classroomAPI.getMembers(id),
        subjectAPI.getByClassroom(id),
      ]);
      if (cr.success) setClassroom(cr.data);
      if (mb.success) setMembers(mb.data);
      if (sb.success) setSubjects(sb.data);

      const role = cr?.data?.userMembership?.role;

      // Students: load own subject enrollments
      if (role === 'student' || user?.role === 'student') {
        try {
          const en = await subjectAPI.getMyEnrollments();
          if (en.success) setMyEnrollments(en.data);
        } catch { /* ignore */ }
      }

      // Teachers: load subject enrollment requests
      if (role === 'teacher' || user?.role === 'teacher' || user?.role === 'admin') {
        try {
          const sr = await subjectAPI.getPendingRequests();
          if (sr.success) {
            // Filter to only this classroom's subjects
            const subjectIds = new Set((sb?.data || []).map((s) => s._id));
            setSubjectRequests(sr.data.filter((r) => subjectIds.has(r.subjectId?._id || r.subjectId)));
          }
        } catch { /* ignore */ }
      }
    } catch { setError('Failed to load classroom data'); }
    finally { setLoading(false); }
  };

  useEffect(() => { loadAll(); }, [id]);

  const handleMembership = async (membershipId, status) => {
    try {
      await classroomAPI.updateMembership(membershipId, status);
      flash(`Member ${status}`);
      loadAll();
    } catch { setError('Failed to update membership'); }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(classroom?.code || '');
    flash('Code copied!');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mb-4" />
        <p>Loading classroom...</p>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400">
        <XCircle size={48} className="mb-4 text-red-400" />
        <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">Classroom Not Found</h2>
      </div>
    );
  }

  const isTeacher = classroom.userMembership?.role === 'teacher';
  const isStudent = classroom.userMembership?.role === 'student';
  const pendingMembers = members.filter((m) => m.status === 'pending');
  const approvedMembers = members.filter((m) => m.status === 'approved');

  const TABS = [
    { key: 'overview', label: 'Overview', icon: Eye },
    { key: 'members', label: `Members (${approvedMembers.length})`, icon: Users },
    ...(isTeacher && pendingMembers.length > 0
      ? [{ key: 'requests', label: `Requests (${pendingMembers.length})`, icon: Clock }]
      : []),
    { key: 'subjects', label: `Subjects (${subjects.length})`, icon: BookOpen },
    ...(isTeacher && subjectRequests.length > 0
      ? [{ key: 'subject-requests', label: `Subject Requests (${subjectRequests.length})`, icon: UserCheck }]
      : []),
  ];

  return (
    <div className="max-w-4xl mx-auto p-8 max-md:p-4">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 mb-6 bg-transparent border-none cursor-pointer transition-colors">
        <ArrowLeft size={16} /> Back
      </button>

      {/* Alerts */}
      {error && <div className="px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">{error}</div>}
      {successMsg && <div className="px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-green-50 text-green-600 border border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20">{successMsg}</div>}

      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6 mb-6">
        <div className="flex max-md:flex-col justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">{classroom.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">{classroom.courseId?.name} · {classroom.academicTermId?.name}</p>
            {classroom.description && <p className="text-sm text-gray-400 dark:text-gray-500">{classroom.description}</p>}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 dark:bg-slate-700 rounded-xl">
              <span className="text-sm font-mono font-semibold text-gray-700 dark:text-gray-200">{classroom.code}</span>
              <button onClick={copyCode} className="p-1 text-gray-400 hover:text-teal-600 cursor-pointer border-none bg-transparent"><Copy size={14} /></button>
            </div>
            <span className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold ${
              classroom.visibility === 'public' ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400'
              : classroom.visibility === 'restricted' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
              : 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400'
            }`}>
              {classroom.visibility === 'public' ? <Eye size={12} /> : <Lock size={12} />}
              {classroom.visibility?.replace('_', ' ')}
            </span>
          </div>
        </div>

        <div className="flex gap-4 mt-4 pt-4 border-t border-gray-100 dark:border-slate-700">
          <div className="text-center">
            <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{classroom.memberCount || approvedMembers.length}</p>
            <p className="text-xs text-gray-400">Members</p>
          </div>
          <div className="text-center">
            <p className="text-xl font-bold text-gray-900 dark:text-gray-100">{subjects.length}</p>
            <p className="text-xs text-gray-400">Subjects</p>
          </div>
          {pendingMembers.length > 0 && (
            <div className="text-center">
              <p className="text-xl font-bold text-amber-600 dark:text-amber-400">{pendingMembers.length}</p>
              <p className="text-xs text-gray-400">Pending</p>
            </div>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => setTab(t.key)} className={tabBtnCls(tab === t.key)}>
              <Icon size={16} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && <OverviewTab classroom={classroom} />}
      {tab === 'members' && <MembersTab members={approvedMembers} />}
      {tab === 'requests' && <RequestsTab members={pendingMembers} onAction={handleMembership} />}
      {tab === 'subjects' && (
        <SubjectsTab
          subjects={subjects} classroomId={id} isTeacher={isTeacher} isStudent={isStudent}
          myEnrollments={myEnrollments} onFlash={flash} onError={setError} onReload={loadAll}
        />
      )}
      {tab === 'subject-requests' && (
        <SubjectRequestsTab requests={subjectRequests} onFlash={flash} onError={setError} onReload={loadAll} />
      )}
    </div>
  );
};

/* ─── OVERVIEW ─── */
const OverviewTab = ({ classroom }) => (
  <div className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6">
    <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-4">Classroom Details</h3>
    <div className="grid grid-cols-2 max-md:grid-cols-1 gap-4 text-sm">
      {[
        ['Course', classroom.courseId?.name || '—'],
        ['Course Code', classroom.courseId?.code || '—'],
        ['Academic Term', classroom.academicTermId?.name || '—'],
        ['Year', classroom.year || '—'],
        ['Section', classroom.section || '—'],
        ['Max Students', classroom.maxStudents || '—'],
        ['Created By', `${classroom.createdBy?.firstName || ''} ${classroom.createdBy?.lastName || ''}`],
        ['Visibility', classroom.visibility?.replace('_', ' ') || '—'],
      ].map(([label, value]) => (
        <div key={label}>
          <p className="text-xs text-gray-400 dark:text-gray-500 mb-0.5">{label}</p>
          <p className="text-gray-800 dark:text-gray-200 font-medium capitalize">{value}</p>
        </div>
      ))}
    </div>
  </div>
);

/* ─── APPROVED MEMBERS ─── */
const MembersTab = ({ members }) => {
  const teachers = members.filter((m) => m.role === 'teacher');
  const students = members.filter((m) => m.role === 'student');

  if (!members.length) {
    return (
      <div className="text-center py-16">
        <Users size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-gray-400 font-medium">No members yet</p>
      </div>
    );
  }

  const renderMember = (m) => (
    <div key={m._id} className="flex items-center gap-3 p-3 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-xl">
      <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-teal-400 to-teal-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
        {m.userId?.firstName?.[0]}{m.userId?.lastName?.[0]}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{m.userId?.firstName} {m.userId?.lastName}</p>
        <p className="text-xs text-gray-400 truncate">{m.userId?.email}</p>
      </div>
      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
        m.role === 'teacher' ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
      }`}>{m.role}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      {teachers.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Teachers ({teachers.length})</h4>
          <div className="flex flex-col gap-2">{teachers.map(renderMember)}</div>
        </div>
      )}
      {students.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Students ({students.length})</h4>
          <div className="flex flex-col gap-2">{students.map(renderMember)}</div>
        </div>
      )}
    </div>
  );
};

/* ─── PENDING COURSE REQUESTS ─── */
const RequestsTab = ({ members, onAction }) => {
  const [actionLoading, setActionLoading] = useState(null);

  const handle = async (id, status) => {
    setActionLoading(id);
    await onAction(id, status);
    setActionLoading(null);
  };

  if (!members.length) {
    return (
      <div className="text-center py-16">
        <Clock size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-gray-400 font-medium">No pending requests</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {members.map((m) => (
        <div key={m._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
          <div className="flex items-center gap-4 flex-1">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-white flex items-center justify-center font-bold text-xs uppercase shrink-0">
              {m.userId?.firstName?.[0]}{m.userId?.lastName?.[0]}
            </div>
            <div>
              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{m.userId?.firstName} {m.userId?.lastName}</p>
              <p className="text-xs text-gray-400">{m.userId?.email}</p>
              {m.requestMessage && <p className="text-xs text-gray-400 italic mt-0.5">"{m.requestMessage}"</p>}
            </div>
          </div>
          <div className="flex gap-2 max-md:w-full">
            <button onClick={() => handle(m._id, 'approved')} disabled={actionLoading === m._id}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-green-100 text-green-700 hover:bg-green-600 hover:text-white dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
              <CheckCircle size={16} /> {actionLoading === m._id ? '...' : 'Approve'}
            </button>
            <button onClick={() => handle(m._id, 'rejected')} disabled={actionLoading === m._id}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-red-100 text-red-600 hover:bg-red-600 hover:text-white dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
              <XCircle size={16} /> Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

/* ─── SUBJECTS (teacher: manage, student: join) ─── */
const SubjectsTab = ({ subjects, classroomId, isTeacher, isStudent, myEnrollments, onFlash, onError, onReload }) => {
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: '', code: '', description: '', credits: 3 });
  const [submitting, setSubmitting] = useState(false);
  const [joiningId, setJoiningId] = useState(null);
  const [msgTarget, setMsgTarget] = useState(null);
  const [message, setMessage] = useState('');

  // Build enrollment status map: subjectId -> enrollment
  const enrollmentMap = {};
  (myEnrollments || []).forEach((e) => {
    const sid = e.subjectId?._id || e.subjectId;
    enrollmentMap[sid] = e;
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      await subjectAPI.create({ ...form, classroomId });
      onFlash('Subject added');
      setForm({ name: '', code: '', description: '', credits: 3 });
      setShowForm(false);
      onReload();
    } catch (err) { onError(err.response?.data?.message || 'Failed to add subject'); }
    finally { setSubmitting(false); }
  };

  const handleDelete = async (id) => {
    try { await subjectAPI.delete(id); onFlash('Subject removed'); onReload(); }
    catch { onError('Failed to delete subject'); }
  };

  const handleJoinSubject = async (subjectId) => {
    try {
      setJoiningId(subjectId);
      await subjectAPI.join(subjectId, message);
      onFlash('Subject join request sent!');
      setMessage('');
      setMsgTarget(null);
      onReload();
    } catch (err) { onError(err.response?.data?.message || 'Failed to request subject enrollment'); }
    finally { setJoiningId(null); }
  };

  const handleLeaveSubject = async (subjectId) => {
    try {
      await subjectAPI.leave(subjectId);
      onFlash('Left subject');
      onReload();
    } catch { onError('Failed to leave subject'); }
  };

  const statusBadge = (status) => {
    const map = {
      pending:  { cls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400', label: 'Pending', icon: Clock },
      approved: { cls: 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400', label: 'Enrolled', icon: CheckCircle },
      rejected: { cls: 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400', label: 'Rejected', icon: XCircle },
      removed:  { cls: 'bg-gray-100 text-gray-600 dark:bg-gray-500/10 dark:text-gray-400', label: 'Removed', icon: XCircle },
    };
    return map[status];
  };

  return (
    <>
      {isTeacher && (
        <div className="flex justify-end mb-4">
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-all cursor-pointer border-none">
            {showForm ? <X size={16} /> : <Plus size={16} />} {showForm ? 'Cancel' : 'Add Subject'}
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 mb-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} placeholder="Software Engineering" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Code *</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required className={inputCls} placeholder="CS401" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Credits</label><input type="number" min="1" max="10" value={form.credits} onChange={(e) => setForm({ ...form, credits: +e.target.value })} className={inputCls} /></div>
          </div>
          <div className="mb-4"><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></div>
          <button type="submit" disabled={submitting} className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-[13px] font-semibold bg-teal-600 text-white hover:bg-teal-700 transition-all cursor-pointer border-none disabled:opacity-60">
            <Plus size={16} /> {submitting ? 'Adding...' : 'Add Subject'}
          </button>
        </form>
      )}

      {subjects.length === 0 ? (
        <div className="text-center py-16">
          <BookOpen size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <p className="text-gray-400 font-medium">No subjects yet</p>
          {isTeacher && <p className="text-sm text-gray-400 mt-1">Click "Add Subject" to get started.</p>}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {subjects.map((s) => {
            const enrollment = enrollmentMap[s._id];
            const badge = enrollment ? statusBadge(enrollment.status) : null;
            const canJoin = isStudent && (!enrollment || enrollment.status === 'rejected' || enrollment.status === 'removed');
            const canLeave = isStudent && enrollment?.status === 'approved';

            const canClickSubject = isTeacher || (isStudent && enrollment?.status === 'approved');

            return (
              <div
                key={s._id}
                className={`bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-4 ${canClickSubject ? 'hover:shadow-md hover:border-teal-300 dark:hover:border-teal-600 cursor-pointer transition-all' : ''}`}
                onClick={canClickSubject ? () => navigate(`/subject/${s._id}`) : undefined}
              >
                <div className="flex justify-between items-start gap-4">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white flex items-center justify-center font-bold text-xs shrink-0">{s.code?.slice(0, 2)}</div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{s.name}</p>
                      <p className="text-xs text-gray-400">{s.code} · {s.credits} credits</p>
                      {/* Show teachers */}
                      {s.teachers?.length > 0 && (
                        <p className="text-xs text-gray-400 mt-0.5">
                          {s.teachers.map((t) => `${t.userId?.firstName || t.firstName} ${t.userId?.lastName || t.lastName}`).join(', ')}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {/* Enrollment badge for students */}
                    {badge && (
                      <span className={`flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${badge.cls}`}>
                        <badge.icon size={12} /> {badge.label}
                      </span>
                    )}
                    {/* Delete subject — sub-admin only (not teachers) */}
                    {canClickSubject && (
                      <ChevronRight size={18} className="text-gray-300 dark:text-gray-600" />
                    )}
                  </div>
                </div>

                {/* Student actions */}
                {isStudent && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-700" onClick={(e) => e.stopPropagation()}>
                    {canJoin && (
                      <>
                        {msgTarget === s._id && (
                          <input
                            value={message}
                            onChange={(e) => setMessage(e.target.value)}
                            placeholder="Message to teacher (optional)"
                            className="w-full px-3 py-2 mb-2 border border-gray-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-sm text-gray-900 dark:text-gray-100 placeholder:text-gray-400 focus:outline-none focus:border-teal-500 transition-all"
                          />
                        )}
                        <div className="flex gap-2">
                          <button onClick={() => setMsgTarget(msgTarget === s._id ? null : s._id)}
                            className="p-2 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-gray-400 hover:text-teal-600 transition-all cursor-pointer" title="Add message">
                            <Send size={14} />
                          </button>
                          <button onClick={() => handleJoinSubject(s._id)} disabled={joiningId === s._id}
                            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-semibold bg-deep text-white hover:bg-deep-dark transition-all cursor-pointer border-none disabled:opacity-60">
                            <LogIn size={14} /> {joiningId === s._id ? 'Requesting...' : enrollment?.status === 'rejected' ? 'Re-request' : 'Request to Join'}
                          </button>
                        </div>
                      </>
                    )}
                    {enrollment?.status === 'pending' && (
                      <p className="text-xs text-amber-600 dark:text-amber-400 font-medium text-center">
                        <Clock size={12} className="inline mr-1 -mt-0.5" /> Your request is awaiting teacher approval
                      </p>
                    )}
                    {canLeave && (
                      <button onClick={() => handleLeaveSubject(s._id)}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-semibold bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 transition-all cursor-pointer border-none">
                        <XCircle size={14} /> Leave Subject
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
};

/* ─── SUBJECT ENROLLMENT REQUESTS (teacher only) ─── */
const SubjectRequestsTab = ({ requests, onFlash, onError, onReload }) => {
  const [actionLoading, setActionLoading] = useState(null);

  const handle = async (enrollmentId, status) => {
    try {
      setActionLoading(enrollmentId);
      await subjectAPI.updateEnrollment(enrollmentId, status);
      onFlash(`Subject enrollment ${status}`);
      onReload();
    } catch (err) { onError(err.response?.data?.message || 'Failed to update enrollment'); }
    finally { setActionLoading(null); }
  };

  if (!requests.length) {
    return (
      <div className="text-center py-16">
        <UserCheck size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-gray-400 font-medium">No pending subject requests</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {requests.map((r) => (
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
              {r.requestMessage && <p className="text-xs text-gray-400 italic mt-0.5">"{r.requestMessage}"</p>}
            </div>
          </div>
          <div className="flex gap-2 max-md:w-full">
            <button onClick={() => handle(r._id, 'approved')} disabled={actionLoading === r._id}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-green-100 text-green-700 hover:bg-green-600 hover:text-white dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
              <CheckCircle size={16} /> {actionLoading === r._id ? '...' : 'Approve'}
            </button>
            <button onClick={() => handle(r._id, 'rejected')} disabled={actionLoading === r._id}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-semibold bg-red-100 text-red-600 hover:bg-red-600 hover:text-white dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 max-md:flex-1 max-md:justify-center">
              <XCircle size={16} /> Reject
            </button>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ManageClassroom;
