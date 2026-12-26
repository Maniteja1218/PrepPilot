import { useState, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router";

import Sidebar from "./components/Sidebar.jsx";
import AccountSettings from "./components/AccountSettings.jsx";

import Home from "./pages/Home.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import Interview from "./pages/Interview.jsx";
import InterviewDetails from "./pages/InterviewDetails.jsx";
import PastInterviews from "./pages/PastInterviews.jsx";
import IncompleteInterviews from "./pages/IncompleteInterviews.jsx";

import { getCurrentUser } from "./services/authService.js";
import "./App.css";

function App() {
  const [auth, setAuth] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(sessionStorage.getItem("token")),
  );
  const [authError, setAuthError] = useState("");
  const [showSettings, setShowSettings] = useState(false);

  // Verify the stored token when the application loads
  useEffect(() => {
    const token = sessionStorage.getItem("token");

    if (!token) return;

    const controller = new AbortController();

    async function restoreSession() {
      try {
        const user = await getCurrentUser(token, controller.signal);

        if (controller.signal.aborted) return;

        if (!user) {
          sessionStorage.removeItem("token");
          setAuth(null);
          return;
        }

        setAuth({ token, user });
      } catch (error) {
        if (error.name === "AbortError") return;

        setAuthError("Unable to connect to the server. Please try again.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => controller.abort();
  }, []);

  function handleProfileUpdate(updatedName) {
    setAuth((previous) => {
      if (!previous) return null;

      return {
        ...previous,
        user: {
          ...previous.user,
          name: updatedName,
        },
      };
    });
  }

  function handleLogout() {
    setShowSettings(false);
    sessionStorage.removeItem("token");
    setAuth(null);
    setAuthError("");
    setLoading(false);
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading PrepPilot...</p>
      </div>
    );
  }

  if (authError) {
    return (
      <div className="loading-screen">
        <p>{authError}</p>

        <button className="start-btn" onClick={() => window.location.reload()}>
          Retry
        </button>

        <button className="cancel-btn" onClick={handleLogout}>
          Log out
        </button>
      </div>
    );
  }

  return (
    <>
      {auth && (
        <Sidebar
          user={auth.user}
          onLogout={handleLogout}
          onOpenSettings={() => setShowSettings(true)}
        />
      )}

      {auth && showSettings && (
        <AccountSettings
          user={auth.user}
          token={auth.token}
          onClose={() => setShowSettings(false)}
          onProfileUpdate={handleProfileUpdate}
          onLogout={handleLogout}
        />
      )}

      <div className={auth ? "app-content" : ""}>
        <Routes>
          <Route
            path="/"
            element={
              auth ? (
                <Home user={auth.user} token={auth.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/login"
            element={
              auth ? <Navigate to="/" replace /> : <Login setAuth={setAuth} />
            }
          />

          <Route
            path="/register"
            element={auth ? <Navigate to="/" replace /> : <Register />}
          />

          <Route
            path="/past-interviews"
            element={
              auth ? (
                <PastInterviews token={auth.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/incomplete-interviews"
            element={
              auth ? (
                <IncompleteInterviews token={auth.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/interview/:id"
            element={
              auth ? (
                <Interview token={auth.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route
            path="/interview-details/:id"
            element={
              auth ? (
                <InterviewDetails token={auth.token} />
              ) : (
                <Navigate to="/login" replace />
              )
            }
          />

          <Route path="*" element={<h1>404 - Page Not Found</h1>} />
        </Routes>
      </div>
    </>
  );
}

export default App;
