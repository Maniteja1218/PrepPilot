import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { ArrowRight, LogOut, MessageSquareText } from "lucide-react";

import {
  getInterviewById,
  submitAnswer,
  endInterview,
} from "../services/interviewService.js";

import "../styles/Interview.css";

function Interview({ token }) {
  const { id } = useParams();
  const navigate = useNavigate();

  const [interview, setInterview] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [progress, setProgress] = useState(null);
  const [answer, setAnswer] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [nextQuestion, setNextQuestion] = useState(null);
  const [isCompleted, setIsCompleted] = useState(false);

  const [showEndModal, setShowEndModal] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const [endError, setEndError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInterview() {
      try {
        setLoading(true);
        setError("");
        setAnswer("");
        setEvaluation(null);
        setNextQuestion(null);
        setSubmitError("");
        setIsCompleted(false);
        setIsSubmitting(false);

        const data = await getInterviewById(id, token, controller.signal);

        setInterview(data.interview);
        setCurrentQuestion(data.currentQuestion);
        setProgress(data.progress);
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchInterview();

    return () => controller.abort();
  }, [id, token]);

  async function handleSubmitAnswer() {
    if (isSubmitting || evaluation) return;

    if (!answer.trim()) {
      setSubmitError("Please enter an answer.");
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError("");

      const data = await submitAnswer(
        id,
        answer.trim(),
        currentQuestion._id,
        token,
      );

      // Keep the current question visible while the user reviews feedback
      setEvaluation(data.evaluation);
      setNextQuestion(data.nextQuestion ?? null);

      setProgress((previous) => ({
        ...previous,
        answeredQuestions: data.answeredCount,
        totalQuestions: data.totalQuestions,
        remainingQuestions: data.totalQuestions - data.answeredCount,
      }));

      if (data.status === "Completed") {
        setIsCompleted(true);
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleNextQuestion() {
    if (!nextQuestion) return;

    setCurrentQuestion(nextQuestion);

    setProgress((previous) => ({
      ...previous,
      currentQuestionNumber: previous.answeredQuestions + 1,
    }));

    setAnswer("");
    setEvaluation(null);
    setNextQuestion(null);
    setSubmitError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleEndInterview() {
    if (isEnding || isSubmitting || isCompleted) return;

    try {
      setIsEnding(true);
      setEndError("");

      await endInterview(id, token);

      navigate("/past-interviews", { replace: true });
    } catch (err) {
      setEndError(err.message);
    } finally {
      setIsEnding(false);
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading interview...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button onClick={() => navigate("/")}>Back to Dashboard</button>
      </div>
    );
  }

  if (interview.status === "Completed") {
    return (
      <div className="dashboard-loading">
        <h2>Interview Completed</h2>
        <p>This interview has already ended.</p>

        <button
          className="new-interview-btn"
          onClick={() => navigate("/past-interviews")}
        >
          View Past Interviews
        </button>
      </div>
    );
  }

  if (!currentQuestion || !progress) {
    return (
      <div className="dashboard-error">
        <p>Unable to load the current question.</p>
        <button onClick={() => navigate("/")}>Back to Dashboard</button>
      </div>
    );
  }

  const progressPercentage =
    (progress.answeredQuestions / progress.totalQuestions) * 100;

  return (
    <main className="interview-container">
      <div className="interview-header">
        <div>
          <h1>
            {interview.type === "Technical"
              ? `${interview.topic} Interview`
              : "HR Interview"}
          </h1>

          <p>
            {interview.type} • {interview.difficulty}
          </p>
        </div>

        {!isCompleted && (
          <button
            type="button"
            className="end-interview-btn"
            onClick={() => {
              setEndError("");
              setShowEndModal(true);
            }}
            disabled={
              isSubmitting || isEnding || progress.answeredQuestions === 0
            }
            title={
              progress.answeredQuestions === 0
                ? "Answer at least one question before ending the interview."
                : "End Interview"
            }
          >
            <LogOut size={17} />
            End Interview
          </button>
        )}
      </div>

      <div className="interview-progress">
        <div className="progress-info">
          <span>
            Question {progress.currentQuestionNumber} of{" "}
            {progress.totalQuestions}
          </span>

          <span>{Math.round(progressPercentage)}% completed</span>
        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="Interview progress"
          aria-valuenow={Math.round(progressPercentage)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="progress-fill"
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
      </div>

      <section className="question-card">
        <div className="question-label">
          <MessageSquareText size={20} />

          <span>
            {currentQuestion.questionType === "Main"
              ? "Main Question"
              : "Follow-up Question"}
          </span>
        </div>

        <h2 className="question-text">{currentQuestion.questionText}</h2>
      </section>

      <section className="answer-section">
        <label htmlFor="answer">Your Answer</label>

        <textarea
          id="answer"
          placeholder="Type your answer here..."
          value={answer}
          onChange={(event) => {
            setAnswer(event.target.value);
            setSubmitError("");
          }}
          rows={9}
          maxLength={5000}
          disabled={isSubmitting || Boolean(evaluation)}
        />

        {submitError && (
          <p className="answer-error" role="alert">
            {submitError}
          </p>
        )}

        {!evaluation && (
          <div className="answer-footer">
            <span className="character-count">
              {answer.length} / 5000 characters
            </span>

            <button
              type="button"
              className="submit-answer-btn"
              onClick={handleSubmitAnswer}
              disabled={isSubmitting || !answer.trim()}
            >
              {isSubmitting ? "Evaluating Answer..." : "Submit Answer"}
              {!isSubmitting && <ArrowRight size={18} />}
            </button>
          </div>
        )}
      </section>

      {/* Answer evaluation */}
      {evaluation && (
        <section className="evaluation-card">
          <div className="evaluation-header">
            <h2>AI Feedback</h2>

            <span className="evaluation-score">
              Score: {evaluation.score}/10
            </span>
          </div>

          <div className="evaluation-content">
            <h3>Feedback</h3>
            <p>{evaluation.feedback}</p>
          </div>

          <div className="sample-answer">
            <h3>Sample Answer</h3>
            <p>{evaluation.sampleAnswer}</p>
          </div>

          <div className="evaluation-footer">
            {isCompleted ? (
              <button
                type="button"
                className="submit-answer-btn"
                onClick={() =>
                  navigate(`/interview-details/${id}`, { replace: true })
                }
              >
                View Interview Report
                <ArrowRight size={18} />
              </button>
            ) : nextQuestion ? (
              <button
                type="button"
                className="submit-answer-btn"
                onClick={handleNextQuestion}
              >
                Next Question
                <ArrowRight size={18} />
              </button>
            ) : (
              <button
                type="button"
                className="submit-answer-btn"
                onClick={() => window.location.reload()}
              >
                Reload Interview
              </button>
            )}
          </div>
        </section>
      )}

      {isCompleted && (
        <div className="completion-message">
          <h3>Interview Completed!</h3>
          <p>You have successfully answered all the questions.</p>
        </div>
      )}

      {/* End interview confirmation */}
      {showEndModal && (
        <div className="modal-overlay">
          <div
            className="end-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="end-modal-title"
          >
            <div className="end-modal-icon">
              <LogOut size={25} />
            </div>

            <h2 id="end-modal-title">End Interview?</h2>

            <p>
              Are you sure you want to end this interview? Your submitted
              answers will be saved, but you won't be able to resume this
              interview.
            </p>

            <div className="end-modal-progress">
              <span>Questions answered</span>

              <strong>
                {progress.answeredQuestions} / {progress.totalQuestions}
              </strong>
            </div>

            {endError && (
              <p className="end-modal-error" role="alert">
                {endError}
              </p>
            )}

            <div className="end-modal-actions">
              <button
                type="button"
                className="continue-interview-btn"
                onClick={() => {
                  setShowEndModal(false);
                  setEndError("");
                }}
                disabled={isEnding}
                autoFocus
              >
                Continue Interview
              </button>

              <button
                type="button"
                className="confirm-end-btn"
                onClick={handleEndInterview}
                disabled={isEnding}
              >
                {isEnding ? "Ending..." : "End Interview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default Interview;
