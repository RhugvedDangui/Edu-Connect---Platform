import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { classroomAPI } from '../services/api';
import { Users, BookOpen, Eye, Lock, LogIn } from 'lucide-react';

const MyClassrooms = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const r = await classroomAPI.getMy();
        if (r.success) setClassrooms(r.data);
      } catch { /* ignore */ }
      finally { setLoading(false); }
    })();
  }, []);

  const isTeacher = user?.role === 'teacher' || user?.role === 'admin';
  const teacherRooms = classrooms.filter((c) => c.memberRole === 'teacher');
  const studentRooms = classrooms.filter((c) => c.memberRole === 'student');

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mb-4" />
        <p>Loading classrooms...</p>
      </div>
    );
  }

  const renderCard = (c) => (
    <Link
      key={c._id}
      to={`/classroom/${c._id}`}
      className="group block p-5 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl hover:shadow-lg hover:border-teal-300 dark:hover:border-teal-600 transition-all no-underline"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">{c.name}</h3>
        <span className={`shrink-0 flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
          c.visibility === 'public' ? 'bg-green-100 text-green-700 dark:bg-green-500/10 dark:text-green-400'
          : c.visibility === 'restricted' ? 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
          : 'bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400'
        }`}>
          {c.visibility === 'public' ? <Eye size={10} /> : <Lock size={10} />}
          {c.visibility?.replace('_', ' ')}
        </span>
      </div>
      <p className="text-[13px] text-gray-500 dark:text-gray-400 mb-3">{c.courseId?.name} ({c.courseId?.code})</p>
      <div className="flex items-center gap-4 text-xs text-gray-400">
        <span className="flex items-center gap-1"><Users size={12} /> {c.section ? `Sec ${c.section}` : `Year ${c.year}`}</span>
        <span className="flex items-center gap-1"><BookOpen size={12} /> {c.academicTermId?.name || 'N/A'}</span>
      </div>
      <div className="mt-3 pt-3 border-t border-gray-100 dark:border-slate-700 flex items-center justify-between">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
          c.memberRole === 'teacher' ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400' : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
        }`}>{c.memberRole}</span>
        <span className="text-xs font-mono text-gray-400 dark:text-gray-500">{c.code}</span>
      </div>
    </Link>
  );

  return (
    <div className="max-w-5xl mx-auto p-8 max-md:p-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">My Classrooms</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{classrooms.length} classroom{classrooms.length !== 1 ? 's' : ''}</p>
        </div>
      </div>

      {classrooms.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen size={56} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
          <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-1">No classrooms yet</h3>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
            {isTeacher ? 'You have not been assigned to any classrooms yet.' : 'Join a course to see it here.'}
          </p>
          {!isTeacher && (
            <button onClick={() => navigate('/join-class')} className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold bg-deep text-white hover:bg-deep-dark transition-all cursor-pointer border-none">
              <LogIn size={18} /> Join a Course
            </button>
          )}
        </div>
      ) : (
        <>
          {teacherRooms.length > 0 && (
            <div className="mb-8">
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Teaching ({teacherRooms.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {teacherRooms.map(renderCard)}
              </div>
            </div>
          )}

          {studentRooms.length > 0 && (
            <div>
              <h2 className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Enrolled ({studentRooms.length})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {studentRooms.map(renderCard)}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MyClassrooms;
