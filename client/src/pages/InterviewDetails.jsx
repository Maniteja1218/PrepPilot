import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import {
  ArrowLeft,
  ChevronDown,
  Target,
  Lightbulb,
  MessageSquareText,
} from "lucide-react";

import {
  getInterviewById,
  getInterviewReport,
} from "../services/interviewService.js";

import "../styles/InterviewDetails.css";

function InterviewDetails({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [report, setReport] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDetails() {
      try {
        setLoading(true);
        setError("");
        setReport(null);
        setReportError("");
        setReportLoading(false);

        const data = await getInterviewById(id, token, controller.signal);

        if (controller.signal.aborted) return;

        const interviewData = data.interview;

        if (interviewData.status !== "Completed") {
          setError("This interview is still in progress.");
          return;
        }

        setInterview(interviewData);

        const hasAnswers = interviewData.questions.some((question) =>
          question.answer?.trim(),
        );

        if (!hasAnswers) return;

        // Reuse the saved report to avoid unnecessary Gemini requests
        if (interviewData.report) {
          setReport(interviewData.report);
          return;
        }

        // Allow question review while the report is being generated
        setReportLoading(true);
        setLoading(false);

        try {
          const reportData = await getInterviewReport(
            id,
            token,
            controller.signal,
          );

          if (!controller.signal.aborted) {
            setReport(reportData.report);
          }
        } catch (err) {
          if (err.name !== "AbortError") {
            setReportError(err.message);
          }
        } finally {
          if (!controller.signal.aborted) {
            setReportLoading(false);
          }
        }
      } catch (err) {
        if (err.name !== "AbortError") {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchDetails();

    return () => controller.abort();
  }, [id, token]);

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading interview details...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>

        <button onClick={() => navigate("/past-interviews")}>
          Back to Past Interviews
        </button>
      </div>
    );
  }

  const answeredQuestions = interview.questions.filter((question) =>
    question.answer?.trim(),
  );

  const improvementList = report?.weaknesses ?? [];

  return (
    <main className="details-container">
      <button
        className="details-back-btn"
        onClick={() => navigate("/past-interviews")}
      >
        <ArrowLeft size={18} />
        Back to Past Interviews
      </button>

      <div className="details-header">
        <h1>
          {interview.type === "Technical"
            ? `${interview.topic} Interview`
            : "HR Interview"}
        </h1>

        <p>
          {interview.type} • {interview.difficulty} • {answeredQuestions.length}{" "}
          of {interview.questionCount} Questions Answered
        </p>
      </div>

      {/* Interview report */}
      <section className="report-card">
        <h2>Interview Report</h2>

        {answeredQuestions.length === 0 ? (
          <p className="report-message">
            No report is available because no questions were answered.
          </p>
        ) : reportLoading ? (
          <div className="report-loading">
            <div className="spinner"></div>
            <p>Preparing your interview report...</p>
          </div>
        ) : reportError ? (
          <div className="report-error">
            <p>{reportError}</p>

            <button onClick={() => window.location.reload()}>Try Again</button>
          </div>
        ) : (
          <div className="report-content">
            <div className="report-score">
              <Target size={30} />
              <h3>Overall Score</h3>

              <strong>
                {report?.overallScore != null ? `${report.overallScore}%` : "—"}
              </strong>
            </div>

            <div className="report-improvements">
              <div className="improvement-heading">
                <Lightbulb size={21} />
                <h3>Areas for Improvement</h3>
              </div>

              {improvementList.length > 0 ? (
                <ul>
                  {improvementList.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p>No improvement suggestions available.</p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Question-wise review */}
      <section className="review-section">
        <h2>Question-wise Review</h2>

        {answeredQuestions.length === 0 ? (
          <p className="report-message">No submitted answers to review.</p>
        ) : (
          <div className="review-list">
            {answeredQuestions.map((question, index) => (
              <details className="review-card" key={question._id}>
                <summary className="review-summary">
                  <div className="review-number">{index + 1}</div>

                  <h3>{question.questionText}</h3>

                  <span className="review-score">
                    Score:{" "}
                    {question.score != null ? `${question.score}/10` : "—"}
                  </span>

                  <ChevronDown size={20} className="review-chevron" />
                </summary>

                <div className="review-content">
                  <div className="review-answer">
                    <h4>Your Answer</h4>
                    <p>{question.answer}</p>
                  </div>

                  <div className="review-feedback">
                    <div className="review-feedback-title">
                      <MessageSquareText size={18} />
                      <h4>AI Feedback</h4>
                    </div>

                    <p>{question.feedback ?? "Feedback unavailable."}</p>
                  </div>

                  <div className="review-sample">
                    <h4>Sample Answer</h4>
                    <p>
                      {question.sampleAnswer ?? "Sample answer unavailable."}
                    </p>
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default InterviewDetails;
