import { render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/lib/api/auth", () => ({
  getCurrentUser: jest.fn().mockResolvedValue(null),
  login: jest.fn(),
  register: jest.fn(),
  signOut: jest.fn(),
}));

describe("Home", () => {
  it("renders the product name as the main heading", () => {
    render(<Home />);
    expect(
      screen.getByRole("heading", { level: 1, name: /credential bridge/i }),
    ).toBeInTheDocument();
  });

  it("renders the platform description from the README", () => {
    render(<Home />);
    expect(
      screen.getByText(
        /centralised academic credential verification platform for indonesia and southeast asia/i,
      ),
    ).toBeInTheDocument();
  });

  it("renders the auth status", async () => {
    render(<Home />);
    expect(await screen.findByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });
});
