import { getToken } from "@/lib/auth/token";
import { getApiBaseUrl } from "./base-url";
import type { Credential } from "./types";

/** Fetches the signed-in user's credentials from the Spring Boot backend. */
export async function getCredentials(): Promise<Credential[]> {
  const token = getToken();
  const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};

  const response = await fetch(`${getApiBaseUrl()}/api/credentials`, { headers });

  if (!response.ok) {
    throw new Error(`Failed to fetch credentials: ${response.status}`);
  }

  const data = (await response.json()) as { credentials: Credential[] };
  return data.credentials;
}
