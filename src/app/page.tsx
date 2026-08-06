import { AuthStatus } from "@/components/auth-status";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-6 text-center dark:bg-black">
      <h1 className="text-4xl font-semibold tracking-tight text-zinc-950 sm:text-5xl dark:text-zinc-50">
        Credential Bridge
      </h1>
      <p className="max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
        Centralised academic credential verification platform for Indonesia
        and Southeast Asia.
      </p>
      <AuthStatus />
    </div>
  );
}
