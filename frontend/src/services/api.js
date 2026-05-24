import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Add token to requests if it exists
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
    return config;
  },
  (error) => Promise.reject(error)
);

// Handle 401 responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  signup: async (userData) => {
    const response = await api.post('/auth/signup', userData);
    if (response.data.success && response.data.data.token) {
      localStorage.setItem('token', response.data.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.data));
    }
    return response.data;
  },

  login: async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    if (response.data.success && response.data.data.token) {
      localStorage.setItem('token', response.data.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.data));
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.put('/auth/profile', data);
    return response.data;
  },

  changePassword: async (data) => {
    const response = await api.put('/auth/password', data);
    return response.data;
  },

  getCurrentUser: () => {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  isAuthenticated: () => !!localStorage.getItem('token'),
};

// Lecture API
export const lectureAPI = {
  upload: async (formData, onProgress) => {
    const response = await api.post('/lectures/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent) => {
        if (onProgress) {
          const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percent);
        }
      },
      timeout: 0,
    });
    return response.data;
  },
  process: async (lectureId) => (await api.post(`/lectures/${lectureId}/process`)).data,
  getStatus: async (lectureId) => (await api.get(`/lectures/${lectureId}/status`)).data,
  getAll: async () => (await api.get('/lectures')).data,
  getNotes: async (lectureId) => (await api.get(`/lectures/${lectureId}/notes`)).data,
  getTranscript: async (lectureId) => (await api.get(`/lectures/${lectureId}/transcript`)).data,
  getTopics: async (lectureId) => (await api.get(`/lectures/${lectureId}/topics`)).data,
  getTranslation: async (lectureId, language) => (await api.get(`/lectures/${lectureId}/translations/${language}`)).data,
  getData: async (lectureId, filename) => (await api.get(`/lectures/${lectureId}/data/${filename}`)).data,
  chat: async (lectureId, question, mode = null, history = []) =>
    (await api.post(`/lectures/${lectureId}/chat`, { question, mode, history })).data,
  delete: async (lectureId) => (await api.delete(`/lectures/${lectureId}`)).data,
  getBySubject: async (subjectId) => (await api.get(`/lectures/subject/${subjectId}`)).data,
};

// Classroom API
export const classroomAPI = {
  getMy: async () => (await api.get('/classrooms/my')).data,
  getAvailable: async () => (await api.get('/classrooms/available')).data,
  getPendingRequests: async () => (await api.get('/classrooms/pending-requests')).data,
  get: async (id) => (await api.get(`/classrooms/${id}`)).data,
  create: async (data) => (await api.post('/classrooms', data)).data,
  update: async (id, data) => (await api.put(`/classrooms/${id}`, data)).data,
  archive: async (id) => (await api.put(`/classrooms/${id}/archive`)).data,
  join: async (code, message = '') => (await api.post('/classrooms/join', { code, message })).data,
  leave: async (id) => (await api.delete(`/classrooms/${id}/leave`)).data,
  getMembers: async (id) => (await api.get(`/classrooms/${id}/members`)).data,
  updateMembership: async (membershipId, status) =>
    (await api.put(`/classrooms/membership/${membershipId}`, { status })).data,
};

// Subject API
export const subjectAPI = {
  getByClassroom: async (classroomId) => (await api.get(`/subjects/classroom/${classroomId}`)).data,
  get: async (id) => (await api.get(`/subjects/${id}`)).data,
  create: async (data) => (await api.post('/subjects', data)).data,
  update: async (id, data) => (await api.put(`/subjects/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/subjects/${id}`)).data,
  assignTeacher: async (id, data) => (await api.post(`/subjects/${id}/teachers`, data)).data,
  // Enrollment
  getAvailableForEnrollment: async () => (await api.get('/subjects/available-for-enrollment')).data,
  join: async (id, message = '') => (await api.post(`/subjects/${id}/join`, { message })).data,
  leave: async (id) => (await api.delete(`/subjects/${id}/leave`)).data,
  getEnrollments: async (id) => (await api.get(`/subjects/${id}/enrollments`)).data,
  getMyEnrollments: async () => (await api.get('/subjects/my-enrollments')).data,
  getPendingRequests: async () => (await api.get('/subjects/pending-requests')).data,
  updateEnrollment: async (enrollmentId, status) =>
    (await api.put(`/subjects/enrollment/${enrollmentId}`, { status })).data,
};

// Assignment API
export const assignmentAPI = {
  getBySubject: async (subjectId) => (await api.get(`/assignments/subject/${subjectId}`)).data,
  get: async (id) => (await api.get(`/assignments/${id}`)).data,
  create: async (data) => (await api.post('/assignments', data)).data,
  update: async (id, data) => (await api.put(`/assignments/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/assignments/${id}`)).data,
  submit: async (id, data) => (await api.post(`/assignments/${id}/submit`, data)).data,
  getSubmissions: async (id) => (await api.get(`/assignments/${id}/submissions`)).data,
  grade: async (submissionId, data) => (await api.put(`/assignments/submissions/${submissionId}/grade`, data)).data,
};

// Quiz API
export const quizAPI = {
  getBySubject: async (subjectId) => (await api.get(`/quizzes/subject/${subjectId}`)).data,
  get: async (id) => (await api.get(`/quizzes/${id}`)).data,
  create: async (data) => (await api.post('/quizzes', data)).data,
  update: async (id, data) => (await api.put(`/quizzes/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/quizzes/${id}`)).data,
  addQuestions: async (id, questions) => (await api.post(`/quizzes/${id}/questions`, { questions })).data,
  submitAttempt: async (id, data) => (await api.post(`/quizzes/${id}/attempt`, data)).data,
  getResults: async (id) => (await api.get(`/quizzes/${id}/results`)).data,
};

// Doubt API
export const doubtAPI = {
  getBySubject: async (subjectId, params = {}) =>
    (await api.get(`/doubts/subject/${subjectId}`, { params })).data,
  get: async (id) => (await api.get(`/doubts/${id}`)).data,
  create: async (data) => (await api.post('/doubts', data)).data,
  reply: async (id, data) => (await api.post(`/doubts/${id}/reply`, data)).data,
  vote: async (id, voteType) => (await api.post(`/doubts/${id}/vote`, { voteType })).data,
  resolve: async (id, acceptedReplyId) =>
    (await api.put(`/doubts/${id}/resolve`, { acceptedReplyId })).data,
};

// Announcement API
export const announcementAPI = {
  getByClassroom: async (classroomId) => (await api.get(`/announcements/classroom/${classroomId}`)).data,
  create: async (data) => (await api.post('/announcements', data)).data,
  update: async (id, data) => (await api.put(`/announcements/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/announcements/${id}`)).data,
};

// Notification API
export const notificationAPI = {
  getAll: async (params = {}) => (await api.get('/notifications', { params })).data,
  markAsRead: async (id) => (await api.put(`/notifications/${id}/read`)).data,
  markAllAsRead: async () => (await api.put('/notifications/read-all')).data,
  delete: async (id) => (await api.delete(`/notifications/${id}`)).data,
};

// Progress API
export const progressAPI = {
  getDashboard: async () => (await api.get('/progress/dashboard')).data,
  getBySubject: async (subjectId) => (await api.get(`/progress/${subjectId}`)).data,
  getLectures: async () => (await api.get('/progress/lectures')).data,
  updateLecture: async (lectureId, data) => (await api.put(`/progress/lectures/${lectureId}`, data)).data,
  getMastery: async () => (await api.get('/progress/mastery')).data,
  logActivity: async (data) => (await api.post('/progress/activity', data)).data,
};

// Department API
export const departmentAPI = {
  getAll: async () => (await api.get('/departments')).data,
  create: async (data) => (await api.post('/departments', data)).data,
  update: async (id, data) => (await api.put(`/departments/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/departments/${id}`)).data,
};

// Academic Term API
export const academicTermAPI = {
  getAll: async () => (await api.get('/academic-terms')).data,
  getCurrent: async () => (await api.get('/academic-terms/current')).data,
  create: async (data) => (await api.post('/academic-terms', data)).data,
  update: async (id, data) => (await api.put(`/academic-terms/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/academic-terms/${id}`)).data,
};

// Course API
export const courseAPI = {
  getAll: async (params = {}) => (await api.get('/courses', { params })).data,
  create: async (data) => (await api.post('/courses', data)).data,
  update: async (id, data) => (await api.put(`/courses/${id}`, data)).data,
  delete: async (id) => (await api.delete(`/courses/${id}`)).data,
};

// Role Request API
export const roleRequestAPI = {
  submit: async (data) => (await api.post('/role-requests', data)).data,
  getMy: async () => (await api.get('/role-requests/my')).data,
  getAll: async (params = {}) => (await api.get('/role-requests', { params })).data,
  review: async (id, data) => (await api.put(`/role-requests/${id}`, data)).data,
};

// Admin API
export const adminAPI = {
  getTeachers: async () => (await api.get('/auth/teachers')).data,
  createTeacher: async (data) => (await api.post('/auth/create-teacher', data)).data,
  removeTeacher: async (id) => (await api.delete(`/auth/remove-teacher/${id}`)).data,
  getSemesterOverview: async () => (await api.get('/auth/admin/semester-overview')).data,
};

// Sub-Admin API
export const subAdminAPI = {
  // Overview
  getDepartmentOverview: async () => (await api.get('/sub-admin/department-overview')).data,
  // Classrooms
  getClassrooms: async () => (await api.get('/sub-admin/classrooms')).data,
  getClassroomSubjects: async (classroomId) =>
    (await api.get(`/sub-admin/classroom/${classroomId}/subjects`)).data,
  getClassroomStudents: async (classroomId) =>
    (await api.get(`/sub-admin/classroom/${classroomId}/students`)).data,
  getArchivedSubjects: async (classroomId) =>
    (await api.get(`/sub-admin/classroom/${classroomId}/archived-subjects`)).data,
  // Subject management
  createSubject: async (data) => (await api.post('/sub-admin/subjects', data)).data,
  addOpenElective: async (data) => (await api.post('/sub-admin/subjects/open-elective', data)).data,
  updateSubject: async (id, data) => (await api.put(`/sub-admin/subjects/${id}`, data)).data,
  deleteSubject: async (id) => (await api.delete(`/sub-admin/subjects/${id}`)).data,
  // Teacher assignment
  assignTeacher: async (subjectId, data) =>
    (await api.post(`/sub-admin/subjects/${subjectId}/assign-teacher`, data)).data,
  removeTeacher: async (subjectId, teacherId) =>
    (await api.delete(`/sub-admin/subjects/${subjectId}/remove-teacher/${teacherId}`)).data,
  getTeachers: async () => (await api.get('/sub-admin/teachers')).data,
  // Student management
  createStudent: async (data) => (await api.post('/sub-admin/students', data)).data,
  demoteStudent: async (data) => (await api.put('/sub-admin/demote-student', data)).data,
  updateMembership: async (membershipId, status) =>
    (await api.put(`/sub-admin/membership/${membershipId}`, { status })).data,
  getPendingRequests: async () => (await api.get('/sub-admin/pending-requests')).data,
  // Class teacher
  setClassTeacher: async (classroomId, data) =>
    (await api.put(`/sub-admin/classroom/${classroomId}/class-teacher`, data)).data,
  // Semester progression
  progressSemester: async () => (await api.post('/sub-admin/progress-semester')).data,
  createYearOneClassroom: async (data) => (await api.post('/sub-admin/create-year-one', data)).data,
};

export default api;
