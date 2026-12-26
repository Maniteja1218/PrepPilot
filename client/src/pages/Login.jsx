import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router";
import { Send, Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";

import { loginUser } from "../services/authService.js";
import "../styles/Auth.css";

function Login({ setAuth }) {
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(location.state?.message || "");

  // Display an error when redirected after session expiration
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(location.search);

    return params.get("expired") === "true"
      ? "Your session has expired. Please log in again."
      : "";
  });

  async function handleLogin(event) {
    event.preventDefault();

    if (loading) return;

    setError("");
    setMessage("");

    if (!email.trim() || !password.trim()) {
      setError("Please enter your email and password.");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    try {
      setLoading(true);

      const data = await loginUser(email, password);

      sessionStorage.setItem("token", data.token);
      setAuth({ token: data.token, user: data.user });

      navigate("/", { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <div className="auth-brand">
          <div className="auth-logo-icon">
            <Send size={24} />
          </div>

          <span className="auth-logo-text">
            Prep<span>Pilot</span>
          </span>
        </div>

        <div className="auth-header">
          <h1>Welcome back</h1>
          <p>Log in to continue your interview preparation.</p>
        </div>

        <form className="auth-form" onSubmit={handleLogin} noValidate>
          <div className="auth-field">
            <label htmlFor="email">Email address</label>

            <div className="auth-input-wrapper">
              <Mail size={18} className="auth-input-icon" />

              <input
                id="email"
                type="email"
                placeholder="Enter your email"
                value={email}
                autoComplete="email"
                required
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                  setMessage("");
                }}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="password">Password</label>

            <div className="auth-input-wrapper">
              <Lock size={18} className="auth-input-icon" />

              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                autoComplete="current-password"
                required
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                  setMessage("");
                }}
              />

              <button
                type="button"
                className="password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          {message && (
            <div className="auth-success" role="status">
              {message}
            </div>
          )}

          <button type="submit" className="auth-submit-btn" disabled={loading}>
            {loading ? "Logging in..." : "Log in"}
            {!loading && <ArrowRight size={18} />}
          </button>
        </form>

        <p className="auth-footer">
          Don't have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </main>
  );
}

export default Login;
