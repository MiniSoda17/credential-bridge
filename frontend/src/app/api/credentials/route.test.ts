/**
 * @jest-environment node
 */
import { GET } from "./route";

describe("GET /api/credentials", () => {
  it("returns a list of mock credentials", async () => {
    const response = await GET();
    expect(response.status).toBe(200);

    const body = (await response.json()) as {
      credentials: Array<Record<string, unknown>>;
    };

    expect(Array.isArray(body.credentials)).toBe(true);
    expect(body.credentials.length).toBeGreaterThan(0);

    for (const credential of body.credentials) {
      expect(credential).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          studentName: expect.any(String),
          institution: expect.any(String),
          program: expect.any(String),
          issuedOn: expect.any(String),
          status: expect.stringMatching(/^(verified|pending|revoked)$/),
        }),
      );
    }
  });
});
