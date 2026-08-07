import { getCredentials } from "./credentials";
import { getToken } from "@/lib/auth/token";

jest.mock("@/lib/auth/token", () => ({
  getToken: jest.fn(),
}));

describe("getCredentials", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it("fetches from the backend with the stored token and returns the parsed list", async () => {
    (getToken as jest.Mock).mockReturnValue("valid.jwt.token");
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

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/credentials$/),
      expect.objectContaining({ headers: { Authorization: "Bearer valid.jwt.token" } }),
    );
    expect(result).toEqual(mockCredentials);
  });

  it("fetches without an Authorization header when there is no stored token", async () => {
    (getToken as jest.Mock).mockReturnValue(null);
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ credentials: [] }),
    }) as unknown as typeof fetch;

    await getCredentials();

    expect(global.fetch).toHaveBeenCalledWith(expect.stringMatching(/\/api\/credentials$/), { headers: {} });
  });

  it("throws a descriptive error when the response is not ok", async () => {
    (getToken as jest.Mock).mockReturnValue("valid.jwt.token");
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 500,
    }) as unknown as typeof fetch;

    await expect(getCredentials()).rejects.toThrow(/500/);
  });
});
