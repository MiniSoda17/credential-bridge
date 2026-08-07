import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthStatus } from "./auth-status";

const mockSignOut = jest.fn();
const mockGetUser = jest.fn();
const mockOnAuthStateChange = jest.fn();

jest.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: {
      getUser: mockGetUser,
      signOut: mockSignOut,
      onAuthStateChange: mockOnAuthStateChange,
    },
  }),
}));

describe("AuthStatus", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockOnAuthStateChange.mockReturnValue({
      data: { subscription: { unsubscribe: jest.fn() } },
    });
  });

  it("shows a signed-out state when there is no user", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    render(<AuthStatus />);

    expect(await screen.findByText(/not signed in/i)).toBeInTheDocument();
  });

  it("shows the user's email and a sign-out control when signed in", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { email: "student@example.com" } },
    });

    render(<AuthStatus />);

    expect(
      await screen.findByText(/student@example\.com/i),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /sign out/i }),
    ).toBeInTheDocument();
  });

  it("calls Supabase sign out when the sign-out button is clicked", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { email: "student@example.com" } },
    });
    mockSignOut.mockResolvedValue({ error: null });
    const user = userEvent.setup();

    render(<AuthStatus />);

    const button = await screen.findByRole("button", { name: /sign out/i });
    await user.click(button);

    await waitFor(() => expect(mockSignOut).toHaveBeenCalledTimes(1));
  });
});
