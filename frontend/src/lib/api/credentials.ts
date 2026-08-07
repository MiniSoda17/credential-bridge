import type { Credential } from "./types";

/**
 * Fetches the current user's credentials. Backed by an in-app mock route
 * handler for now (see app/api/credentials/route.ts); swapping this to call
 * a real backend later should only require changing the URL here.
 */
export async function getCredentials(): Promise<Credential[]> {
  const response = await fetch("/api/credentials");

  if (!response.ok) {
    throw new Error(`Failed to fetch credentials: ${response.status}`);
  }

  const data = (await response.json()) as { credentials: Credential[] };
  return data.credentials;
}
