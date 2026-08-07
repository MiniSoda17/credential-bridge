import { render, screen } from "@testing-library/react";
import Home from "./page";

jest.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: jest.fn().mockResolvedValue({ data: { user: null } }),
      signOut: jest.fn(),
      onAuthStateChange: jest.fn().mockReturnValue({
        data: { subscription: { unsubscribe: jest.fn() } },
      }),
    },
  }),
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

  it("renders the Supabase auth status", async () => {
    render(<Home />);
    expect(await screen.findByText(/not signed in/i)).toBeInTheDocument();
  });
});
