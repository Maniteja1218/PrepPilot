import { useState } from "react";
import { X, UserRound, LockKeyhole } from "lucide-react";

import { updateProfile, changePassword } from "../services/authService.js";
import "../styles/AccountSettings.css";

function AccountSettings({ user, token, onClose, onProfileUpdate, onLogout }) {
  const [activeTab, setActiveTab] = useState("profile");
  const [name, setName] = useState(user.name);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [passwordChanged, setPasswordChanged] = useState(false);

  function switchTab(tab) {
    if (isSaving || passwordChanged) return;

    setActiveTab(tab);
    setError("");
    setSuccess("");
  }

  async function handleProfileUpdate(event) {
    event.preventDefault();

    if (isSaving) return;

    setError("");
    setSuccess("");

    if (name.trim().length < 2 || name.trim().length > 50) {
      setError("Name must be between 2 and 50 characters.");
      return;
    }

    if (name.trim() === user.name) {
      setError("No changes have been made.");
      return;
    }

    try {
      setIsSaving(true);

      const data = await updateProfile(name.trim(), token);

      onProfileUpdate(data.user.name);
      setName(data.user.name);
      setSuccess("Profile updated successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  async function handlePasswordChange(event) {
    event.preventDefault();

    if (isSaving) return;

    setError("");
    setSuccess("");

    if (!currentPassword || !newPassword || !confirmPassword) {
      setError("All password fields are required.");
      return;
    }

    if (Array.from(newPassword).length < 8) {
      setError("New password must contain at least 8 characters.");
      return;
    }

    // Match bcrypt's 72-byte password limit
    if (new TextEncoder().encode(newPassword).length > 72) {
      setError("Password cannot exceed 72 bytes.");
      return;
    }

    if (currentPassword === newPassword) {
      setError("New password must be different from your current password.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setIsSaving(true);

      await changePassword(
        currentPassword,
        newPassword,
        confirmPassword,
        token,
      );

      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Changing the password invalidates the current session
      setPasswordChanged(true);
      setSuccess("Password changed successfully. Please log in again.");
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="modal-overlay">
      <div
        className="settings-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-title"
      >
        <div className="settings-header">
          <h2 id="settings-title">Account Settings</h2>

          <button
            type="button"
            className="settings-close-btn"
            onClick={passwordChanged ? onLogout : onClose}
            disabled={isSaving}
            aria-label="Close settings"
          >
            <X size={22} />
          </button>
        </div>

        {!passwordChanged && (
          <div className="settings-tabs">
            <button
              type="button"
              className={
                activeTab === "profile" ? "settings-tab active" : "settings-tab"
              }
              onClick={() => switchTab("profile")}
              disabled={isSaving}
            >
              <UserRound size={18} />
              Profile
            </button>

            <button
              type="button"
              className={
                activeTab === "password"
                  ? "settings-tab active"
                  : "settings-tab"
              }
              onClick={() => switchTab("password")}
              disabled={isSaving}
            >
              <LockKeyhole size={18} />
              Change Password
            </button>
          </div>
        )}

        {error && (
          <div className="settings-error" role="alert">
            {error}
          </div>
        )}

        {success && (
          <div className="settings-success" role="status">
            {success}
          </div>
        )}

        {activeTab === "profile" && !passwordChanged && (
          <form className="settings-form" onSubmit={handleProfileUpdate}>
            <div className="settings-field">
              <label htmlFor="settings-name">Full Name</label>
              <input
                id="settings-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                disabled={isSaving}
                required
              />
            </div>

            <div className="settings-field">
              <label htmlFor="settings-email">Email Address</label>
              <input
                id="settings-email"
                type="email"
                value={user.email}
                disabled
              />
            </div>

            <div className="settings-actions">
              <button
                type="button"
                className="settings-cancel-btn"
                onClick={onClose}
                disabled={isSaving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="settings-save-btn"
                disabled={isSaving || !name.trim() || name.trim() === user.name}
              >
                {isSaving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </form>
        )}

        {activeTab === "password" && !passwordChanged && (
          <form className="settings-form" onSubmit={handlePasswordChange}>
            <div className="settings-field">
              <label htmlFor="current-password">Current Password</label>
              <input
                id="current-password"
                type="password"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                disabled={isSaving}
                required
              />
            </div>

            <div className="settings-field">
              <label htmlFor="new-password">New Password</label>
              <input
                id="new-password"
                type="password"
                placeholder="Enter new password"
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                minLength={8}
                disabled={isSaving}
                required
              />
              <small>Minimum 8 characters</small>
            </div>

            <div className="settings-field">
              <label htmlFor="confirm-password">Confirm New Password</label>
              <input
                id="confirm-password"
                type="password"
                placeholder="Confirm new password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                autoComplete="new-password"
                disabled={isSaving}
                required
              />
            </div>

            <div className="settings-actions">
              <button
                type="button"
                className="settings-cancel-btn"
                onClick={onClose}
                disabled={isSaving}
              >
                Cancel
              </button>

              <button
                type="submit"
                className="settings-save-btn"
                disabled={isSaving}
              >
                {isSaving ? "Updating..." : "Change Password"}
              </button>
            </div>
          </form>
        )}

        {passwordChanged && (
          <div className="settings-actions">
            <button className="settings-save-btn" onClick={onLogout}>
              Login Again
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default AccountSettings;
