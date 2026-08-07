import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AuthStatus } from "./auth-status";
import { getCurrentUser, login, register, signOut } from "@/lib/api/auth";

jest.mock("@/lib/api/auth", () => ({
  getCurrentUser: jest.fn(),
  login: jest.fn(),
  register: jest.fn(),
  signOut: jest.fn(),
}));

describe("AuthStatus", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows a sign-in form when there is no signed-in user", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);

    render(<AuthStatus />);

    expect(await screen.findByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("shows the user's email and a sign-out control when signed in", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue({ email: "student@example.com" });

    render(<AuthStatus />);

    expect(await screen.findByText(/student@example\.com/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /sign out/i })).toBeInTheDocument();
  });

  it("calls sign out and returns to the sign-in form when the sign-out button is clicked", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue({ email: "student@example.com" });
    const user = userEvent.setup();

    render(<AuthStatus />);

    const button = await screen.findByRole("button", { name: /sign out/i });
    await user.click(button);

    expect(signOut).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: /sign in/i })).toBeInTheDocument();
  });

  it("signs in with the entered credentials and shows the signed-in state on success", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    (login as jest.Mock).mockResolvedValue({ email: "student@example.com" });
    const user = userEvent.setup();

    render(<AuthStatus />);

    await user.type(await screen.findByLabelText(/email/i), "student@example.com");
    await user.type(screen.getByLabelText(/password/i), "correct-password-1");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => expect(login).toHaveBeenCalledWith("student@example.com", "correct-password-1"));
    expect(await screen.findByText(/student@example\.com/i)).toBeInTheDocument();
  });

  it("registers a new account when the create account button is used", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    (register as jest.Mock).mockResolvedValue({ email: "new@example.com" });
    const user = userEvent.setup();

    render(<AuthStatus />);

    await user.type(await screen.findByLabelText(/email/i), "new@example.com");
    await user.type(screen.getByLabelText(/password/i), "correct-password-1");
    await user.click(screen.getByRole("button", { name: /create account/i }));

    await waitFor(() => expect(register).toHaveBeenCalledWith("new@example.com", "correct-password-1"));
    expect(await screen.findByText(/new@example\.com/i)).toBeInTheDocument();
  });

  it("shows an error message when sign-in fails", async () => {
    (getCurrentUser as jest.Mock).mockResolvedValue(null);
    (login as jest.Mock).mockRejectedValue(new Error("Request failed: 401"));
    const user = userEvent.setup();

    render(<AuthStatus />);

    await user.type(await screen.findByLabelText(/email/i), "student@example.com");
    await user.type(screen.getByLabelText(/password/i), "wrong-password");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/couldn't sign in/i);
  });
});
