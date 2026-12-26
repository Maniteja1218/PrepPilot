import express from "express";
import {
  createInterview,
  getInterviews,
  getInterviewById,
  submitAnswer,
  generateReport,
  deleteInterview,
  endInterview,
  getDashboard,
} from "../controllers/interviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { aiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(protect);

// Keep static routes before dynamic ID routes
router.get("/dashboard", getDashboard);

router.get("/", getInterviews);
router.post("/", aiLimiter, createInterview);

router.get("/:id", getInterviewById);
router.post("/:id/answer", aiLimiter, submitAnswer);
router.post("/:id/end", endInterview);
router.post("/:id/report", aiLimiter, generateReport);
router.delete("/:id", deleteInterview);

export default router;
