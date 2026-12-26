import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Clock3, CalendarDays, Trash2, Play, LogOut } from "lucide-react";

import {
  getInterviews,
  deleteInterview,
  endInterview,
} from "../services/interviewService.js";

import "../styles/InterviewHistory.css";

function IncompleteInterviews({ token }) {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedInterview, setSelectedInterview] = useState(null);
  const [actionType, setActionType] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInterviews() {
      try {
        setLoading(true);
        setError("");

        const data = await getInterviews(
          "incomplete",
          token,
          controller.signal,
        );

        setInterviews(data.interviews);
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchInterviews();

    return () => controller.abort();
  }, [token]);

  function formatDate(date) {
    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  }

  function handleResume(id) {
    navigate(`/interview/${id}`);
  }

  function openModal(interview, action) {
    setSelectedInterview(interview);
    setActionType(action);
    setActionError("");
  }

  function closeModal() {
    if (isProcessing) return;

    setSelectedInterview(null);
    setActionType("");
    setActionError("");
  }

  async function handleConfirmAction() {
    if (!selectedInterview || isProcessing) return;

    try {
      setIsProcessing(true);
      setActionError("");

      if (actionType === "delete") {
        await deleteInterview(selectedInterview._id, token);
      } else if (actionType === "end") {
        await endInterview(selectedInterview._id, token);
      } else {
        return;
      }

      // Both actions remove the interview from the incomplete list
      setInterviews((previous) =>
        previous.filter((interview) => interview._id !== selectedInterview._id),
      );

      setSelectedInterview(null);
      setActionType("");
    } catch (err) {
      setActionError(err.message);
    } finally {
      setIsProcessing(false);
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading incomplete interviews...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="dashboard-error">
        <p>{error}</p>
        <button onClick={() => window.location.reload()}>Try Again</button>
      </div>
    );
  }

  return (
    <main className="history-container">
      <div className="history-header">
        <h1>Incomplete Interviews</h1>
        <p>Continue your interviews from where you left off.</p>
      </div>

      {interviews.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <Clock3 size={32} />
          </div>

          <h2>No incomplete interviews</h2>

          <p>
            You're all caught up. Start a new interview whenever you're ready.
          </p>

          <button className="new-interview-btn" onClick={() => navigate("/")}>
            Go to Dashboard
          </button>
        </div>
      ) : (
        <div className="history-list">
          {interviews.map((interview) => {
            const percentage = Math.round(
              (interview.answeredCount / interview.questionCount) * 100,
            );

            return (
              <article className="history-card" key={interview._id}>
                <div className="history-card-header">
                  <div className="history-title">
                    <h2>
                      {interview.type === "Technical"
                        ? interview.topic
                        : "HR Interview"}
                    </h2>

                    <span className="history-in-progress">In Progress</span>
                  </div>

                  <div className="history-date">
                    <CalendarDays size={16} />
                    {formatDate(interview.updatedAt)}
                  </div>
                </div>

                <div className="history-meta">
                  <span>{interview.type}</span>
                  <span className="history-dot">•</span>
                  <span>{interview.difficulty}</span>
                  <span className="history-dot">•</span>
                  <span>{interview.questionCount} Questions</span>
                </div>

                <div className="history-progress">
                  <div className="history-progress-info">
                    <span>
                      {interview.answeredCount} of {interview.questionCount}{" "}
                      questions answered
                    </span>

                    <span>{percentage}%</span>
                  </div>

                  <div
                    className="history-progress-track"
                    role="progressbar"
                    aria-label="Interview progress"
                    aria-valuenow={percentage}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="history-progress-fill"
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>

                <div className="incomplete-card-footer">
                  <div className="history-actions">
                    <button
                      className="view-details-btn"
                      onClick={() => handleResume(interview._id)}
                    >
                      <Play size={17} />
                      Resume
                    </button>

                    <button
                      className="history-end-btn"
                      onClick={() => openModal(interview, "end")}
                      disabled={interview.answeredCount === 0}
                      title={
                        interview.answeredCount === 0
                          ? "Answer at least one question before ending the interview."
                          : "End Interview"
                      }
                    >
                      <LogOut size={17} />
                      End Interview
                    </button>

                    <button
                      className="delete-interview-btn"
                      onClick={() => openModal(interview, "delete")}
                    >
                      <Trash2 size={17} />
                      Delete
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Shared confirmation dialog for ending and deleting interviews */}
      {selectedInterview && (
        <div className="modal-overlay">
          <div
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="action-modal-title"
          >
            <div className="delete-modal-icon">
              {actionType === "delete" ? (
                <Trash2 size={25} />
              ) : (
                <LogOut size={25} />
              )}
            </div>

            <h2 id="action-modal-title">
              {actionType === "delete" ? "Delete Interview?" : "End Interview?"}
            </h2>

            <p>
              Are you sure you want to{" "}
              {actionType === "delete" ? "delete" : "end"} your{" "}
              <strong>
                {selectedInterview.type === "Technical"
                  ? selectedInterview.topic
                  : "HR"}
              </strong>{" "}
              interview?
            </p>

            <p className="delete-warning">
              {actionType === "delete"
                ? "All interview data will be permanently deleted. This action cannot be undone."
                : "Your submitted answers will be saved and the interview will move to Past Interviews. You won't be able to resume it."}
            </p>

            {actionError && (
              <p className="history-error" role="alert">
                {actionError}
              </p>
            )}

            <div className="delete-modal-actions">
              <button
                className="delete-cancel-btn"
                onClick={closeModal}
                disabled={isProcessing}
                autoFocus
              >
                Cancel
              </button>

              <button
                className="delete-confirm-btn"
                onClick={handleConfirmAction}
                disabled={isProcessing}
              >
                {isProcessing
                  ? "Processing..."
                  : actionType === "delete"
                    ? "Delete Interview"
                    : "End Interview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default IncompleteInterviews;
