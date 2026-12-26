export async function authFetch(url, options = {}) {
  const response = await fetch(url, options);

  if (response.status === 401) {
    const currentToken = sessionStorage.getItem("token");
    const requestToken = new Headers(options.headers).get("Authorization");

    // Prevent an outdated request from logging out a newer session
    if (currentToken && requestToken === `Bearer ${currentToken}`) {
      sessionStorage.removeItem("token");
      window.location.replace("/login?expired=true");
    }

    throw new Error("Session expired. Please log in again.");
  }

  return response;
}
