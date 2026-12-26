import mongoose from "mongoose";
import Interview from "../models/interviewModel.js";
import {
  generateQuestion,
  evaluateAnswer,
  generatePerformanceReport,
} from "../services/geminiService.js";

// Retrieve up to 50 unique questions from the last 10 matching interviews
const getPreviousQuestions = async (userId, type, topic) => {
  const filter = { userId, type };

  if (type === "Technical") {
    filter.topic = topic.trim();
  }

  const previousInterviews = await Interview.find(filter)
    .collation({ locale: "en", strength: 2 })
    .sort({ createdAt: -1 })
    .limit(10)
    .select("questions.questionText")
    .lean();

  const previousQuestions = previousInterviews.flatMap((interview) =>
    (interview.questions ?? []).map((question) => question.questionText),
  );

  return [...new Set(previousQuestions.filter(Boolean))].slice(0, 50);
};

export const createInterview = async (req, res) => {
  try {
    const { type, topic, difficulty, questionCount } = req.body ?? {};

    if (!["Technical", "HR"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview type",
      });
    }

    if (
      type === "Technical" &&
      (typeof topic !== "string" || !topic.trim() || topic.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Technical topic must contain 1 to 100 characters",
      });
    }

    if (!["Beginner", "Intermediate", "Advanced"].includes(difficulty)) {
      return res.status(400).json({
        success: false,
        message: "Invalid difficulty level",
      });
    }

    if (![5, 10, 25].includes(questionCount)) {
      return res.status(400).json({
        success: false,
        message: "Question count must be 5, 10 or 25",
      });
    }

    const interviewTopic = type === "Technical" ? topic.trim() : null;

    const previousQuestions = await getPreviousQuestions(
      req.user._id,
      type,
      interviewTopic,
    );

    let firstQuestion;

    try {
      firstQuestion = await generateQuestion(
        type,
        interviewTopic,
        difficulty,
        previousQuestions,
      );
    } catch (error) {
      console.error("Question generation failed:", error.name, error.status);

      return res.status(502).json({
        success: false,
        message: "Unable to generate interview question. Please try again.",
      });
    }

    const interview = await Interview.create({
      userId: req.user._id,
      type,
      topic: interviewTopic,
      difficulty,
      questionCount,
      previousQuestions,
      questions: [
        {
          questionText: firstQuestion,
          questionType: "Main",
        },
      ],
    });

    // Previous questions are only needed internally for question generation
    const interviewData = interview.toObject();
    delete interviewData.previousQuestions;

    res.status(201).json({
      success: true,
      message: "Interview started successfully",
      interview: interviewData,
    });
  } catch (error) {
    console.error("Interview creation error:", error.name);

    if (error.name === "ValidationError") {
      return res.status(400).json({
        success: false,
        message: "Invalid interview data",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to create interview",
    });
  }
};

export const getInterviews = async (req, res) => {
  try {
    const { status } = req.query;
    const filter = { userId: req.user._id };

    if (status === "completed") {
      filter.status = "Completed";
    } else if (status === "incomplete") {
      filter.status = "In Progress";
    } else if (status !== undefined) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview status",
      });
    }

    const interviews = await Interview.find(filter)
      .select(
        "type topic difficulty questionCount " +
          "status endedEarly createdAt updatedAt " +
          "completedAt questions.answer questions.score",
      )
      .sort({ updatedAt: -1, _id: -1 })
      .lean();

    const formattedInterviews = interviews.map((interview) => {
      const answeredQuestions = interview.questions.filter(
        (question) => question.answer != null,
      );

      const answeredCount = answeredQuestions.length;
      let overallScore = null;

      // Calculate scores using only attempted questions
      if (
        interview.status === "Completed" &&
        answeredCount > 0 &&
        answeredQuestions.every(
          (question) =>
            Number.isFinite(question.score) &&
            question.score >= 0 &&
            question.score <= 10,
        )
      ) {
        const totalScore = answeredQuestions.reduce(
          (sum, question) => sum + question.score,
          0,
        );

        overallScore = Math.round((totalScore / (answeredCount * 10)) * 100);
      }

      return {
        _id: interview._id,
        type: interview.type,
        topic: interview.topic,
        difficulty: interview.difficulty,
        questionCount: interview.questionCount,
        answeredCount,
        status: interview.status,
        endedEarly: interview.endedEarly ?? false,
        overallScore,
        createdAt: interview.createdAt,
        updatedAt: interview.updatedAt,
        completedAt: interview.completedAt ?? null,
      };
    });

    return res.status(200).json({
      success: true,
      message: "Interviews fetched successfully",
      count: formattedInterviews.length,
      interviews: formattedInterviews,
    });
  } catch (error) {
    console.error("Error fetching interviews:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch interviews",
    });
  }
};

export const getInterviewById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID",
      });
    }

    const interview = await Interview.findOne({
      _id: id,
      userId: req.user._id,
    }).select("-previousQuestions");

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    const answeredQuestions = interview.questions.filter(
      (question) => question.answer != null,
    ).length;

    const totalQuestions = interview.questionCount;
    const remainingQuestions = Math.max(totalQuestions - answeredQuestions, 0);
    const lastQuestion = interview.questions.at(-1);

    // An active interview resumes from its last unanswered question
    const canResume =
      interview.status === "In Progress" &&
      remainingQuestions > 0 &&
      Boolean(lastQuestion) &&
      lastQuestion.answer == null;

    const currentQuestionNumber = canResume ? answeredQuestions + 1 : null;

    const currentQuestion = canResume
      ? {
          _id: lastQuestion._id,
          questionText: lastQuestion.questionText,
          questionType: lastQuestion.questionType,
        }
      : null;

    return res.status(200).json({
      success: true,
      message: "Interview fetched successfully",
      progress: {
        answeredQuestions,
        totalQuestions,
        remainingQuestions,
        currentQuestionNumber,
        canResume,
      },
      currentQuestion,
      interview,
    });
  } catch (error) {
    console.error("Error fetching interview:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch interview",
    });
  }
};

export const deleteInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID",
      });
    }

    const interview = await Interview.findOneAndDelete({
      _id: id,
      userId: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Interview deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting interview:", error.name);

    res.status(500).json({
      success: false,
      message: "Failed to delete interview",
    });
  }
};

export const submitAnswer = async (req, res) => {
  try {
    const { id } = req.params;
    const { answer, questionId } = req.body ?? {};

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID",
      });
    }

    if (!mongoose.isObjectIdOrHexString(questionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID",
      });
    }

    if (
      typeof answer !== "string" ||
      !answer.trim() ||
      answer.trim().length > 5000
    ) {
      return res.status(400).json({
        success: false,
        message: "Answer must contain 1 to 5000 characters",
      });
    }

    const interview = await Interview.findOne({
      _id: id,
      userId: req.user._id,
    }).select("+previousQuestions");

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    if (interview.status === "Completed") {
      return res.status(409).json({
        success: false,
        message: "Interview already completed",
      });
    }

    const currentQuestion = interview.questions.at(-1);

    if (!currentQuestion) {
      return res.status(409).json({
        success: false,
        message: "No active question found",
      });
    }

    // Reject outdated or duplicate answer submissions
    if (currentQuestion._id.toString() !== questionId) {
      return res.status(409).json({
        success: false,
        message: "This is not the current question",
      });
    }

    if (currentQuestion.answer !== null) {
      return res.status(409).json({
        success: false,
        message: "Question already answered",
      });
    }

    const answeredCount = interview.questions.filter(
      (q) => q.answer !== null,
    ).length;

    const isLastQuestion = answeredCount + 1 >= interview.questionCount;

    let evaluation;

    try {
      evaluation = await evaluateAnswer(
        interview,
        answer.trim(),
        isLastQuestion,
      );
    } catch (error) {
      console.error("Evaluation failed:", error.name, error.status);

      return res.status(502).json({
        success: false,
        message: "Unable to evaluate answer. Please try again.",
      });
    }

    currentQuestion.answer = answer.trim();
    currentQuestion.score = evaluation.score;
    currentQuestion.feedback = evaluation.feedback;
    currentQuestion.sampleAnswer = evaluation.sampleAnswer;

    if (isLastQuestion) {
      interview.status = "Completed";
      interview.endedEarly = false;
      interview.completedAt = new Date();
    } else {
      interview.questions.push({
        questionText: evaluation.nextQuestion.trim(),
        questionType: evaluation.nextQuestionType,
      });
    }

    await interview.save();

    res.status(200).json({
      success: true,
      message: isLastQuestion
        ? "Interview completed successfully"
        : "Answer evaluated successfully",
      evaluation: {
        score: currentQuestion.score,
        feedback: currentQuestion.feedback,
        sampleAnswer: currentQuestion.sampleAnswer,
      },
      nextQuestion: isLastQuestion ? null : interview.questions.at(-1),
      answeredCount: answeredCount + 1,
      totalQuestions: interview.questionCount,
      status: interview.status,
    });
  } catch (error) {
    // Handle concurrent submissions using Mongoose optimistic concurrency
    if (error.name === "VersionError") {
      return res.status(409).json({
        success: false,
        message: "Interview already updated. Refresh and try again.",
      });
    }

    console.error("Answer submission error:", error.name);

    res.status(500).json({
      success: false,
      message: "Failed to submit answer",
    });
  }
};

export const generateReport = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID",
      });
    }

    const interview = await Interview.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    if (interview.status !== "Completed") {
      return res.status(400).json({
        success: false,
        message: "Complete or end the interview before generating a report",
      });
    }

    // Reuse saved reports to avoid repeated Gemini requests
    if (interview.report) {
      return res.status(200).json({
        success: true,
        message: "Performance report fetched successfully",
        report: interview.report,
      });
    }

    const answeredQuestions = interview.questions.filter(
      (question) => question.answer != null,
    );

    if (answeredQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No answered questions available for evaluation",
      });
    }

    const hasInvalidScore = answeredQuestions.some(
      (question) =>
        !Number.isFinite(question.score) ||
        question.score < 0 ||
        question.score > 10,
    );

    if (hasInvalidScore) {
      return res.status(409).json({
        success: false,
        message: "Some answers have not been evaluated correctly",
      });
    }

    if (
      answeredQuestions.length > interview.questionCount ||
      (!interview.endedEarly &&
        answeredQuestions.length !== interview.questionCount)
    ) {
      return res.status(409).json({
        success: false,
        message: "Interview completion data is inconsistent",
      });
    }

    const totalScore = answeredQuestions.reduce(
      (sum, question) => sum + question.score,
      0,
    );

    const overallScore = Math.round(
      (totalScore / (answeredQuestions.length * 10)) * 100,
    );

    const performanceReport = await generatePerformanceReport(interview);

    interview.report = {
      overallScore,
      weaknesses: performanceReport.weaknesses,
      generatedAt: new Date(),
    };

    // Preserve the interview's last activity time for dashboard ordering
    await interview.save({ timestamps: false });

    return res.status(201).json({
      success: true,
      message: "Performance report generated successfully",
      report: interview.report,
    });
  } catch (error) {
    if (error.name === "VersionError") {
      return res.status(409).json({
        success: false,
        message: "Interview was updated. Please try again.",
      });
    }

    console.error("Error generating report:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to generate performance report",
    });
  }
};

export const endInterview = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isObjectIdOrHexString(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid interview ID",
      });
    }

    const interview = await Interview.findOne({
      _id: id,
      userId: req.user._id,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    if (interview.status !== "In Progress") {
      return res.status(400).json({
        success: false,
        message: "Interview is already completed",
      });
    }

    const answeredQuestions = interview.questions.filter(
      (question) => question.answer != null,
    );

    if (answeredQuestions.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Answer at least one question before ending the interview",
      });
    }

    // Discard the pending question when an interview ends early
    interview.questions = answeredQuestions;
    interview.status = "Completed";
    interview.endedEarly = answeredQuestions.length < interview.questionCount;
    interview.completedAt = new Date();

    await interview.save();

    return res.status(200).json({
      success: true,
      message: "Interview ended successfully",
      interview: {
        _id: interview._id,
        type: interview.type,
        topic: interview.topic,
        difficulty: interview.difficulty,
        totalQuestions: interview.questionCount,
        answeredQuestions: answeredQuestions.length,
        unattemptedQuestions:
          interview.questionCount - answeredQuestions.length,
        status: interview.status,
        endedEarly: interview.endedEarly,
        completedAt: interview.completedAt,
      },
    });
  } catch (error) {
    if (error.name === "VersionError") {
      return res.status(409).json({
        success: false,
        message: "Interview was updated. Please refresh and try again.",
      });
    }

    console.error("Error ending interview:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to end interview",
    });
  }
};

export const getDashboard = async (req, res) => {
  try {
    const userId = req.user._id;

    // Run independent database queries in parallel
    const [completedInterviews, incompleteInterviews, recentInterviews] =
      await Promise.all([
        Interview.countDocuments({
          userId,
          status: "Completed",
        }),
        Interview.countDocuments({
          userId,
          status: "In Progress",
        }),
        Interview.find({ userId })
          .select(
            "type topic difficulty questionCount status endedEarly updatedAt",
          )
          .sort({ updatedAt: -1, _id: -1 })
          .limit(3)
          .lean(),
      ]);

    const totalInterviews = completedInterviews + incompleteInterviews;

    return res.status(200).json({
      success: true,
      message: "Dashboard fetched successfully",
      stats: {
        totalInterviews,
        completedInterviews,
        incompleteInterviews,
      },
      recentInterviews,
    });
  } catch (error) {
    console.error("Error fetching dashboard:", error.name);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch dashboard",
    });
  }
};
