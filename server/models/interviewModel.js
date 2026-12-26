import mongoose from "mongoose";

const questionSchema = new mongoose.Schema({
  questionText: {
    type: String,
    required: true,
    trim: true,
  },
  questionType: {
    type: String,
    enum: ["Main", "Follow-up"],
    default: "Main",
  },
  answer: {
    type: String,
    default: null,
  },
  score: {
    type: Number,
    min: 0,
    max: 10,
    default: null,
  },
  feedback: {
    type: String,
    default: null,
  },
  sampleAnswer: {
    type: String,
    default: null,
  },
});

const reportSchema = new mongoose.Schema(
  {
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    weaknesses: {
      type: [String],
      default: [],
    },
    generatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const interviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    type: {
      type: String,
      required: true,
      enum: ["Technical", "HR"],
    },
    topic: {
      type: String,
      trim: true,
      required: function () {
        return this.type === "Technical";
      },
      default: null,
    },
    difficulty: {
      type: String,
      required: true,
      enum: ["Beginner", "Intermediate", "Advanced"],
    },
    questionCount: {
      type: Number,
      required: true,
      enum: [5, 10, 25],
    },
    status: {
      type: String,
      enum: ["In Progress", "Completed"],
      default: "In Progress",
      required: true,
    },
    endedEarly: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    questions: {
      type: [questionSchema],
      default: [],
    },
    report: {
      type: reportSchema,
      default: null,
    },
    // Used internally to avoid repeating previous interview questions
    previousQuestions: {
      type: [String],
      default: [],
      select: false,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

// Speed up retrieval of a user's recent interviews
interviewSchema.index({ userId: 1, createdAt: -1 });

const Interview = mongoose.model("Interview", interviewSchema);

export default Interview;
