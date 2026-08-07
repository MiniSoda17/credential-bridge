/** Base URL of the Spring Boot backend, called directly from the browser (see backend CORS config). */
export function getApiBaseUrl(): string {
  return process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
}
