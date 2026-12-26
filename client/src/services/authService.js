import { authFetch } from "./authFetch.js";

const API_URL = import.meta.env.VITE_API_URL;

async function authRequest(endpoint, requestData) {
  let response;

  try {
    response = await fetch(`${API_URL}/auth/${endpoint}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestData),
    });
  } catch {
    throw new Error("Unable to connect to the server. Please try again.");
  }

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error("Unexpected response from the server.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

export function registerUser(name, email, password) {
  return authRequest("register", {
    name: name.trim(),
    email: email.trim(),
    password,
  });
}

export function loginUser(email, password) {
  return authRequest("login", {
    email: email.trim(),
    password,
  });
}

export async function getCurrentUser(token, signal) {
  const response = await fetch(`${API_URL}/auth/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  // Let App.jsx handle expired sessions during initial page loading
  if (response.status === 401) {
    return null;
  }

  if (!response.ok) {
    throw new Error("Unable to verify your account.");
  }

  const data = await response.json();

  if (!data.user) {
    throw new Error("Invalid user response.");
  }

  return data.user;
}

export async function updateProfile(name, token) {
  const response = await authFetch(`${API_URL}/auth/profile`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ name }),
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to update profile");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function changePassword(
  currentPassword,
  newPassword,
  confirmPassword,
  token,
) {
  const response = await authFetch(`${API_URL}/auth/change-password`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      currentPassword,
      newPassword,
      confirmPassword,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to change password");
    error.status = response.status;
    throw error;
  }

  return data;
}
