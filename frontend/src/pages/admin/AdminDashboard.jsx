import { useState, useEffect } from 'react';
import { roleRequestAPI, adminAPI, departmentAPI, courseAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  CheckCircle, XCircle, Clock, User, AlertTriangle, UserMinus, Users,
  Building2, GraduationCap, Plus, Pencil, Trash2, X, UserPlus, BookOpen,
}from 'lucide-react';

/* ─── tiny reusable bits ─── */
const Badge = ({ status }) => {
  const map = {
    pending: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    approved: 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400',
    rejected: 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400',
  };
  const icons = { pending: Clock, approved: CheckCircle, rejected: XCircle };
  const Icon = icons[status] || Clock;
  return (
    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide ${map[status] || map.pending}`}>
      <Icon size={14} /> {status}
    </span>
  );
};

const Alert = ({ type, message }) => {
  if (!message) return null;
  const s = type === 'error'
    ? 'bg-red-50 text-red-600 border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
    : 'bg-green-50 text-green-600 border-green-200 dark:bg-green-500/10 dark:text-green-400 dark:border-green-500/20';
  return <div className={`px-4 py-3 rounded-xl text-sm font-medium mb-4 border ${s}`}>{message}</div>;
};

const Spinner = ({ text }) => (
  <div className="text-center py-16 text-gray-400">
    <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mx-auto mb-4" />
    <p>{text}</p>
  </div>
);

const Empty = ({ icon: Icon, title, sub }) => (
  <div className="text-center py-16">
    <Icon size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
    <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-1">{title}</h3>
    <p className="text-sm text-gray-400 dark:text-gray-500">{sub}</p>
  </div>
);

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' });

const tabBtnCls = (active) =>
  `flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all cursor-pointer whitespace-nowrap ${
    active ? 'bg-deep text-white border-transparent' : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:text-gray-900 dark:hover:text-gray-100'
  }`;

const filterBtnCls = (active) =>
  `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
    active ? 'bg-deep text-white border-deep' : 'bg-white dark:bg-slate-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-slate-700 hover:text-gray-900 dark:hover:text-gray-100'
  }`;

const inputCls =
  'w-full px-3 py-2.5 border border-gray-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-700 text-gray-900 dark:text-gray-100 text-sm focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 transition-all';

const btnPrimary =
  'px-4 py-2.5 rounded-xl bg-deep text-white text-sm font-semibold hover:bg-deep-dark transition-colors cursor-pointer border-none disabled:opacity-50 disabled:cursor-not-allowed';

const btnDanger =
  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold bg-red-100 text-red-600 hover:bg-red-600 hover:text-white dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed';

const btnSuccess =
  'flex items-center gap-1.5 px-3 py-2 rounded-lg text-[13px] font-semibold bg-green-100 text-green-700 hover:bg-green-600 hover:text-white dark:bg-green-500/10 dark:text-green-400 dark:hover:bg-green-600 dark:hover:text-white transition-all cursor-pointer border-none disabled:opacity-60 disabled:cursor-not-allowed';

/* ─── confirmation modal ─── */
const ConfirmModal = ({ open, title, message, confirmLabel, danger, onConfirm, onCancel, loading }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm" onClick={onCancel}>
      <div onClick={(e) => e.stopPropagation()} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-6 max-w-md w-full mx-4 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${danger ? 'bg-red-100 dark:bg-red-500/10' : 'bg-amber-100 dark:bg-amber-500/10'}`}>
            <AlertTriangle size={20} className={danger ? 'text-red-500' : 'text-amber-500'} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</h3>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-6 ml-[52px]">{message}</p>
        <div className="flex justify-end gap-3">
          <button onClick={onCancel} disabled={loading} className="px-4 py-2.5 rounded-xl text-sm font-semibold bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-700 dark:text-gray-300 dark:hover:bg-slate-600 transition-colors cursor-pointer border-none">Cancel</button>
          <button onClick={onConfirm} disabled={loading} className={`px-4 py-2.5 rounded-xl text-sm font-semibold text-white transition-colors cursor-pointer border-none disabled:opacity-50 ${danger ? 'bg-red-500 hover:bg-red-600' : 'bg-teal-500 hover:bg-teal-600'}`}>
            {loading ? 'Processing...' : confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
};

const AdminDashboard = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('requests');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const flash = (msg) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 3000); };

  if (user?.role !== 'admin') {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400">
        <AlertTriangle size={48} className="mb-4 text-amber-500" />
        <h2 className="text-xl font-semibold text-gray-600 dark:text-gray-300 mb-2">Access Denied</h2>
        <p className="text-sm text-gray-400">You need admin privileges.</p>
      </div>
    );
  }

  const TABS = [
    { key: 'requests', label: 'Role Requests', icon: Clock },
    { key: 'teachers', label: 'Teachers', icon: Users },
    { key: 'semesters', label: 'Semesters', icon: BookOpen },
    { key: 'departments', label: 'Departments', icon: Building2 },
    { key: 'courses', label: 'Courses', icon: GraduationCap },
  ];

  return (
    <div className="max-w-5xl mx-auto p-8 max-md:p-4">
      <Alert type="error" message={error} />
      <Alert type="success" message={successMsg} />

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map((t) => {
          const Icon = t.icon;
          return (
            <button key={t.key} onClick={() => { setActiveTab(t.key); setError(''); }} className={tabBtnCls(activeTab === t.key)}>
              <Icon size={18} /> <span className="hidden sm:inline">{t.label}</span>
            </button>
          );
        })}
      </div>

      {activeTab === 'requests' && <RoleRequestsTab onError={setError} onFlash={flash} />}
      {activeTab === 'teachers' && <TeachersTab onError={setError} onFlash={flash} />}
      {activeTab === 'semesters' && <SemestersTab onError={setError} onFlash={flash} />}
      {activeTab === 'departments' && <DepartmentsTab onError={setError} onFlash={flash} />}
      {activeTab === 'courses' && <CoursesTab onError={setError} onFlash={flash} />}
    </div>
  );
};

/* ═══ ROLE REQUESTS ═══ */
const RoleRequestsTab = ({ onError, onFlash }) => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('pending');
  const [actionLoading, setActionLoading] = useState(null);
  const [confirm, setConfirm] = useState(null);

  const load = async () => {
    try { setLoading(true); const r = await roleRequestAPI.getAll({ status: filter }); if (r.success) setRequests(r.data); }
    catch { onError('Failed to load requests'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, [filter]);

  const handleReview = async (id, status) => {
    try {
      setActionLoading(id);
      const r = await roleRequestAPI.review(id, { status, reviewNote: `${status} by admin` });
      if (r.success) { onFlash(`Request ${status}`); setConfirm(null); load(); }
    } catch { onError('Failed to process request'); } finally { setActionLoading(null); }
  };

  return (
    <>
      <ConfirmModal
        open={!!confirm}
        title={confirm?.status === 'approved' ? 'Approve Request' : 'Reject Request'}
        message={`Are you sure you want to ${confirm?.status} the teacher request from ${confirm?.name}?`}
        confirmLabel={confirm?.status === 'approved' ? 'Approve' : 'Reject'}
        danger={confirm?.status === 'rejected'}
        onConfirm={() => handleReview(confirm.id, confirm.status)}
        onCancel={() => setConfirm(null)}
        loading={!!actionLoading}
      />
      <div className="flex gap-2 mb-5">
        {['pending', 'approved', 'rejected'].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={filterBtnCls(filter === s)}>
            {s === 'pending' && <Clock size={14} />}{s === 'approved' && <CheckCircle size={14} />}{s === 'rejected' && <XCircle size={14} />}
            {s.charAt(0).toUpperCase() + s.slice(1)}
          </button>
        ))}
      </div>

      {loading ? <Spinner text="Loading requests..." /> : requests.length === 0 ? (
        <Empty icon={User} title={`No ${filter} requests`} sub={`No ${filter} teacher role requests at the moment.`} />
      ) : (
        <div className="flex flex-col gap-3">
          {requests.map((req) => (
            <div key={req._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-white flex items-center justify-center font-bold text-base uppercase shrink-0">
                  {req.userId?.firstName?.[0]}{req.userId?.lastName?.[0]}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{req.userId?.firstName} {req.userId?.lastName}</h3>
                  <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-0.5">{req.userId?.email}</p>
                  {req.justification && <p className="text-[13px] text-gray-400 dark:text-gray-500 italic mb-0.5">{req.justification}</p>}
                  <span className="text-xs text-gray-400 dark:text-gray-500">{fmtDate(req.createdAt)}</span>
                </div>
              </div>
              <div className="flex flex-col items-end max-md:items-start max-md:w-full gap-2.5">
                <Badge status={req.status} />
                {req.status === 'pending' && (
                  <div className="flex gap-2 max-md:w-full">
                    <button onClick={() => setConfirm({ id: req._id, status: 'approved', name: `${req.userId?.firstName} ${req.userId?.lastName}` })} disabled={actionLoading === req._id} className={btnSuccess}>
                      <CheckCircle size={16} /> Approve
                    </button>
                    <button onClick={() => setConfirm({ id: req._id, status: 'rejected', name: `${req.userId?.firstName} ${req.userId?.lastName}` })} disabled={actionLoading === req._id} className={btnDanger}>
                      <XCircle size={16} /> Reject
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

/* ═══ TEACHERS ═══ */
const TeachersTab = ({ onError, onFlash }) => {
  const [teachers, setTeachers] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', departmentId: '', phone: '' });

  const load = async () => {
    try {
      setLoading(true);
      const [t, d] = await Promise.all([adminAPI.getTeachers(), departmentAPI.getAll()]);
      if (t.success) setTeachers(t.data);
      if (d.success) setDepartments(d.data);
    } catch { onError('Failed to load teachers'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const resetForm = () => { setForm({ firstName: '', lastName: '', email: '', password: '', departmentId: '', phone: '' }); setShowForm(false); };

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const r = await adminAPI.createTeacher(form);
      if (r.success) { onFlash(r.message); resetForm(); load(); }
    } catch (err) { onError(err.response?.data?.message || 'Error creating teacher'); }
  };

  const handleRemove = async () => {
    try {
      setActionLoading(confirm.id);
      const r = await adminAPI.removeTeacher(confirm.id);
      if (r.success) { onFlash(r.message); setConfirm(null); load(); }
    } catch { onError('Failed to remove teacher'); } finally { setActionLoading(null); }
  };

  return (
    <>
      <ConfirmModal
        open={!!confirm}
        title="Remove Teacher"
        message={`Are you sure you want to permanently remove ${confirm?.name}? This will delete their account and all associated data.`}
        confirmLabel="Yes, Remove"
        danger
        onConfirm={handleRemove}
        onCancel={() => setConfirm(null)}
        loading={!!actionLoading}
      />

      <div className="flex justify-end mb-4">
        <button onClick={() => { resetForm(); setShowForm(true); }} className={btnPrimary}><UserPlus size={16} className="inline mr-1" />Create Teacher</button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Create Teacher Account</h3>
            <button type="button" onClick={resetForm} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer border-none bg-transparent"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">First Name *</label><input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} required className={inputCls} placeholder="John" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Last Name *</label><input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} required className={inputCls} placeholder="Doe" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Email *</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required className={inputCls} placeholder="teacher@edu.com" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Password *</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} className={inputCls} placeholder="Min 6 characters" /></div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Department *</label>
              <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} required className={inputCls}>
                <option value="">Select department</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
              </select>
            </div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Phone</label><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} placeholder="Optional" /></div>
          </div>
          <button type="submit" className={btnPrimary}>Create Teacher</button>
        </form>
      )}

      {loading ? <Spinner text="Loading teachers..." /> : !teachers.length ? (
        <Empty icon={Users} title="No teachers yet" sub="Create a teacher account above." />
      ) : (
        <div className="flex flex-col gap-3">
          {teachers.map((t) => (
            <div key={t._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl hover:shadow-md transition-shadow">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-white flex items-center justify-center font-bold text-base uppercase shrink-0">
                  {t.firstName?.[0]}{t.lastName?.[0]}
                </div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{t.firstName} {t.lastName}</h3>
                  <p className="text-[13px] text-gray-500 dark:text-gray-400">{t.email}</p>
                  <span className="text-xs text-gray-400 dark:text-gray-500">Joined: {fmtDate(t.createdAt)}</span>
                </div>
              </div>
              <button onClick={() => setConfirm({ id: t._id, name: `${t.firstName} ${t.lastName}` })} className={btnDanger}><UserMinus size={16} /> Remove</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

/* ═══ DEPARTMENTS ═══ */
const DepartmentsTab = ({ onError, onFlash }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', description: '' });
  const [confirm, setConfirm] = useState(null);

  const load = async () => {
    try { setLoading(true); const r = await departmentAPI.getAll(); if (r.success) setItems(r.data); }
    catch { onError('Failed to load departments'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const resetForm = () => { setForm({ name: '', code: '', description: '' }); setShowForm(false); setEditing(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await departmentAPI.update(editing, form); onFlash('Department updated'); }
      else { await departmentAPI.create(form); onFlash('Department created'); }
      resetForm(); load();
    } catch (err) { onError(err.response?.data?.message || 'Error saving department'); }
  };

  const handleEdit = (d) => { setForm({ name: d.name, code: d.code, description: d.description || '' }); setEditing(d._id); setShowForm(true); };

  const handleDelete = async () => {
    try { await departmentAPI.delete(confirm.id); onFlash('Department deactivated'); setConfirm(null); load(); }
    catch { onError('Error deleting department'); }
  };

  return (
    <>
      <ConfirmModal
        open={!!confirm}
        title="Delete Department"
        message={`Are you sure you want to deactivate "${confirm?.name}"? This cannot be undone easily.`}
        confirmLabel="Deactivate"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirm(null)}
      />

      <div className="flex justify-end mb-4">
        <button onClick={() => { resetForm(); setShowForm(true); }} className={btnPrimary}><Plus size={16} className="inline mr-1" />Add Department</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{editing ? 'Edit' : 'New'} Department</h3>
            <button type="button" onClick={resetForm} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer border-none bg-transparent"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} placeholder="Computer Science" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Code *</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required className={inputCls} placeholder="CS" /></div>
          </div>
          <div className="mb-4"><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></div>
          <button type="submit" className={btnPrimary}>{editing ? 'Update' : 'Create'}</button>
        </form>
      )}

      {loading ? <Spinner text="Loading departments..." /> : items.length === 0 ? (
        <Empty icon={Building2} title="No departments" sub="Create your first department above." />
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((d) => (
            <div key={d._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 text-white flex items-center justify-center font-bold text-sm shrink-0">{d.code?.slice(0, 2)}</div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{d.name}</h3>
                  <p className="text-[13px] text-gray-500 dark:text-gray-400">Code: {d.code}</p>
                  {d.description && <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">{d.description}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleEdit(d)} className="p-2 rounded-lg text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-all cursor-pointer border-none bg-transparent"><Pencil size={16} /></button>
                <button onClick={() => setConfirm({ id: d._id, name: d.name })} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all cursor-pointer border-none bg-transparent"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

/* ═══ COURSES ═══ */
const CoursesTab = ({ onError, onFlash }) => {
  const [items, setItems] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', code: '', departmentId: '', duration: 4, totalSemesters: 8, type: 'core', description: '' });
  const [confirm, setConfirm] = useState(null);

  const load = async () => {
    try {
      setLoading(true);
      const [c, d] = await Promise.all([courseAPI.getAll(), departmentAPI.getAll()]);
      if (c.success) setItems(c.data);
      if (d.success) setDepartments(d.data);
    } catch { onError('Failed to load courses'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const resetForm = () => { setForm({ name: '', code: '', departmentId: '', duration: 4, totalSemesters: 8, type: 'core', description: '' }); setShowForm(false); setEditing(null); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) { await courseAPI.update(editing, form); onFlash('Course updated'); }
      else { await courseAPI.create(form); onFlash('Course created'); }
      resetForm(); load();
    } catch (err) { onError(err.response?.data?.message || 'Error saving course'); }
  };

  const handleEdit = (c) => {
    setForm({ name: c.name, code: c.code, departmentId: c.departmentId?._id || c.departmentId, duration: c.duration, totalSemesters: c.totalSemesters, type: c.type, description: c.description || '' });
    setEditing(c._id); setShowForm(true);
  };

  const handleDelete = async () => {
    try { await courseAPI.delete(confirm.id); onFlash('Course deactivated'); setConfirm(null); load(); }
    catch { onError('Error deleting course'); }
  };

  return (
    <>
      <ConfirmModal
        open={!!confirm}
        title="Delete Course"
        message={`Are you sure you want to deactivate "${confirm?.name}"?`}
        confirmLabel="Deactivate"
        danger
        onConfirm={handleDelete}
        onCancel={() => setConfirm(null)}
      />

      <div className="flex justify-end mb-4">
        <button onClick={() => { resetForm(); setShowForm(true); }} className={btnPrimary}><Plus size={16} className="inline mr-1" />Add Course</button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{editing ? 'Edit' : 'New'} Course</h3>
            <button type="button" onClick={resetForm} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 cursor-pointer border-none bg-transparent"><X size={18} /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required className={inputCls} placeholder="B.E. Computer Science" /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Code *</label><input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} required className={inputCls} placeholder="BECS" /></div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Department *</label>
              <select value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} required className={inputCls}>
                <option value="">Select department</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.name} ({d.code})</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className={inputCls}>
                <option value="core">Core</option>
                <option value="elective">Elective</option>
                <option value="open_elective">Open Elective</option>
              </select>
            </div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Duration (years)</label><input type="number" min="1" max="6" value={form.duration} onChange={(e) => setForm({ ...form, duration: +e.target.value })} className={inputCls} /></div>
            <div><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Total Semesters</label><input type="number" min="1" max="12" value={form.totalSemesters} onChange={(e) => setForm({ ...form, totalSemesters: +e.target.value })} className={inputCls} /></div>
          </div>
          <div className="mb-4"><label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Description</label><input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className={inputCls} /></div>
          <button type="submit" className={btnPrimary}>{editing ? 'Update' : 'Create'}</button>
        </form>
      )}

      {loading ? <Spinner text="Loading courses..." /> : items.length === 0 ? (
        <Empty icon={GraduationCap} title="No courses" sub="Create departments first, then add courses." />
      ) : (
        <div className="flex flex-col gap-3">
          {items.map((c) => (
            <div key={c._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
              <div className="flex items-center gap-4 flex-1">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">{c.code?.slice(0, 3)}</div>
                <div>
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">{c.name}</h3>
                  <p className="text-[13px] text-gray-500 dark:text-gray-400">{c.code} · {c.departmentId?.name || '—'} · {c.duration}yr / {c.totalSemesters} sems</p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                    c.type === 'core' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                    : c.type === 'elective' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                    : 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400'
                  }`}>{c.type?.replace('_', ' ')}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button onClick={() => handleEdit(c)} className="p-2 rounded-lg text-gray-400 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-500/10 transition-all cursor-pointer border-none bg-transparent"><Pencil size={16} /></button>
                <button onClick={() => setConfirm({ id: c._id, name: c.name })} className="p-2 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 transition-all cursor-pointer border-none bg-transparent"><Trash2 size={16} /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
};

/* ═══ SEMESTERS OVERVIEW (Admin — read-only) ═══ */
const SemestersTab = ({ onError }) => {
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try { setLoading(true); const r = await adminAPI.getSemesterOverview(); if (r.success) setOverview(r.data); }
    catch { onError('Failed to load semester overview'); } finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  if (loading) return <Spinner text="Loading semester overview..." />;
  if (!overview.length) return <Empty icon={BookOpen} title="No data" sub="No departments have classrooms yet." />;

  return (
    <div className="flex flex-col gap-6">
      {overview.map((dept) => (
        <div key={dept.department._id} className="bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl overflow-hidden">
          <div className="px-5 py-4 bg-gradient-to-r from-deep/5 to-transparent dark:from-deep/10 border-b border-gray-200 dark:border-slate-700">
            <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <Building2 size={18} className="text-deep" /> {dept.department.name}
              <span className="text-xs text-gray-400 font-normal">({dept.department.code})</span>
            </h3>
          </div>

          {dept.classrooms.length === 0 ? (
            <p className="text-sm text-gray-400 p-5">No classrooms in this department.</p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-700">
              {dept.classrooms.map((c) => {
                const maxSem = c.courseId?.totalSemesters || 8;
                const isFinal = c.currentSemester >= maxSem;
                return (
                  <div key={c._id} className="flex max-md:flex-col justify-between items-center max-md:items-start gap-4 px-5 py-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-11 h-11 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 ${
                        isFinal ? 'bg-gray-100 dark:bg-slate-700 text-gray-400' : 'bg-gradient-to-br from-teal-400 to-teal-600 text-white'
                      }`}>Y{c.year}</div>
                      <div>
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100">{c.name}</h4>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {c.courseId?.name} · Semester {c.currentSemester}/{maxSem}
                          {c.classTeacherId && ` · CT: ${c.classTeacherId.firstName} ${c.classTeacherId.lastName}`}
                        </p>
                        <p className="text-xs text-gray-400 dark:text-gray-500">
                          {c.studentCount} students · {c.academicTermId?.name || '—'}
                        </p>
                      </div>
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      isFinal ? 'bg-gray-100 text-gray-500 dark:bg-slate-700 dark:text-gray-400' : 'bg-teal-100 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400'
                    }`}>Sem {c.currentSemester}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

export default AdminDashboard;
