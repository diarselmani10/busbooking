const STATE_KEY = "google-login-state";

/** Leave for Google, remembering a random value to recognise the way back. */
export const startGoogleLogin = () => {
  const state = crypto.randomUUID();
  sessionStorage.setItem(STATE_KEY, state);
  window.location.href = `${import.meta.env.VITE_API_URL}/api/auth/google?client_state=${state}`;
};

/**
 * Read the access token from the address the backend sent us back to.
 * Returns null unless this tab started the login: otherwise a crafted link
 * could sign someone into an attacker's account without them noticing.
 */
export const finishGoogleLogin = (hash) => {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  const expected = sessionStorage.getItem(STATE_KEY);
  sessionStorage.removeItem(STATE_KEY);
  if (!expected || params.get("state") !== expected) return null;
  return params.get("token");
};
