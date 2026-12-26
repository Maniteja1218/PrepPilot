import { authFetch } from "./authFetch.js";

const API_URL = import.meta.env.VITE_API_URL;

export async function getDashboard(token, signal) {
  const response = await authFetch(`${API_URL}/interviews/dashboard`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to fetch dashboard");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function startInterview(interviewData, token) {
  const response = await authFetch(`${API_URL}/interviews`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(interviewData),
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to start interview");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getInterviewById(id, token, signal) {
  const response = await authFetch(`${API_URL}/interviews/${id}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to fetch interview");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function submitAnswer(id, answer, questionId, token) {
  const response = await authFetch(`${API_URL}/interviews/${id}/answer`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ answer, questionId }),
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to submit answer");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function getInterviews(status, token, signal) {
  const response = await authFetch(`${API_URL}/interviews?status=${status}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to fetch interviews");
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function deleteInterview(id, token) {
  const response = await authFetch(`${API_URL}/interviews/${id}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    const data = await response.json();
    const error = new Error(data.message || "Failed to delete interview");
    error.status = response.status;
    throw error;
  }
}

export async function getInterviewReport(id, token, signal) {
  const response = await authFetch(`${API_URL}/interviews/${id}/report`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(
      data.message || "Failed to generate interview report",
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

export async function endInterview(id, token) {
  const response = await authFetch(`${API_URL}/interviews/${id}/end`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = await response.json();

  if (!response.ok) {
    const error = new Error(data.message || "Failed to end interview");
    error.status = response.status;
    throw error;
  }

  return data;
}
