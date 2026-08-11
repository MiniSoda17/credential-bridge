"use client";

import { useEffect, useState } from "react";

import { getCurrentUser, login, register, signOut, type CurrentUser } from "@/lib/api/auth";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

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
    return (
      <Card className="w-full max-w-sm" aria-hidden="true">
        <CardHeader>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent className="flex flex-col gap-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (state.status === "signed-in") {
    return (
      <Card className="w-full max-w-sm">
        <CardContent className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar>
              <AvatarFallback>{state.user.email.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <span className="truncate text-sm font-medium text-foreground">
              {state.user.email}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              signOut();
              setState({ status: "signed-out", error: null });
            }}
          >
            Sign out
          </Button>
        </CardContent>
      </Card>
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
    <Card className="w-full max-w-sm">
      <CardHeader>
        <CardTitle>Sign in to Credential Bridge</CardTitle>
        <CardDescription>Access your credentials, or create an account to get started.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="auth-email">Email</Label>
          <Input
            id="auth-email"
            type="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="auth-password">Password</Label>
          <Input
            id="auth-password"
            type="password"
            required
            minLength={8}
            placeholder="••••••••"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </div>
        {state.error ? (
          <Alert variant="destructive">
            <AlertDescription>{state.error}</AlertDescription>
          </Alert>
        ) : null}
      </CardContent>
      <CardFooter className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" className="w-full sm:flex-1" onClick={() => authenticate(login)}>
          Sign in
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="w-full sm:flex-1"
          onClick={() => authenticate(register)}
        >
          Create account
        </Button>
      </CardFooter>
    </Card>
  );
}
