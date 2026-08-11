import { ShieldCheck } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-8 text-center text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6 sm:text-left">
        <p>
          &copy; {new Date().getFullYear()} Credential Bridge. Built for issuers, learners, and
          verifiers across Southeast Asia.
        </p>
        <p className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" aria-hidden="true" />
          Tamper-evident verification
        </p>
      </div>
    </footer>
  );
}
