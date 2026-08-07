import { clearToken, getToken, setToken } from "./token";

describe("token storage", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("returns null when no token has been stored", () => {
    expect(getToken()).toBeNull();
  });

  it("returns the token after it has been set", () => {
    setToken("a.b.c");

    expect(getToken()).toBe("a.b.c");
  });

  it("returns null after the token has been cleared", () => {
    setToken("a.b.c");

    clearToken();

    expect(getToken()).toBeNull();
  });
});
