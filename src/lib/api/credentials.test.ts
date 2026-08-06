import { getCredentials } from "./credentials";

describe("getCredentials", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("fetches from the mock credentials endpoint and returns the parsed list", async () => {
    const mockCredentials = [
      {
        id: "1",
        studentName: "Test Student",
        institution: "Test University",
        program: "B.Sc. Computer Science",
        issuedOn: "2024-01-01",
        status: "verified",
      },
    ];
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ credentials: mockCredentials }),
    }) as unknown as typeof fetch;

    const result = await getCredentials();

    expect(global.fetch).toHaveBeenCalledWith("/api/credentials");
    expect(result).toEqual(mockCredentials);
  });

  it("throws a descriptive error when the response is not ok", async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }) as unknown as typeof fetch;

    await expect(getCredentials()).rejects.toThrow(/500/);
  });
});
