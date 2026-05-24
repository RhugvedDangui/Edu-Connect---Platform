import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { classroomAPI } from '../services/api';
import { BookOpen, Users, Clock, AlertCircle, ArrowRight } from 'lucide-react';

const JoinedClasses = () => {
  const navigate = useNavigate();
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      setLoading(true);
      setError('');
      const res = await classroomAPI.getMy();
      if (res.success) setClassrooms(res.data);
    } catch {
      setError('Failed to load your classrooms');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400 text-sm">
        <div className="w-10 h-10 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin mb-4" />
        <p>Loading your classes...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto p-8 max-md:p-4">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl max-md:text-lg font-bold text-gray-900 dark:text-gray-100">My Classes</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {classrooms.length} {classrooms.length === 1 ? 'class' : 'classes'} joined
          </p>
        </div>
        <button
          onClick={() => navigate('/join-class')}
          className="px-4 py-2.5 rounded-xl bg-deep text-white text-sm font-semibold hover:bg-deep-dark transition-colors cursor-pointer border-none"
        >
          + Join New
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">
          <AlertCircle size={16} className="shrink-0" />
          {error}
        </div>
      )}

      {classrooms.length === 0 ? (
        <div className="text-center py-20">
          <BookOpen size={48} className="mx-auto mb-4 text-gray-300 dark:text-gray-600" />
          <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-2">No classes yet</h3>
          <p className="text-sm text-gray-400 dark:text-gray-500 mb-6">
            Join a class using the code shared by your teacher.
          </p>
          <button
            onClick={() => navigate('/join-class')}
            className="px-5 py-2.5 rounded-xl bg-deep text-white text-sm font-semibold hover:bg-deep-dark transition-colors cursor-pointer border-none"
          >
            Join a Class
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {classrooms.map((cls) => (
            <div
              key={cls._id}
              onClick={() => navigate(`/classroom/${cls._id}`)}
              className="group bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 hover:shadow-lg hover:border-teal-300 dark:hover:border-teal-600 transition-all cursor-pointer"
            >
              {/* Color bar */}
              <div className="h-2 w-12 bg-gradient-to-r from-teal-400 to-teal-600 rounded-full mb-4" />

              <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1 group-hover:text-deep dark:group-hover:text-teal-400 transition-colors">
                {cls.name}
              </h3>

              {cls.courseId && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-3">
                  {cls.courseId.code || cls.courseId.name}
                </p>
              )}

              {cls.description && (
                <p className="text-xs text-gray-400 dark:text-gray-500 line-clamp-2 mb-4">
                  {cls.description}
                </p>
              )}

              <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
                <div className="flex items-center gap-3">
                  {cls.academicTermId && (
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      {cls.academicTermId.name || `Sem ${cls.academicTermId.semester}`}
                    </span>
                  )}
                  {cls.section && (
                    <span>Sec {cls.section}</span>
                  )}
                </div>
                <ArrowRight size={16} className="text-gray-300 dark:text-gray-600 group-hover:text-teal-500 transition-colors" />
              </div>

              {cls.createdBy && (
                <p className="text-xs text-gray-400 dark:text-gray-500 mt-3 pt-3 border-t border-gray-100 dark:border-slate-700">
                  {cls.createdBy.firstName} {cls.createdBy.lastName}
                </p>
              )}

              {cls.memberRole && (
                <span className={`inline-block mt-2 px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide ${
                  cls.memberRole === 'teacher'
                    ? 'bg-teal-100 text-teal-700 dark:bg-teal-500/10 dark:text-teal-400'
                    : 'bg-blue-100 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                }`}>
                  {cls.memberRole}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default JoinedClasses;
