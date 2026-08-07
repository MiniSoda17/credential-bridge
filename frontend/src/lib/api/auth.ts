import { clearToken, getToken, setToken } from "@/lib/auth/token";
import { getApiBaseUrl } from "./base-url";

export interface CurrentUser {
  email: string;
}

interface AuthResponseBody {
  token: string;
  email: string;
}

async function postCredentials(path: string, email: string, password: string): Promise<CurrentUser> {
  const response = await fetch(`${getApiBaseUrl()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) {
    throw new Error(`Request to ${path} failed: ${response.status}`);
  }

  const body = (await response.json()) as AuthResponseBody;
  setToken(body.token);
  return { email: body.email };
}

export function register(email: string, password: string): Promise<CurrentUser> {
  return postCredentials("/api/auth/register", email, password);
}

export function login(email: string, password: string): Promise<CurrentUser> {
  return postCredentials("/api/auth/login", email, password);
}

/** Resolves the signed-in user from the stored token, or null if there isn't a valid one. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = getToken();
  if (!token) return null;

  const response = await fetch(`${getApiBaseUrl()}/api/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
  });

  if (!response.ok) {
    clearToken();
    return null;
  }

  return (await response.json()) as CurrentUser;
}

export function signOut(): void {
  clearToken();
}
