const STORAGE_KEY = "credential-bridge:token";

/**
 * The backend is a stateless JWT API with no browser session of its own, so
 * the frontend is responsible for persisting the token itself. localStorage
 * (rather than a cookie) keeps this simple since the token is only ever read
 * client-side to attach an Authorization header.
 */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(STORAGE_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(STORAGE_KEY, token);
}

export function clearToken(): void {
  window.localStorage.removeItem(STORAGE_KEY);
}
