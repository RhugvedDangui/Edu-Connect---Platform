import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { subjectAPI } from '../services/api';
import { BookOpen, Clock, AlertCircle } from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const firstName = user?.firstName || 'Student';
  const role = user?.role || 'student';

  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSubjects();
  }, []);

  const fetchSubjects = async () => {
    try {
      setLoading(true);
      setError('');
      if (role === 'teacher') {
         // Teachers might not have a "my subjects" endpoint directly here, but let's stick to the enrollments if they also enroll, otherwise we will show a placeholder or let them view classrooms. 
         // Assuming students are the main focus of this request based on "joined"
         setLoading(false);
      } else {
        const res = await subjectAPI.getMyEnrollments();
        if (res.success) {
          // Slice the top 4 active enrollments
          const active = res.data.filter(e => e.status === 'approved' || e.status === 'active');
          setSubjects(active.slice(0, 4));
        }
      }
    } catch {
      setError(`Failed to load your subjects`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto p-8 max-md:p-4">
      <div className="mb-8">
        <h1 className="text-3xl max-md:text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Welcome back, {firstName}!
        </h1>
        <p className="text-gray-500 dark:text-gray-400">
          Your learning dashboard. Here is a quick overview of your enrolled subjects.
        </p>
      </div>

      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100">
            Enrolled Subjects
          </h2>
          <button
            onClick={() => navigate('/joined-classes')}
            className="text-sm font-semibold text-teal-600 dark:text-teal-400 hover:text-teal-700 hover:underline cursor-pointer border-none bg-transparent"
          >
            View All
          </button>
        </div>

        {role === 'teacher' ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
            <BookOpen size={40} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
            <h3 className="text-base font-medium text-gray-500 dark:text-gray-400 mb-1">Teacher Dashboard</h3>
            <p className="text-sm text-gray-400">Head over to My Classrooms to manage your subjects.</p>
            <button
              onClick={() => navigate('/my-classrooms')}
              className="mt-4 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition"
            >
              Go to My Classrooms
            </button>
          </div>
        ) : loading ? (
          <div className="flex justify-center py-10">
            <div className="w-8 h-8 border-4 border-gray-200 dark:border-slate-700 border-t-teal-500 rounded-full animate-spin" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium mb-4 bg-red-50 text-red-600 border border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20">
            <AlertCircle size={16} className="shrink-0" />
            {error}
          </div>
        ) : subjects.length === 0 ? (
          <div className="text-center py-12 bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl">
            <BookOpen size={40} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
            <h3 className="text-base font-medium text-gray-500 dark:text-gray-400 mb-1">No subjects found</h3>
            <p className="text-sm text-gray-400">Join a class/subject to get started.</p>
            <button
              onClick={() => navigate('/join-class')}
              className="mt-4 px-4 py-2 rounded-lg bg-teal-600 text-white text-sm font-medium hover:bg-teal-700 transition"
            >
              Join a Subject
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {subjects.map((en) => {
              const subj = en.subjectId;
              if (!subj) return null;
              return (
                <div
                  key={subj._id}
                  onClick={() => navigate(`/subject/${subj._id}`)}
                  className="group bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl p-5 hover:shadow-lg hover:border-teal-300 dark:hover:border-teal-600 transition-all cursor-pointer flex flex-col h-full"
                >
                  <div className="h-2 w-12 bg-gradient-to-r from-teal-400 to-teal-600 rounded-full mb-4" />
                  
                  <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100 mb-1 group-hover:text-deep dark:group-hover:text-teal-400 transition-colors">
                    {subj.name}
                  </h3>
                  
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-3 line-clamp-1">
                    {subj.code} {subj.credits ? `• ${subj.credits} Credits` : ''}
                  </p>
                  
                  {subj.classroomId && (
                    <div className="mt-auto pt-4 flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
                      <div className="flex items-center gap-1">
                        <Clock size={13} />
                        {subj.classroomId.name} {subj.classroomId.year ? `(Year ${subj.classroomId.year})` : ''}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
