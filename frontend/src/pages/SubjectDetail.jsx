import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { subjectAPI, lectureAPI } from '../services/api';
import {
  ArrowLeft, Search, Play, Clock, Calendar, ChevronRight, BookOpen,
  Video, Loader2,
} from 'lucide-react';

const fmtDate = (d) =>
  new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

const fmtTime = (d) =>
  new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

const SubjectDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [subject, setSubject] = useState(null);
  const [lectures, setLectures] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [subRes, lecRes] = await Promise.all([
        subjectAPI.get(id),
        lectureAPI.getBySubject(id),
      ]);
      if (subRes.success) setSubject(subRes.data);
      if (lecRes.success) setLectures(lecRes.data);
    } catch (err) {
      console.error('Failed to load subject detail:', err);
    }
  }, [id]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      await loadData();
      setLoading(false);
    };
    load();
  }, [loadData]);

  const filtered = lectures.filter((l) =>
    l.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-gray-400">
        <Loader2 size={32} className="animate-spin mb-3" />
        <p className="text-sm">Loading subject...</p>
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-gray-400">
        <BookOpen size={48} className="mb-3 text-gray-300 dark:text-gray-600" />
        <p className="text-sm font-medium">Subject not found</p>
        <button onClick={() => navigate(-1)} className="mt-4 text-teal-500 text-sm hover:underline cursor-pointer bg-transparent border-none">
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-8 max-md:p-4">
      {/* Header */}
      <div className="mb-6">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors mb-4 cursor-pointer bg-transparent border-none"
        >
          <ArrowLeft size={18} /> Back
        </button>

        <div className="flex items-start gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-400 to-indigo-600 text-white flex items-center justify-center font-bold text-lg shrink-0">
            {subject.code?.slice(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-1">{subject.name}</h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              {subject.code} · {subject.credits} credits · Semester {subject.semester}
            </p>
            {subject.description && (
              <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">{subject.description}</p>
            )}
          </div>
        </div>
      </div>

      {/* Stats + Search */}
      <div className="flex max-md:flex-col items-center gap-4 mb-6">
        <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
          <Video size={16} className="text-teal-500" />
          <span className="font-medium">{lectures.length}</span> lecture{lectures.length !== 1 ? 's' : ''}
        </div>
        <div className="flex-1 max-md:w-full">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lectures..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl text-sm bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-teal-500/30 focus:border-teal-500 outline-none transition-all"
            />
          </div>
        </div>
      </div>

      {/* Lectures list */}
      {filtered.length === 0 ? (
        <div className="text-center py-20">
          <Video size={48} className="mx-auto mb-3 text-gray-300 dark:text-gray-600" />
          <h3 className="text-lg font-medium text-gray-500 dark:text-gray-400 mb-1">
            {search ? 'No matching lectures' : 'No lectures yet'}
          </h3>
          <p className="text-sm text-gray-400 dark:text-gray-500">
            {search ? 'Try a different search term.' : 'Lectures will appear here once uploaded.'}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((lec) => (
              <div
                key={lec._id}
                onClick={() => navigate(`/lecture/${lec._id}`)}
                className="group bg-white dark:bg-slate-800 border border-gray-200 dark:border-slate-700 rounded-2xl overflow-hidden hover:shadow-md hover:border-teal-300 dark:hover:border-teal-600 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-4 p-4">
                  {/* Lecture number badge */}
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-teal-400 to-teal-600 text-white flex items-center justify-center font-bold text-base shrink-0">
                    {lec.lectureNumber}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors">
                      {lec.title}
                    </h4>
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 dark:text-gray-500">
                      <span className="flex items-center gap-1">
                        <Calendar size={12} /> {fmtDate(lec.createdAt)}
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {fmtTime(lec.createdAt)}
                      </span>
                      {lec.duration > 0 && (
                        <span className="flex items-center gap-1">
                          <Play size={12} /> {Math.round(lec.duration / 60)} min
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Arrow */}
                  <ChevronRight size={18} className="text-gray-300 dark:text-gray-600 group-hover:text-teal-500 transition-colors shrink-0" />
                </div>
              </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default SubjectDetail;
