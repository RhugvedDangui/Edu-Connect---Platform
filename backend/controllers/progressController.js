import StudentProgress from '../models/StudentProgress.js';
import TopicMastery from '../models/TopicMastery.js';
import LectureProgress from '../models/LectureProgress.js';
import ActivityLog from '../models/ActivityLog.js';
import QuizAttempt from '../models/QuizAttempt.js';
import AssignmentSubmission from '../models/AssignmentSubmission.js';

// @desc    Get student progress for a subject
export const getProgress = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.user.id;
    const { subjectId } = req.params;

    let progress = await StudentProgress.findOne({ studentId, subjectId });

    if (!progress) {
      // Calculate on the fly
      const quizAttempts = await QuizAttempt.find({ studentId });
      const submissions = await AssignmentSubmission.find({ studentId });

      progress = {
        studentId,
        subjectId,
        quizAverage: 0,
        quizzesTaken: quizAttempts.length,
        assignmentAverage: 0,
        assignmentsSubmitted: submissions.length,
        totalTimeSpent: 0,
        overallScore: 0,
        strengths: [],
        weaknesses: [],
      };
    }

    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching progress' });
  }
};

// @desc    Get topic mastery for student
export const getTopicMastery = async (req, res) => {
  try {
    const studentId = req.params.studentId || req.user.id;
    const mastery = await TopicMastery.find({ studentId })
      .populate('topicId', 'title summary');

    res.status(200).json({ success: true, data: mastery });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching mastery' });
  }
};

// @desc    Update lecture progress (student watching lecture)
export const updateLectureProgress = async (req, res) => {
  try {
    const { lectureId } = req.params;
    const { watchedDuration, totalDuration, lastPosition, topicsViewed } = req.body;

    const percentWatched = totalDuration > 0 ? Math.round((watchedDuration / totalDuration) * 100) : 0;
    const isCompleted = percentWatched >= 90;

    const progress = await LectureProgress.findOneAndUpdate(
      { lectureId, studentId: req.user.id },
      {
        watchedDuration,
        totalDuration,
        percentWatched,
        lastPosition,
        isCompleted,
        topicsViewed: topicsViewed || [],
        completedAt: isCompleted ? new Date() : undefined,
      },
      { new: true, upsert: true }
    );

    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating progress', error: error.message });
  }
};

// @desc    Get lecture progress
export const getLectureProgress = async (req, res) => {
  try {
    const progress = await LectureProgress.find({ studentId: req.user.id })
      .populate('lectureId', 'title lectureNumber');

    res.status(200).json({ success: true, data: progress });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching lecture progress' });
  }
};

// @desc    Get dashboard analytics for student
export const getDashboardAnalytics = async (req, res) => {
  try {
    const studentId = req.user.id;

    // Get all progress records
    const progressRecords = await StudentProgress.find({ studentId })
      .populate('subjectId', 'name code');

    // Get recent activity
    const recentActivity = await ActivityLog.find({ userId: studentId })
      .sort({ createdAt: -1 })
      .limit(10);

    // Get lecture progress summary
    const lectureProgress = await LectureProgress.find({ studentId });
    const completedLectures = lectureProgress.filter((lp) => lp.isCompleted).length;
    const totalWatchTime = lectureProgress.reduce((sum, lp) => sum + (lp.watchedDuration || 0), 0);

    // Get quiz performance
    const quizAttempts = await QuizAttempt.find({ studentId })
      .sort({ createdAt: -1 })
      .limit(10);
    const avgQuizScore = quizAttempts.length > 0
      ? quizAttempts.reduce((sum, a) => sum + a.percentage, 0) / quizAttempts.length
      : 0;

    // Get assignment stats
    const submissions = await AssignmentSubmission.find({ studentId });
    const gradedSubmissions = submissions.filter((s) => s.status === 'graded');
    const avgAssignmentGrade = gradedSubmissions.length > 0
      ? gradedSubmissions.reduce((sum, s) => sum + (s.grade || 0), 0) / gradedSubmissions.length
      : 0;

    res.status(200).json({
      success: true,
      data: {
        subjectProgress: progressRecords,
        recentActivity,
        lectureStats: {
          completed: completedLectures,
          total: lectureProgress.length,
          totalWatchTimeMinutes: Math.round(totalWatchTime / 60),
        },
        quizStats: {
          attempted: quizAttempts.length,
          averageScore: Math.round(avgQuizScore * 100) / 100,
          recentAttempts: quizAttempts.slice(0, 5),
        },
        assignmentStats: {
          submitted: submissions.length,
          graded: gradedSubmissions.length,
          averageGrade: Math.round(avgAssignmentGrade * 100) / 100,
        },
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching analytics', error: error.message });
  }
};

// @desc    Log activity
export const logActivity = async (req, res) => {
  try {
    const log = await ActivityLog.create({ ...req.body, userId: req.user.id });
    res.status(201).json({ success: true, data: log });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error logging activity' });
  }
};
