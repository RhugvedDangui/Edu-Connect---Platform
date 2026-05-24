import Quiz from '../models/Quiz.js';
import QuizQuestion from '../models/QuizQuestion.js';
import QuizAttempt from '../models/QuizAttempt.js';

// @desc    Create quiz
export const createQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.create({ ...req.body, createdBy: req.user.id });
    res.status(201).json({ success: true, data: quiz });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating quiz', error: error.message });
  }
};

// @desc    Get quizzes for a subject
export const getQuizzesBySubject = async (req, res) => {
  try {
    const quizzes = await Quiz.find({ subjectId: req.params.subjectId })
      .populate('createdBy', 'firstName lastName')
      .sort({ createdAt: -1 });

    // If student, include their attempt info
    if (req.user.role === 'student') {
      const enriched = await Promise.all(
        quizzes.map(async (q) => {
          const attempts = await QuizAttempt.find({
            quizId: q._id,
            studentId: req.user.id,
          }).sort({ attemptNumber: -1 });
          return { ...q.toObject(), myAttempts: attempts };
        })
      );
      return res.status(200).json({ success: true, data: enriched });
    }

    res.status(200).json({ success: true, data: quizzes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching quizzes' });
  }
};

// @desc    Get quiz with questions (teacher sees answers, student doesn't)
export const getQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id)
      .populate('createdBy', 'firstName lastName');
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    let questions = await QuizQuestion.find({ quizId: quiz._id }).sort({ order: 1 });

    // Hide correct answers for students during active quiz
    if (req.user.role === 'student') {
      questions = questions.map((q) => {
        const obj = q.toObject();
        delete obj.correctAnswer;
        delete obj.explanation;
        return obj;
      });
    }

    res.status(200).json({ success: true, data: { ...quiz.toObject(), questions } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching quiz' });
  }
};

// @desc    Add questions to quiz
export const addQuestions = async (req, res) => {
  try {
    const { questions } = req.body; // array of question objects
    const questionsWithQuizId = questions.map((q, i) => ({
      ...q,
      quizId: req.params.id,
      order: q.order || i + 1,
    }));
    const created = await QuizQuestion.insertMany(questionsWithQuizId);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error adding questions', error: error.message });
  }
};

// @desc    Update quiz
export const updateQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndUpdate(
      { _id: req.params.id, createdBy: req.user.id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
    res.status(200).json({ success: true, data: quiz });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating quiz' });
  }
};

// @desc    Delete quiz
export const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, createdBy: req.user.id });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
    await QuizQuestion.deleteMany({ quizId: quiz._id });
    await QuizAttempt.deleteMany({ quizId: quiz._id });
    res.status(200).json({ success: true, message: 'Quiz deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting quiz' });
  }
};

// @desc    Submit quiz attempt (student)
export const submitAttempt = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    // Check max attempts
    const existingAttempts = await QuizAttempt.countDocuments({
      quizId: quiz._id,
      studentId: req.user.id,
    });
    if (quiz.maxAttempts && existingAttempts >= quiz.maxAttempts) {
      return res.status(400).json({ success: false, message: 'Maximum attempts reached' });
    }

    // Grade the attempt
    const questions = await QuizQuestion.find({ quizId: quiz._id });
    const { answers, startedAt } = req.body;
    let score = 0;

    const gradedAnswers = answers.map((a) => {
      const question = questions.find((q) => q._id.toString() === a.questionId);
      if (!question) return { ...a, isCorrect: false, marks: 0 };

      let isCorrect = false;
      if (question.type === 'mcq' || question.type === 'true_false') {
        isCorrect = String(a.answer) === String(question.correctAnswer);
      } else {
        isCorrect = String(a.answer).toLowerCase().trim() === String(question.correctAnswer).toLowerCase().trim();
      }

      const marks = isCorrect ? question.marks : 0;
      score += marks;
      return { ...a, isCorrect, marks };
    });

    const percentage = quiz.totalMarks > 0 ? (score / quiz.totalMarks) * 100 : 0;
    const isPassed = quiz.passingScore ? percentage >= quiz.passingScore : true;

    const attempt = await QuizAttempt.create({
      quizId: quiz._id,
      studentId: req.user.id,
      answers: gradedAnswers,
      score,
      percentage,
      isPassed,
      startedAt: startedAt || new Date(),
      completedAt: new Date(),
      timeTaken: startedAt ? Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000) : 0,
      attemptNumber: existingAttempts + 1,
    });

    res.status(201).json({ success: true, data: attempt });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: 'Duplicate attempt' });
    }
    res.status(500).json({ success: false, message: 'Error submitting attempt', error: error.message });
  }
};

// @desc    Get quiz results (teacher gets all, student gets their own)
export const getQuizResults = async (req, res) => {
  try {
    const filter = { quizId: req.params.id };
    if (req.user.role === 'student') {
      filter.studentId = req.user.id;
    }

    const attempts = await QuizAttempt.find(filter)
      .populate('studentId', 'firstName lastName email rollNumber')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: attempts });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching results' });
  }
};
