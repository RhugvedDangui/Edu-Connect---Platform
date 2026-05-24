import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { subAdminAPI, departmentAPI } from '../../services/api';
import {
  Building2, BookOpen, Users, GraduationCap, Plus, Trash2, UserMinus,
  Archive, ChevronRight, RefreshCw, AlertTriangle, CheckCircle2,
  XCircle, Clock, ArrowRightLeft, Eye, UserPlus, ChevronDown,
} from 'lucide-react';

// ═══════════════════════════════════════════════════════
//  SUB-ADMIN DASHBOARD
//  Tabs: Overview | Manage Subjects | Students | Requests | Semester
// ═══════════════════════════════════════════════════════

const SubAdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [selectedClassroom, setSelectedClassroom] = useState(null);
  const [subjects, setSubjects] = useState({ active: [], archived: [] });
  const [students, setStudents] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState(null);

  // ── Forms ──
  const [showAddSubject, setShowAddSubject] = useState(false);
  const [showOpenElective, setShowOpenElective] = useState(false);
  const [showAssignTeacher, setShowAssignTeacher] = useState(null);
  const [showDemote, setShowDemote] = useState(null);
  const [showCreateStudent, setShowCreateStudent] = useState(false);
  const [progressResult, setProgressResult] = useState(null);
  const [newY1Classrooms, setNewY1Classrooms] = useState([]);
  const [subjectForm, setSubjectForm] = useState({ name: '', code: '', credits: 3, description: '', semester: '', type: 'core' });
  const [oeForm, setOeForm] = useState({ name: '', code: '', credits: 3, description: '', semester: '', originDepartmentCode: '' });
  const [assignForm, setAssignForm] = useState({ teacherId: '', role: 'primary' });
  const [demoteReason, setDemoteReason] = useState('');
  const [studentForm, setStudentForm] = useState({ firstName: '', lastName: '', email: '', password: '', rollNumber: '', phone: '' });
  const [confirmModal, setConfirmModal] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // ── Load data ──
  const loadOverview = useCallback(async () => {
    try {
      const res = await subAdminAPI.getDepartmentOverview();
      setOverview(res.data);
      setClassrooms(res.data.classrooms || []);
      setTeachers(res.data.teachers || []);
    } catch { showToast('Failed to load overview', 'error'); }
  }, []);

  const loadClassroomData = useCallback(async (classroomId) => {
    try {
      const [subjRes, studRes] = await Promise.all([
        subAdminAPI.getClassroomSubjects(classroomId),
        subAdminAPI.getClassroomStudents(classroomId),
      ]);
      setSubjects(subjRes.data);
      setStudents(studRes.data);
    } catch { showToast('Failed to load classroom data', 'error'); }
  }, []);

  const loadPendingRequests = useCallback(async () => {
    try {
      const res = await subAdminAPI.getPendingRequests();
      setPendingRequests(res.data);
    } catch { showToast('Failed to load requests', 'error'); }
  }, []);

  const loadDepartments = useCallback(async () => {
    try {
      const res = await departmentAPI.getAll();
      setDepartments(res.data || []);
    } catch {}
  }, []);

  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await Promise.all([loadOverview(), loadPendingRequests(), loadDepartments()]);
      setLoading(false);
    };
    init();
  }, [loadOverview, loadPendingRequests, loadDepartments]);

  useEffect(() => {
    if (selectedClassroom) loadClassroomData(selectedClassroom._id);
  }, [selectedClassroom, loadClassroomData]);

  // ── Actions ──
  const handleCreateSubject = async (e) => {
    e.preventDefault();
    if (!selectedClassroom) return;
    setActionLoading(true);
    try {
      await subAdminAPI.createSubject({ ...subjectForm, classroomId: selectedClassroom._id });
      showToast('Subject created successfully');
      setShowAddSubject(false);
      setSubjectForm({ name: '', code: '', credits: 3, description: '', semester: '', type: 'core' });
      loadClassroomData(selectedClassroom._id);
      loadOverview();
    } catch (err) { showToast(err.response?.data?.message || 'Error creating subject', 'error'); }
    setActionLoading(false);
  };

  const handleAddOpenElective = async (e) => {
    e.preventDefault();
    if (!selectedClassroom) return;
    setActionLoading(true);
    try {
      await subAdminAPI.addOpenElective({ ...oeForm, classroomId: selectedClassroom._id });
      showToast('Open elective added successfully');
      setShowOpenElective(false);
      setOeForm({ name: '', code: '', credits: 3, description: '', semester: '', originDepartmentCode: '' });
      loadClassroomData(selectedClassroom._id);
    } catch (err) { showToast(err.response?.data?.message || 'Error adding open elective', 'error'); }
    setActionLoading(false);
  };

  const handleDeleteSubject = (subjectId) => {
    setConfirmModal({
      title: 'Deactivate Subject',
      message: 'Are you sure you want to deactivate this subject?',
      danger: true,
      onConfirm: async () => {
        try {
          await subAdminAPI.deleteSubject(subjectId);
          showToast('Subject deactivated');
          loadClassroomData(selectedClassroom._id);
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setConfirmModal(null);
      },
    });
  };

  const handleAssignTeacher = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    try {
      await subAdminAPI.assignTeacher(showAssignTeacher, assignForm);
      showToast('Teacher assigned');
      setShowAssignTeacher(null);
      setAssignForm({ teacherId: '', role: 'primary' });
      loadClassroomData(selectedClassroom._id);
    } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
    setActionLoading(false);
  };

  const handleRemoveTeacher = (subjectId, teacherId) => {
    setConfirmModal({
      title: 'Remove Teacher',
      message: 'Remove this teacher from the subject?',
      danger: true,
      onConfirm: async () => {
        try {
          await subAdminAPI.removeTeacher(subjectId, teacherId);
          showToast('Teacher removed from subject');
          loadClassroomData(selectedClassroom._id);
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setConfirmModal(null);
      },
    });
  };

  const handleDemoteStudent = async () => {
    if (!showDemote || !selectedClassroom) return;
    setActionLoading(true);
    try {
      await subAdminAPI.demoteStudent({
        studentId: showDemote.userId?._id || showDemote.userId,
        classroomId: selectedClassroom._id,
        reason: demoteReason,
      });
      showToast('Student removed from classroom');
      setShowDemote(null);
      setDemoteReason('');
      loadClassroomData(selectedClassroom._id);
      loadOverview();
    } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
    setActionLoading(false);
  };

  const handleMoveStudent = async (membership, targetClassroomId) => {
    if (!selectedClassroom) return;
    setConfirmModal({
      title: 'Move Student',
      message: `Move ${membership.userId?.firstName} ${membership.userId?.lastName} to another year?`,
      onConfirm: async () => {
        setActionLoading(true);
        try {
          const res = await subAdminAPI.demoteStudent({
            studentId: membership.userId?._id || membership.userId,
            classroomId: selectedClassroom._id,
            reason: 'Moved to different year',
            targetClassroomId,
          });
          showToast(res.message || 'Student moved successfully');
          loadClassroomData(selectedClassroom._id);
          loadOverview();
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setActionLoading(false);
        setConfirmModal(null);
      },
    });
  };

  const handleMembershipAction = (membershipId, status) => {
    setConfirmModal({
      title: status === 'approved' ? 'Approve Request' : 'Reject Request',
      message: `Are you sure you want to ${status === 'approved' ? 'approve' : 'reject'} this join request?`,
      danger: status === 'rejected',
      onConfirm: async () => {
        try {
          await subAdminAPI.updateMembership(membershipId, status);
          showToast(`Request ${status}`);
          loadPendingRequests();
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setConfirmModal(null);
      },
    });
  };

  const handleProgressSemester = () => {
    setConfirmModal({
      title: 'Progress All Classrooms',
      message: `This will archive all current subjects in EVERY classroom in your department and advance them to the next semester. Final-year students will graduate. Continue?`,
      onConfirm: async () => {
        setActionLoading(true);
        try {
          const res = await subAdminAPI.progressSemester();
          setProgressResult(res.data);
          setNewY1Classrooms([]);
          showToast(res.message || 'All classrooms progressed');
          loadOverview();
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setActionLoading(false);
        setConfirmModal(null);
      },
    });
  };

  const handleCreateYearOne = async (courseId) => {
    setActionLoading(true);
    try {
      const res = await subAdminAPI.createYearOneClassroom({ courseId });
      showToast(res.message || 'Year 1 classroom created');
      setNewY1Classrooms((prev) => [...prev, res.data.classroom]);
      loadOverview();
    } catch (err) { showToast(err.response?.data?.message || 'Error creating classroom', 'error'); }
    setActionLoading(false);
  };

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    if (!selectedClassroom) return;
    setActionLoading(true);
    try {
      const res = await subAdminAPI.createStudent({ ...studentForm, classroomId: selectedClassroom._id });
      showToast(res.message || 'Student created');
      setShowCreateStudent(false);
      setStudentForm({ firstName: '', lastName: '', email: '', password: '', rollNumber: '', phone: '' });
      loadClassroomData(selectedClassroom._id);
      loadOverview();
    } catch (err) { showToast(err.response?.data?.message || 'Error creating student', 'error'); }
    setActionLoading(false);
  };

  const handleSetClassTeacher = (classroomId, teacherId) => {
    setConfirmModal({
      title: 'Set Class Teacher',
      message: 'Are you sure you want to set this teacher as the class teacher?',
      onConfirm: async () => {
        try {
          const res = await subAdminAPI.setClassTeacher(classroomId, { teacherId });
          showToast(res.message || 'Class teacher set');
          loadOverview();
        } catch (err) { showToast(err.response?.data?.message || 'Error', 'error'); }
        setConfirmModal(null);
      },
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-10 h-10 border-4 border-gray-200 border-t-teal-500 rounded-full animate-spin" />
      </div>
    );
  }

  const tabs = [
    { key: 'overview', label: 'Overview', icon: Building2 },
    { key: 'subjects', label: 'Manage Subjects', icon: BookOpen },
    { key: 'students', label: 'Students', icon: GraduationCap },
    { key: 'requests', label: `Requests${pendingRequests.length ? ` (${pendingRequests.length})` : ''}`, icon: Clock },
    { key: 'semester', label: 'Semester', icon: RefreshCw },
  ];

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-xl shadow-lg text-white text-sm font-medium animate-slide-in ${toast.type === 'error' ? 'bg-red-500' : 'bg-teal-600'}`}>
          {toast.msg}
        </div>
      )}

      {/* Confirm Modal */}
      {confirmModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={() => setConfirmModal(null)}>
          <div onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${confirmModal.danger ? 'bg-red-100 dark:bg-red-500/10' : 'bg-amber-100 dark:bg-amber-500/10'}`}>
                <AlertTriangle size={20} className={confirmModal.danger ? 'text-red-500' : 'text-amber-500'} />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{confirmModal.title}</h3>
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 ml-[52px]">{confirmModal.message}</p>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmModal(null)} className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600 transition-colors cursor-pointer border-none">Cancel</button>
              <button onClick={confirmModal.onConfirm} className={`px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer border-none ${confirmModal.danger ? 'bg-red-500 hover:bg-red-600' : 'bg-teal-500 hover:bg-teal-600'}`}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-white">
          Sub-Admin Dashboard
        </h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          {overview?.department?.name} — Manage subjects, students, and semesters
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 dark:bg-slate-800 rounded-xl p-1 mb-8 overflow-x-auto">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap transition-all ${
              activeTab === key
                ? 'bg-white dark:bg-slate-700 text-teal-700 dark:text-teal-400 shadow-sm'
                : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && <OverviewTab overview={overview} pendingCount={pendingRequests.length} />}
      {activeTab === 'subjects' && (
        <SubjectsTab
          classrooms={classrooms}
          selectedClassroom={selectedClassroom}
          setSelectedClassroom={setSelectedClassroom}
          subjects={subjects}
          teachers={teachers}
          departments={departments}
          showAddSubject={showAddSubject}
          setShowAddSubject={setShowAddSubject}
          showOpenElective={showOpenElective}
          setShowOpenElective={setShowOpenElective}
          showAssignTeacher={showAssignTeacher}
          setShowAssignTeacher={setShowAssignTeacher}
          subjectForm={subjectForm}
          setSubjectForm={setSubjectForm}
          oeForm={oeForm}
          setOeForm={setOeForm}
          assignForm={assignForm}
          setAssignForm={setAssignForm}
          actionLoading={actionLoading}
          onCreateSubject={handleCreateSubject}
          onAddOpenElective={handleAddOpenElective}
          onDeleteSubject={handleDeleteSubject}
          onAssignTeacher={handleAssignTeacher}
          onRemoveTeacher={handleRemoveTeacher}
        />
      )}
      {activeTab === 'students' && (
        <StudentsTab
          classrooms={classrooms}
          selectedClassroom={selectedClassroom}
          setSelectedClassroom={setSelectedClassroom}
          students={students}
          showDemote={showDemote}
          setShowDemote={setShowDemote}
          demoteReason={demoteReason}
          setDemoteReason={setDemoteReason}
          actionLoading={actionLoading}
          onDemote={handleDemoteStudent}
          onMoveStudent={handleMoveStudent}
          showCreateStudent={showCreateStudent}
          setShowCreateStudent={setShowCreateStudent}
          studentForm={studentForm}
          setStudentForm={setStudentForm}
          onCreateStudent={handleCreateStudent}
        />
      )}
      {activeTab === 'requests' && (
        <RequestsTab
          pendingRequests={pendingRequests}
          onAction={handleMembershipAction}
        />
      )}
      {activeTab === 'semester' && (
        <SemesterTab
          classrooms={classrooms}
          selectedClassroom={selectedClassroom}
          setSelectedClassroom={setSelectedClassroom}
          subjects={subjects}
          teachers={teachers}
          actionLoading={actionLoading}
          onProgress={handleProgressSemester}
          onSetClassTeacher={handleSetClassTeacher}
          progressResult={progressResult}
          newY1Classrooms={newY1Classrooms}
          onCreateYearOne={handleCreateYearOne}
          onCreateStudent={handleCreateStudent}
          studentForm={studentForm}
          setStudentForm={setStudentForm}
          showCreateStudent={showCreateStudent}
          setShowCreateStudent={setShowCreateStudent}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  OVERVIEW TAB
// ═══════════════════════════════════════════════════════
const OverviewTab = ({ overview, pendingCount }) => {
  if (!overview) return null;
  const stats = [
    { label: 'Courses', value: overview.courses?.length || 0, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
    { label: 'Classrooms', value: overview.classrooms?.length || 0, icon: Building2, color: 'text-teal-600 bg-teal-50' },
    { label: 'Teachers', value: overview.teachers?.length || 0, icon: Users, color: 'text-purple-600 bg-purple-50' },
    ...(pendingCount > 0 ? [{ label: 'Pending Requests', value: pendingCount, icon: Clock, color: 'text-amber-600 bg-amber-50' }] : []),
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="bg-white dark:bg-slate-800 rounded-xl p-5 border border-gray-100 dark:border-slate-700">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${color}`}>
              <Icon size={20} />
            </div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
            <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
          </div>
        ))}
      </div>

      {/* Classroom list */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">Classrooms</h3>
        <div className="space-y-3">
          {overview.classrooms?.map((c) => (
            <div key={c._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">{c.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {c.code} — {c.subjectCount} subjects, {c.studentCount} students
                  {c.archivedSubjectCount > 0 && ` (${c.archivedSubjectCount} archived)`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {c.isArchived && <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">Archived</span>}
                <ChevronRight size={16} className="text-gray-400" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  SUBJECTS TAB
// ═══════════════════════════════════════════════════════
const SubjectsTab = ({
  classrooms, selectedClassroom, setSelectedClassroom,
  subjects, teachers, departments,
  showAddSubject, setShowAddSubject, showOpenElective, setShowOpenElective,
  showAssignTeacher, setShowAssignTeacher,
  subjectForm, setSubjectForm, oeForm, setOeForm, assignForm, setAssignForm,
  actionLoading, onCreateSubject, onAddOpenElective, onDeleteSubject, onAssignTeacher, onRemoveTeacher,
}) => {
  const activeClassrooms = classrooms.filter((c) => !c.isArchived);

  return (
    <div className="space-y-6">
      {/* Classroom Selector */}
      <ClassroomSelector
        classrooms={activeClassrooms}
        selected={selectedClassroom}
        onSelect={setSelectedClassroom}
      />

      {selectedClassroom && (
        <>
          {/* Action buttons */}
          <div className="flex flex-wrap gap-3">
            <button onClick={() => { setShowAddSubject(true); setShowOpenElective(false); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors">
              <Plus size={16} /> Add Subject
            </button>
            <button onClick={() => { setShowOpenElective(true); setShowAddSubject(false); }}
              className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium hover:bg-purple-700 transition-colors">
              <ArrowRightLeft size={16} /> Add Open Elective
            </button>
          </div>

          {/* Add Subject Form */}
          {showAddSubject && (
            <FormCard title="Add New Subject" onClose={() => setShowAddSubject(false)}>
              <form onSubmit={onCreateSubject} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Subject Name" value={subjectForm.name} onChange={(v) => setSubjectForm({ ...subjectForm, name: v })} required />
                <Input label="Code" value={subjectForm.code} onChange={(v) => setSubjectForm({ ...subjectForm, code: v })} required />
                <Input label="Credits" type="number" value={subjectForm.credits} onChange={(v) => setSubjectForm({ ...subjectForm, credits: Number(v) })} />
                <Input label="Semester" type="number" value={subjectForm.semester} onChange={(v) => setSubjectForm({ ...subjectForm, semester: Number(v) })} />
                <Select label="Type" value={subjectForm.type} onChange={(v) => setSubjectForm({ ...subjectForm, type: v })}
                  options={[{ value: 'core', label: 'Core' }, { value: 'elective', label: 'Elective' }]} />
                <Input label="Description" value={subjectForm.description} onChange={(v) => setSubjectForm({ ...subjectForm, description: v })} />
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={actionLoading}
                    className="px-6 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
                    {actionLoading ? 'Creating...' : 'Create Subject'}
                  </button>
                </div>
              </form>
            </FormCard>
          )}

          {/* Add Open Elective Form */}
          {showOpenElective && (
            <FormCard title="Add Open Elective (from another department)" onClose={() => setShowOpenElective(false)}>
              <form onSubmit={onAddOpenElective} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="Subject Name" value={oeForm.name} onChange={(v) => setOeForm({ ...oeForm, name: v })} required />
                <Input label="Code" value={oeForm.code} onChange={(v) => setOeForm({ ...oeForm, code: v })} required />
                <Input label="Credits" type="number" value={oeForm.credits} onChange={(v) => setOeForm({ ...oeForm, credits: Number(v) })} />
                <Input label="Semester" type="number" value={oeForm.semester} onChange={(v) => setOeForm({ ...oeForm, semester: Number(v) })} />
                <Select label="Origin Department" value={oeForm.originDepartmentCode}
                  onChange={(v) => setOeForm({ ...oeForm, originDepartmentCode: v })}
                  options={departments.map((d) => ({ value: d.code, label: `${d.code} — ${d.name}` }))} />
                <Input label="Description" value={oeForm.description} onChange={(v) => setOeForm({ ...oeForm, description: v })} />
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={actionLoading}
                    className="px-6 py-2.5 bg-purple-600 text-white rounded-xl text-sm font-medium hover:bg-purple-700 disabled:opacity-50">
                    {actionLoading ? 'Adding...' : 'Add Open Elective'}
                  </button>
                </div>
              </form>
            </FormCard>
          )}

          {/* Assign Teacher Modal */}
          {showAssignTeacher && (
            <FormCard title="Assign Teacher to Subject" onClose={() => setShowAssignTeacher(null)}>
              <form onSubmit={onAssignTeacher} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Select label="Teacher" value={assignForm.teacherId}
                  onChange={(v) => setAssignForm({ ...assignForm, teacherId: v })}
                  options={teachers.map((t) => ({ value: t._id, label: `${t.firstName} ${t.lastName}` }))} />
                <Select label="Role" value={assignForm.role}
                  onChange={(v) => setAssignForm({ ...assignForm, role: v })}
                  options={[{ value: 'primary', label: 'Primary' }, { value: 'co_teacher', label: 'Co-Teacher' }, { value: 'assistant', label: 'Assistant' }]} />
                <div className="md:col-span-2 flex justify-end">
                  <button type="submit" disabled={actionLoading}
                    className="px-6 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
                    {actionLoading ? 'Assigning...' : 'Assign Teacher'}
                  </button>
                </div>
              </form>
            </FormCard>
          )}

          {/* Active Subjects */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Active Subjects ({subjects.active?.length || 0})
            </h3>
            {subjects.active?.length === 0 ? (
              <EmptyState text="No active subjects. Add one above." />
            ) : (
              <div className="space-y-3">
                {subjects.active?.map((s) => (
                  <SubjectCard
                    key={s._id}
                    subject={s}
                    onDelete={() => onDeleteSubject(s._id)}
                    onAssign={() => setShowAssignTeacher(s._id)}
                    onRemoveTeacher={(tid) => onRemoveTeacher(s._id, tid)}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Archived Subjects */}
          {subjects.archived?.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <Archive size={18} className="text-gray-400" /> Archived ({subjects.archived.length})
              </h3>
              <div className="space-y-3 opacity-80">
                {subjects.archived.map((s) => (
                  <SubjectCard key={s._id} subject={s} archived />
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  STUDENTS TAB
// ═══════════════════════════════════════════════════════
const StudentsTab = ({
  classrooms, selectedClassroom, setSelectedClassroom,
  students, showDemote, setShowDemote, demoteReason, setDemoteReason,
  actionLoading, onDemote, onMoveStudent,
  showCreateStudent, setShowCreateStudent, studentForm, setStudentForm, onCreateStudent,
}) => {
  const activeClassrooms = classrooms.filter((c) => !c.isArchived);
  const otherClassrooms = activeClassrooms.filter((c) => c._id !== selectedClassroom?._id);
  const approved = students.filter((s) => s.status === 'approved');
  const removed = students.filter((s) => s.status === 'removed');

  return (
    <div className="space-y-6">
      <ClassroomSelector classrooms={activeClassrooms} selected={selectedClassroom} onSelect={setSelectedClassroom} />

      {selectedClassroom && (
        <>
          {/* Create Student Button */}
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setShowCreateStudent(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 transition-colors">
              <UserPlus size={16} /> Create Student
            </button>
          </div>

          {/* Create Student Form */}
          {showCreateStudent && (
            <FormCard title="Create Student Account" onClose={() => setShowCreateStudent(false)}>
              <form onSubmit={onCreateStudent} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Input label="First Name" value={studentForm.firstName} onChange={(v) => setStudentForm({ ...studentForm, firstName: v })} required />
                <Input label="Last Name" value={studentForm.lastName} onChange={(v) => setStudentForm({ ...studentForm, lastName: v })} required />
                <Input label="Email" type="email" value={studentForm.email} onChange={(v) => setStudentForm({ ...studentForm, email: v })} required />
                <Input label="Password" type="password" value={studentForm.password} onChange={(v) => setStudentForm({ ...studentForm, password: v })} required />
                <Input label="Roll Number" value={studentForm.rollNumber} onChange={(v) => setStudentForm({ ...studentForm, rollNumber: v })} />
                <Input label="Phone" value={studentForm.phone} onChange={(v) => setStudentForm({ ...studentForm, phone: v })} />
                <div className="md:col-span-2">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
                    Student will be automatically enrolled in <strong>{selectedClassroom.name}</strong>.
                  </p>
                  <div className="flex justify-end">
                    <button type="submit" disabled={actionLoading}
                      className="px-6 py-2.5 bg-teal-600 text-white rounded-xl text-sm font-medium hover:bg-teal-700 disabled:opacity-50">
                      {actionLoading ? 'Creating...' : 'Create & Enroll Student'}
                    </button>
                  </div>
                </div>
              </form>
            </FormCard>
          )}

          {/* Demote Modal */}
          {showDemote && (
            <FormCard title={`Remove ${showDemote.userId?.firstName} ${showDemote.userId?.lastName}`} onClose={() => setShowDemote(null)}>
              <div className="space-y-4">
                <div className="p-3 bg-amber-50 dark:bg-amber-900/20 rounded-lg flex gap-3">
                  <AlertTriangle size={18} className="text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-700 dark:text-amber-400">
                    This will remove the student from the classroom and all enrolled subjects.
                    They will need to wait and re-join with the junior batch.
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Reason</label>
                  <textarea
                    value={demoteReason}
                    onChange={(e) => setDemoteReason(e.target.value)}
                    placeholder="e.g., Failed semester, disciplinary action..."
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none"
                  />
                </div>
                <div className="flex justify-end gap-3">
                  <button onClick={() => setShowDemote(null)}
                    className="px-4 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium">Cancel</button>
                  <button onClick={onDemote} disabled={actionLoading}
                    className="px-5 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 disabled:opacity-50">
                    {actionLoading ? 'Removing...' : 'Remove Student'}
                  </button>
                </div>
              </div>
            </FormCard>
          )}

          {/* Enrolled Students */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
              Enrolled Students ({approved.length})
            </h3>
            {approved.length === 0 ? (
              <EmptyState text="No enrolled students yet." />
            ) : (
              <div className="space-y-2">
                {approved.map((m) => (
                  <div key={m._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-teal-400 to-blue-500 flex items-center justify-center text-white text-sm font-bold">
                        {m.userId?.firstName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white text-sm">
                          {m.userId?.firstName} {m.userId?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">{m.userId?.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {otherClassrooms.length > 0 && (
                        <select
                          defaultValue=""
                          onChange={(e) => { if (e.target.value) onMoveStudent(m, e.target.value); }}
                          className="px-2 py-1.5 text-xs rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-700 dark:text-gray-300 focus:ring-2 focus:ring-teal-500 outline-none appearance-none"
                        >
                          <option value="">Move to Year...</option>
                          {otherClassrooms.map((c) => (
                            <option key={c._id} value={c._id}>Year {c.year} — {c.name}</option>
                          ))}
                        </select>
                      )}
                      <button onClick={() => setShowDemote(m)}
                        className="flex items-center gap-1.5 px-3 py-1.5 text-xs bg-red-50 text-red-600 rounded-lg hover:bg-red-100 font-medium transition-colors">
                        <UserMinus size={14} /> Remove
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Removed Students */}
          {removed.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <XCircle size={18} className="text-red-400" /> Removed Students ({removed.length})
              </h3>
              <div className="space-y-2">
                {removed.map((m) => (
                  <div key={m._id} className="flex items-center justify-between p-4 bg-red-50/50 dark:bg-red-900/10 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-gray-300 flex items-center justify-center text-gray-600 text-sm font-bold">
                        {m.userId?.firstName?.[0]}
                      </div>
                      <div>
                        <p className="font-medium text-gray-700 dark:text-gray-300 text-sm">
                          {m.userId?.firstName} {m.userId?.lastName}
                        </p>
                        <p className="text-xs text-gray-500">{m.requestMessage || 'Removed'}</p>
                      </div>
                    </div>
                    <span className="text-xs bg-red-100 text-red-600 px-2 py-1 rounded-full">Removed</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  REQUESTS TAB
// ═══════════════════════════════════════════════════════
const RequestsTab = ({ pendingRequests, onAction }) => {
  if (pendingRequests.length === 0) {
    return <EmptyState text="No pending join requests in your department." icon={CheckCircle2} />;
  }

  const studentRequests = pendingRequests.filter((r) => r.role === 'student');
  const teacherRequests = pendingRequests.filter((r) => r.role === 'teacher');

  return (
    <div className="space-y-6">
      {/* Teacher Requests */}
      {teacherRequests.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Users size={18} className="text-purple-500" />
            Teacher Course Requests ({teacherRequests.length})
          </h3>
          <div className="space-y-3">
            {teacherRequests.map((r) => (
              <div key={r._id} className="flex items-center justify-between p-4 bg-purple-50/50 dark:bg-purple-900/10 rounded-lg border border-purple-100 dark:border-purple-800/30">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                    {r.userId?.firstName?.[0]}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white text-sm">
                      {r.userId?.firstName} {r.userId?.lastName}
                      <span className="ml-2 text-xs bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-400 px-2 py-0.5 rounded-full">Teacher</span>
                    </p>
                    <p className="text-xs text-gray-500">{r.userId?.email}</p>
                    <p className="text-xs text-teal-600 mt-0.5">
                      {r.classroomId?.courseId?.name || r.classroomId?.name} — {r.classroomId?.code}
                    </p>
                    {r.requestMessage && (
                      <p className="text-xs text-gray-400 mt-0.5 italic">"{r.requestMessage}"</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onAction(r._id, 'approved')}
                    className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors">
                    <CheckCircle2 size={18} />
                  </button>
                  <button onClick={() => onAction(r._id, 'rejected')}
                    className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors">
                    <XCircle size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Student Requests */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
          Pending Student Requests ({studentRequests.length})
        </h3>
        {studentRequests.length === 0 ? (
          <EmptyState text="No pending student requests." />
        ) : (
          <div className="space-y-3">
            {studentRequests.map((r) => (
              <div key={r._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white text-sm font-bold">
                    {r.userId?.firstName?.[0]}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white text-sm">
                      {r.userId?.firstName} {r.userId?.lastName}
                    </p>
                    <p className="text-xs text-gray-500">{r.userId?.email}</p>
                    <p className="text-xs text-teal-600 mt-0.5">
                      {r.classroomId?.courseId?.name || r.classroomId?.name} — {r.classroomId?.code}
                    </p>
                    {r.requestMessage && (
                      <p className="text-xs text-gray-400 mt-0.5 italic">"{r.requestMessage}"</p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => onAction(r._id, 'approved')}
                    className="p-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 transition-colors">
                    <CheckCircle2 size={18} />
                  </button>
                  <button onClick={() => onAction(r._id, 'rejected')}
                    className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors">
                    <XCircle size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  SEMESTER TAB
// ═══════════════════════════════════════════════════════
const SemesterTab = ({
  classrooms, selectedClassroom, setSelectedClassroom, subjects, teachers, actionLoading,
  onProgress, onSetClassTeacher, progressResult, newY1Classrooms, onCreateYearOne,
  onCreateStudent, studentForm, setStudentForm, showCreateStudent, setShowCreateStudent,
}) => {
  const activeClassrooms = classrooms.filter((c) => !c.isArchived);
  const [addStudentClassroom, setAddStudentClassroom] = useState(null);

  return (
    <div className="space-y-6">
      {/* Class Teacher Assignment */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Class Teacher Assignment</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">Assign a class teacher to each classroom.</p>
        <div className="space-y-4">
          {activeClassrooms.map((c) => (
            <div key={c._id} className="flex max-md:flex-col items-center justify-between gap-4 p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">Year {c.year}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  {c.code} {c.classTeacherId ? ` • ${c.classTeacherId.firstName || ''} ${c.classTeacherId.lastName || ''}` : ' • No class teacher'}
                </p>
              </div>
              <div className="flex items-center gap-2 max-md:w-full">
                <select
                  defaultValue=""
                  onChange={(e) => { if (e.target.value) onSetClassTeacher(c._id, e.target.value); }}
                  className="px-3 py-2 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none appearance-none max-md:flex-1"
                >
                  <option value="">Set class teacher...</option>
                  {teachers.map((t) => (
                    <option key={t._id} value={t._id}>{t.firstName} {t.lastName}</option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Semester Progression */}
      <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">Semester Progression</h3>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
          Progress <strong>all classrooms</strong> in your department to the next semester at once.
          Final-year students will graduate.
        </p>

        {/* Current status of each classroom */}
        <div className="space-y-3 mb-6">
          {activeClassrooms.map((c) => {
            const currentSem = c.academicTermId?.semester === 1 ? 2 * c.year - 1 : 2 * c.year;
            const termLabel = c.academicTermId?.semester === 1 ? 'Odd' : 'Even';
            const maxSem = c.courseId?.totalSemesters || 8;
            const isFinal = currentSem >= maxSem;

            return (
              <div key={c._id} className="flex items-center justify-between p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">Year {c.year}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    Semester {currentSem} ({termLabel}) • {c.code}
                  </p>
                </div>
                <span className={`text-xs px-3 py-1 rounded-full font-medium ${isFinal ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' : 'bg-teal-100 text-teal-700 dark:bg-teal-900/30 dark:text-teal-400'}`}>
                  {isFinal ? 'Final Sem — Will Graduate' : `→ Sem ${currentSem + 1}`}
                </span>
              </div>
            );
          })}
        </div>

        {/* Progress All Button */}
        <button onClick={onProgress} disabled={actionLoading}
          className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 disabled:opacity-50 transition-colors w-full justify-center">
          <RefreshCw size={16} /> Progress All Classrooms to Next Semester
        </button>
      </div>

      {/* ── Post-Progression Results ── */}
      {progressResult && (
        <div className="space-y-6">
          {/* Progressed classrooms */}
          {progressResult.progressed?.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-green-200 dark:border-green-900/50 p-6">
              <h3 className="text-lg font-bold text-green-700 dark:text-green-400 mb-4 flex items-center gap-2">
                <CheckCircle2 size={20} /> Classrooms Progressed
              </h3>
              <div className="space-y-2">
                {progressResult.progressed.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-900/20 rounded-lg">
                    <div>
                      <p className="font-semibold text-gray-900 dark:text-white">Year {p.year}</p>
                      <p className="text-xs text-gray-500">Semester {p.from} → Semester {p.to}{p.yearAdvanced ? ' (Year Advanced)' : ''}</p>
                    </div>
                    <span className="text-xs bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400 px-3 py-1 rounded-full font-medium">Done</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Graduated batches — with Create Year 1 button */}
          {progressResult.graduated?.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-amber-200 dark:border-amber-900/50 p-6">
              <h3 className="text-lg font-bold text-amber-700 dark:text-amber-400 mb-2 flex items-center gap-2">
                <GraduationCap size={20} /> Graduated Batches
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">These batches have completed all semesters and have been archived. Create new Year 1 classrooms for incoming students.</p>
              <div className="space-y-4">
                {progressResult.graduated.map((g, i) => {
                  const alreadyCreated = newY1Classrooms.some(
                    (nc) => nc.courseId?.toString() === g.courseId?.toString()
                  );
                  return (
                    <div key={i} className="p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg">
                      <div className="flex items-center justify-between mb-2">
                        <div>
                          <p className="font-semibold text-gray-900 dark:text-white">Year {g.year} — Graduated</p>
                          <p className="text-xs text-gray-500">{g.courseName}</p>
                        </div>
                        <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400 px-3 py-1 rounded-full font-medium">Archived</span>
                      </div>
                      {alreadyCreated ? (
                        <div className="flex items-center gap-2 mt-3 text-sm text-green-600 dark:text-green-400">
                          <CheckCircle2 size={16} /> Year 1 classroom created
                        </div>
                      ) : (
                        <button
                          onClick={() => onCreateYearOne(g.courseId)}
                          disabled={actionLoading}
                          className="mt-3 flex items-center gap-2 px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 transition-colors"
                        >
                          <Plus size={16} /> Create Year 1 Classroom
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* New Y1 Classrooms — Add Students */}
          {newY1Classrooms.length > 0 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-900/50 p-6">
              <h3 className="text-lg font-bold text-teal-700 dark:text-teal-400 mb-4 flex items-center gap-2">
                <Users size={20} /> New Year 1 Classrooms
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Add students to the newly created classrooms.</p>
              <div className="space-y-4">
                {newY1Classrooms.map((nc) => (
                  <div key={nc._id} className="p-4 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-white">Year 1</p>
                        <p className="text-xs text-gray-500">{nc.code}</p>
                      </div>
                      <button
                        onClick={() => setAddStudentClassroom(addStudentClassroom?._id === nc._id ? null : nc)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors"
                      >
                        <UserPlus size={14} /> Add Students
                      </button>
                    </div>

                    {/* Inline add student form */}
                    {addStudentClassroom?._id === nc._id && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          try {
                            const res = await subAdminAPI.createStudent({
                              ...studentForm,
                              classroomId: nc._id,
                            });
                            setStudentForm({ firstName: '', lastName: '', email: '', password: '', rollNumber: '', phone: '' });
                            window.alert(res.message || 'Student created and enrolled');
                          } catch (err) {
                            window.alert(err.response?.data?.message || 'Error creating student');
                          }
                        }}
                        className="mt-4 space-y-3 border-t border-teal-200 dark:border-teal-800 pt-4"
                      >
                        <div className="grid grid-cols-2 gap-3">
                          <input placeholder="First Name *" required value={studentForm.firstName}
                            onChange={(e) => setStudentForm((f) => ({ ...f, firstName: e.target.value }))}
                            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                          <input placeholder="Last Name *" required value={studentForm.lastName}
                            onChange={(e) => setStudentForm((f) => ({ ...f, lastName: e.target.value }))}
                            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                        </div>
                        <input placeholder="Email *" type="email" required value={studentForm.email}
                          onChange={(e) => setStudentForm((f) => ({ ...f, email: e.target.value }))}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                        <input placeholder="Password *" type="password" required value={studentForm.password}
                          onChange={(e) => setStudentForm((f) => ({ ...f, password: e.target.value }))}
                          className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                        <div className="grid grid-cols-2 gap-3">
                          <input placeholder="Roll Number" value={studentForm.rollNumber}
                            onChange={(e) => setStudentForm((f) => ({ ...f, rollNumber: e.target.value }))}
                            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                          <input placeholder="Phone" value={studentForm.phone}
                            onChange={(e) => setStudentForm((f) => ({ ...f, phone: e.target.value }))}
                            className="px-3 py-2 rounded-lg border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none" />
                        </div>
                        <button type="submit" disabled={actionLoading}
                          className="w-full px-4 py-2 bg-teal-600 text-white rounded-lg text-sm font-semibold hover:bg-teal-700 disabled:opacity-50 transition-colors">
                          Create & Enroll Student
                        </button>
                      </form>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Archived preview */}
      {selectedClassroom && subjects.archived?.length > 0 && (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1 flex items-center gap-2">
            <Eye size={18} className="text-gray-400" /> Archived Subjects — Year {selectedClassroom.year}
          </h3>
          <p className="text-sm text-gray-500 mb-4">These subjects are from a previous semester and can be revisited.</p>
          <div className="space-y-2 opacity-80">
            {subjects.archived.map((s) => (
              <div key={s._id} className="flex items-center justify-between p-3 bg-gray-100 dark:bg-slate-600/50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-800 dark:text-gray-200 text-sm">{s.code} — {s.name}</p>
                  <p className="text-xs text-gray-500">
                    Sem {s.semester} • {s.credits} credits
                    {s.teachers?.length > 0 && ` • ${s.teachers.map(t => `${t.userId?.firstName} ${t.userId?.lastName}`).join(', ')}`}
                  </p>
                </div>
                <span className="text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">Archived</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════
//  SHARED COMPONENTS
// ═══════════════════════════════════════════════════════
const ClassroomSelector = ({ classrooms, selected, onSelect }) => (
  <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-4">
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Select Classroom</label>
    <div className="relative">
      <select
        value={selected?._id || ''}
        onChange={(e) => {
          const c = classrooms.find((c) => c._id === e.target.value);
          onSelect(c || null);
        }}
        className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm appearance-none pr-10 focus:ring-2 focus:ring-teal-500 outline-none"
      >
        <option value="">— Choose a classroom —</option>
        {classrooms.map((c) => (
          <option key={c._id} value={c._id}>
            {c.name} ({c.code})
          </option>
        ))}
      </select>
      <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
    </div>
  </div>
);

const SubjectCard = ({ subject, archived, onDelete, onAssign, onRemoveTeacher }) => (
  <div className="p-4 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-mono text-xs bg-teal-100 dark:bg-teal-900/40 text-teal-700 dark:text-teal-400 px-2 py-0.5 rounded">
            {subject.code}
          </span>
          <span className="font-semibold text-gray-900 dark:text-white text-sm">{subject.name}</span>
          {subject.type === 'open_elective' && (
            <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">Open Elective</span>
          )}
          {subject.type === 'elective' && (
            <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">Elective</span>
          )}
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Sem {subject.semester || '—'} • {subject.credits} credits
        </p>
        {subject.teachers?.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {subject.teachers.map((t) => (
              <span key={t.userId?._id || t._id} className="inline-flex items-center gap-1 text-xs bg-white dark:bg-slate-600 text-gray-700 dark:text-gray-300 px-2 py-1 rounded-lg border border-gray-200 dark:border-slate-500">
                {t.userId?.firstName} {t.userId?.lastName} ({t.role})
                {!archived && onRemoveTeacher && (
                  <button onClick={() => onRemoveTeacher(t.userId?._id)} className="text-red-400 hover:text-red-600 ml-0.5">
                    <XCircle size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>
        )}
      </div>
      {!archived && (
        <div className="flex gap-1.5 ml-3">
          <button onClick={onAssign} title="Assign teacher"
            className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors">
            <UserPlus size={16} />
          </button>
          <button onClick={onDelete} title="Deactivate subject"
            className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg transition-colors">
            <Trash2 size={16} />
          </button>
        </div>
      )}
    </div>
  </div>
);

const FormCard = ({ title, onClose, children }) => (
  <div className="bg-white dark:bg-slate-800 rounded-xl border border-gray-100 dark:border-slate-700 p-6">
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white">{title}</h3>
      <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
    </div>
    {children}
  </div>
);

const Input = ({ label, value, onChange, type = 'text', required, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      required={required}
      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none"
      {...props}
    />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div>
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-white text-sm focus:ring-2 focus:ring-teal-500 outline-none appearance-none"
    >
      <option value="">Select...</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>{opt.label}</option>
      ))}
    </select>
  </div>
);

const EmptyState = ({ text, icon: Icon = BookOpen }) => (
  <div className="text-center py-10">
    <Icon size={40} className="mx-auto text-gray-300 dark:text-gray-600 mb-3" />
    <p className="text-gray-500 dark:text-gray-400 text-sm">{text}</p>
  </div>
);

export default SubAdminDashboard;
