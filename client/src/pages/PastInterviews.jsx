import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { History, CalendarDays, Trash2, Eye, BookOpen } from "lucide-react";

import {
  getInterviews,
  deleteInterview,
} from "../services/interviewService.js";

import "../styles/InterviewHistory.css";

function PastInterviews({ token }) {
  const navigate = useNavigate();

  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedInterview, setSelectedInterview] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchInterviews() {
      try {
        setLoading(true);
        setError("");

        const data = await getInterviews("completed", token, controller.signal);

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

  function openDeleteModal(interview) {
    setSelectedInterview(interview);
    setDeleteError("");
  }

  function closeDeleteModal() {
    if (isDeleting) return;

    setSelectedInterview(null);
    setDeleteError("");
  }

  async function handleDeleteInterview() {
    if (!selectedInterview || isDeleting) return;

    try {
      setIsDeleting(true);
      setDeleteError("");

      await deleteInterview(selectedInterview._id, token);

      // Update the local list without fetching all interviews again
      setInterviews((previous) =>
        previous.filter((interview) => interview._id !== selectedInterview._id),
      );

      setSelectedInterview(null);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading past interviews...</p>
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
        <h1>Past Interviews</h1>
        <p>Review your previous interviews and feedback.</p>
      </div>

      {interviews.length === 0 ? (
        <div className="history-empty">
          <div className="history-empty-icon">
            <History size={32} />
          </div>

          <h2>No past interviews yet</h2>
          <p>Your completed interviews will appear here.</p>

          <button className="new-interview-btn" onClick={() => navigate("/")}>
            Go to Dashboard
          </button>
        </div>
      ) : (
        <div className="history-list">
          {interviews.map((interview) => (
            <article className="history-card" key={interview._id}>
              <div className="history-card-header">
                <div className="history-title">
                  <h2>
                    {interview.type === "Technical"
                      ? interview.topic
                      : "HR Interview"}
                  </h2>

                  <span
                    className={
                      interview.endedEarly
                        ? "history-ended"
                        : "history-completed"
                    }
                  >
                    {interview.endedEarly ? "Ended Early" : "Completed"}
                  </span>
                </div>

                <div className="history-date">
                  <CalendarDays size={16} />
                  {formatDate(interview.completedAt || interview.updatedAt)}
                </div>
              </div>

              <div className="history-meta">
                <span>{interview.type}</span>
                <span className="history-dot">•</span>
                <span>{interview.difficulty}</span>
                <span className="history-dot">•</span>

                <span className="history-questions">
                  <BookOpen size={16} />
                  {interview.answeredCount} / {interview.questionCount}{" "}
                  Questions
                </span>
              </div>

              <div className="history-card-footer">
                <div className="history-score">
                  <span>Overall Score</span>

                  <strong>
                    {interview.overallScore != null
                      ? `${interview.overallScore}%`
                      : "—"}
                  </strong>
                </div>

                <div className="history-actions">
                  <button
                    className="view-details-btn"
                    onClick={() =>
                      navigate(`/interview-details/${interview._id}`)
                    }
                  >
                    <Eye size={17} />
                    View Details
                  </button>

                  <button
                    className="delete-interview-btn"
                    onClick={() => openDeleteModal(interview)}
                  >
                    <Trash2 size={17} />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      {selectedInterview && (
        <div className="modal-overlay">
          <div
            className="delete-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
          >
            <div className="delete-modal-icon">
              <Trash2 size={25} />
            </div>

            <h2 id="delete-modal-title">Delete Interview?</h2>

            <p>
              Are you sure you want to delete your{" "}
              <strong>
                {selectedInterview.type === "Technical"
                  ? selectedInterview.topic
                  : "HR"}
              </strong>{" "}
              interview?
            </p>

            <p className="delete-warning">
              All questions, answers and feedback will be permanently deleted.
              This action cannot be undone.
            </p>

            {deleteError && (
              <p className="history-error" role="alert">
                {deleteError}
              </p>
            )}

            <div className="delete-modal-actions">
              <button
                className="delete-cancel-btn"
                onClick={closeDeleteModal}
                disabled={isDeleting}
                autoFocus
              >
                Cancel
              </button>

              <button
                className="delete-confirm-btn"
                onClick={handleDeleteInterview}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete Interview"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

export default PastInterviews;
