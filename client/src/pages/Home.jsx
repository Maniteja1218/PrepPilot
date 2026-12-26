import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Eye, Play } from "lucide-react";

import StatCard from "../components/StatCard.jsx";
import { getDashboard, startInterview } from "../services/interviewService.js";

function Home({ user, token }) {
  const navigate = useNavigate();
  const name = user.name;

  const [stats, setStats] = useState(null);
  const [recentInterviews, setRecentInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [type, setType] = useState("Technical");
  const [topic, setTopic] = useState("");
  const [difficulty, setDifficulty] = useState("Beginner");
  const [questionCount, setQuestionCount] = useState(5);

  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchDashboard() {
      try {
        setLoading(true);
        setError("");

        const data = await getDashboard(token, controller.signal);

        setStats(data.stats);
        setRecentInterviews(data.recentInterviews);
      } catch (err) {
        if (err.name === "AbortError") return;

        setError(err.message);
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchDashboard();

    return () => controller.abort();
  }, [token]);

  function openModal() {
    setIsModalOpen(true);
  }

  function closeModal() {
    if (isStarting) return;

    setStartError("");
    setIsModalOpen(false);
  }

  function handleInterviewAction(interview) {
    if (interview.status === "Completed" || interview.endedEarly) {
      navigate(`/interview-details/${interview._id}`);
    } else {
      navigate(`/interview/${interview._id}`);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isStarting) return;

    setStartError("");

    if (type === "Technical" && !topic.trim()) {
      setStartError("Please enter an interview topic");
      return;
    }

    const interviewData = {
      type,
      topic: type === "Technical" ? topic.trim() : null,
      difficulty,
      questionCount: Number(questionCount),
    };

    try {
      setIsStarting(true);

      const data = await startInterview(interviewData, token);

      navigate(`/interview/${data.interview._id}`);
    } catch (err) {
      setStartError(err.message);
    } finally {
      setIsStarting(false);
    }
  }

  if (loading) {
    return (
      <div className="dashboard-loading">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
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
    <main className="container">
      <h2>Welcome back, {name}!</h2>
      <p className="subtitle">Ready to ace your next interview?</p>

      <button className="new-interview-btn" onClick={openModal}>
        + New Interview
      </button>

      {/* Interview configuration */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal" role="dialog" aria-labelledby="modal-title">
            <h2 id="modal-title">Configure Interview</h2>
            <p>Choose your interview preferences.</p>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Interview Type</label>

                <div className="option-group">
                  {["Technical", "HR"].map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={
                        type === option ? "option-btn active" : "option-btn"
                      }
                      aria-pressed={type === option}
                      onClick={() => {
                        setType(option);
                        setStartError("");
                      }}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {type === "Technical" && (
                <div className="form-group">
                  <label htmlFor="topic">Interview Topic</label>

                  <input
                    id="topic"
                    type="text"
                    placeholder="e.g. Python, C++, Machine Learning"
                    value={topic}
                    maxLength={100}
                    onChange={(event) => {
                      setTopic(event.target.value);
                      setStartError("");
                    }}
                  />
                </div>
              )}

              <div className="form-group">
                <label>Difficulty Level</label>

                <div className="option-group">
                  {["Beginner", "Intermediate", "Advanced"].map((level) => (
                    <button
                      key={level}
                      type="button"
                      className={
                        difficulty === level
                          ? "option-btn active"
                          : "option-btn"
                      }
                      aria-pressed={difficulty === level}
                      onClick={() => setDifficulty(level)}
                    >
                      {level}
                    </button>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label>Number of Questions</label>

                <div className="option-group">
                  {[5, 10, 25].map((count) => (
                    <button
                      key={count}
                      type="button"
                      className={
                        questionCount === count
                          ? "option-btn active"
                          : "option-btn"
                      }
                      aria-pressed={questionCount === count}
                      onClick={() => setQuestionCount(count)}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {startError && (
                <p className="start-error" role="alert">
                  {startError}
                </p>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                  disabled={isStarting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="start-btn"
                  disabled={isStarting}
                >
                  {isStarting ? "Generating Question..." : "Start Interview"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Interview statistics */}
      <h3>Your Activity</h3>

      <div className="stats-container">
        <StatCard title="Total Interviews" value={stats.totalInterviews} />
        <StatCard title="Completed" value={stats.completedInterviews} />
        <StatCard title="In Progress" value={stats.incompleteInterviews} />
      </div>

      {/* Recent interviews */}
      <section className="recent-section">
        <h3>Recent Interviews</h3>

        {recentInterviews.length === 0 ? (
          <div className="empty-interviews">
            <h4>No interviews yet</h4>
            <p>Start your first interview to see your activity here.</p>
          </div>
        ) : (
          <div className="recent-list">
            {recentInterviews.map((interview) => {
              const isFinished =
                interview.status === "Completed" || interview.endedEarly;

              return (
                <div className="recent-card" key={interview._id}>
                  <div className="recent-info">
                    <h4>
                      {interview.type === "Technical"
                        ? interview.topic
                        : "HR Interview"}
                    </h4>

                    <p>
                      {interview.difficulty} • {interview.questionCount}{" "}
                      Questions
                    </p>
                  </div>

                  <span className="recent-date">
                    {new Date(interview.updatedAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>

                  <span
                    className={`status-badge ${
                      interview.endedEarly
                        ? "status-ended"
                        : isFinished
                          ? "status-completed"
                          : "status-progress"
                    }`}
                  >
                    {interview.endedEarly ? "Ended Early" : interview.status}
                  </span>

                  <button
                    type="button"
                    className="recent-action-btn"
                    onClick={() => handleInterviewAction(interview)}
                  >
                    {isFinished ? (
                      <>
                        <Eye size={17} />
                        View Details
                      </>
                    ) : (
                      <>
                        <Play size={17} />
                        Resume
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default Home;
