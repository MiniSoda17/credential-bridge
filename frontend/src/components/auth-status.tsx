"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type AuthState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "signed-in"; email: string | null };

export function AuthStatus() {
  const [state, setState] = useState<AuthState>({ status: "loading" });

  useEffect(() => {
    const supabase = createClient();

    supabase.auth.getUser().then(({ data }) => {
      setState(
        data.user
          ? { status: "signed-in", email: data.user.email ?? null }
          : { status: "signed-out" },
      );
    });

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setState(
          session?.user
            ? { status: "signed-in", email: session.user.email ?? null }
            : { status: "signed-out" },
        );
      },
    );

    return () => subscription.subscription.unsubscribe();
  }, []);

  if (state.status === "loading") {
    return null;
  }

  if (state.status === "signed-out") {
    return <p className="text-sm text-zinc-500">Not signed in</p>;
  }

  return (
    <div className="flex items-center gap-3 text-sm text-zinc-500">
      <span>{state.email ?? "Signed in"}</span>
      <button
        type="button"
        onClick={() => createClient().auth.signOut()}
        className="font-medium text-zinc-950 underline underline-offset-2 dark:text-zinc-50"
      >
        Sign out
      </button>
    </div>
  );
}
