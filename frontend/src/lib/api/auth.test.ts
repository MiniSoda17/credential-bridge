import { getCurrentUser, login, register, signOut } from "./auth";
import { clearToken, getToken, setToken } from "@/lib/auth/token";

jest.mock("@/lib/auth/token", () => ({
  getToken: jest.fn(),
  setToken: jest.fn(),
  clearToken: jest.fn(),
}));

describe("auth api client", () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  describe("register", () => {
    it("posts credentials, stores the returned token, and returns the email", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ token: "new.jwt.token", email: "student@example.com" }),
      }) as unknown as typeof fetch;

      const result = await register("student@example.com", "correct-password-1");

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/register$/),
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ email: "student@example.com", password: "correct-password-1" }),
        }),
      );
      expect(setToken).toHaveBeenCalledWith("new.jwt.token");
      expect(result).toEqual({ email: "student@example.com" });
    });

    it("throws when registration fails", async () => {
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 409 }) as unknown as typeof fetch;

      await expect(register("student@example.com", "correct-password-1")).rejects.toThrow(/409/);
    });
  });

  describe("login", () => {
    it("posts credentials, stores the returned token, and returns the email", async () => {
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ token: "existing.jwt.token", email: "student@example.com" }),
      }) as unknown as typeof fetch;

      const result = await login("student@example.com", "correct-password-1");

      expect(setToken).toHaveBeenCalledWith("existing.jwt.token");
      expect(result).toEqual({ email: "student@example.com" });
    });

    it("throws when login fails", async () => {
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;

      await expect(login("student@example.com", "wrong-password")).rejects.toThrow(/401/);
    });
  });

  describe("getCurrentUser", () => {
    it("returns null without calling the backend when there is no stored token", async () => {
      (getToken as jest.Mock).mockReturnValue(null);
      global.fetch = jest.fn();

      const result = await getCurrentUser();

      expect(result).toBeNull();
      expect(global.fetch).not.toHaveBeenCalled();
    });

    it("returns the current user when the token is valid", async () => {
      (getToken as jest.Mock).mockReturnValue("valid.jwt.token");
      global.fetch = jest.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ email: "student@example.com" }),
      }) as unknown as typeof fetch;

      const result = await getCurrentUser();

      expect(global.fetch).toHaveBeenCalledWith(
        expect.stringMatching(/\/api\/auth\/me$/),
        expect.objectContaining({ headers: { Authorization: "Bearer valid.jwt.token" } }),
      );
      expect(result).toEqual({ email: "student@example.com" });
    });

    it("clears the token and returns null when the token is rejected", async () => {
      (getToken as jest.Mock).mockReturnValue("expired.jwt.token");
      global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401 }) as unknown as typeof fetch;

      const result = await getCurrentUser();

      expect(clearToken).toHaveBeenCalledTimes(1);
      expect(result).toBeNull();
    });
  });

  describe("signOut", () => {
    it("clears the stored token", () => {
      signOut();

      expect(clearToken).toHaveBeenCalledTimes(1);
    });
  });
});
