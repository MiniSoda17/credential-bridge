"use client";

import { useEffect, useState } from "react";
import { getCurrentUser, login, register, signOut, type CurrentUser } from "@/lib/api/auth";

type AuthState =
  | { status: "loading" }
  | { status: "signed-out"; error: string | null }
  | { status: "signed-in"; user: CurrentUser };

type Credentials = (email: string, password: string) => Promise<CurrentUser>;

export function AuthStatus() {
  const [state, setState] = useState<AuthState>({ status: "loading" });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    getCurrentUser().then((user) => {
      setState(user ? { status: "signed-in", user } : { status: "signed-out", error: null });
    });
  }, []);

  if (state.status === "loading") {
    return null;
  }

  if (state.status === "signed-in") {
    return (
      <div className="flex items-center gap-3 text-sm text-zinc-500">
        <span>{state.user.email}</span>
        <button
          type="button"
          onClick={() => {
            signOut();
            setState({ status: "signed-out", error: null });
          }}
          className="font-medium text-zinc-950 underline underline-offset-2 dark:text-zinc-50"
        >
          Sign out
        </button>
      </div>
    );
  }

  async function authenticate(action: Credentials) {
    try {
      const user = await action(email, password);
      setState({ status: "signed-in", user });
    } catch {
      setState({ status: "signed-out", error: "Couldn't sign in with those credentials." });
    }
  }

  return (
    <div className="flex flex-col items-center gap-2 text-sm">
      <div className="flex gap-2">
        <label className="sr-only" htmlFor="auth-email">
          Email
        </label>
        <input
          id="auth-email"
          type="email"
          required
          placeholder="Email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-transparent"
        />
        <label className="sr-only" htmlFor="auth-password">
          Password
        </label>
        <input
          id="auth-password"
          type="password"
          required
          minLength={8}
          placeholder="Password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="rounded border border-zinc-300 px-2 py-1 dark:border-zinc-700 dark:bg-transparent"
        />
      </div>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={() => authenticate(login)}
          className="font-medium text-zinc-950 underline underline-offset-2 dark:text-zinc-50"
        >
          Sign in
        </button>
        <button type="button" onClick={() => authenticate(register)} className="text-zinc-500 underline underline-offset-2">
          Create account
        </button>
      </div>
      {state.error ? (
        <p role="alert" className="text-red-600 dark:text-red-400">
          {state.error}
        </p>
      ) : null}
    </div>
  );
}
