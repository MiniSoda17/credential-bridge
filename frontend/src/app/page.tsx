import { Building2, GraduationCap, ShieldCheck } from "lucide-react";

import { AuthStatus } from "@/components/auth-status";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const audiences = [
  {
    icon: Building2,
    title: "Institutions",
    description:
      "Issue and manage verifiable academic credentials for your graduates, backed by tamper-evident records.",
  },
  {
    icon: GraduationCap,
    title: "Students & alumni",
    description:
      "Access, share, and prove your qualifications anywhere — no more waiting on paper transcripts.",
  },
  {
    icon: ShieldCheck,
    title: "Employers & verifiers",
    description:
      "Confirm a credential's authenticity in seconds, straight from the issuing institution.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <section className="border-b border-border/60 bg-muted/30">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-10 px-6 py-20 sm:py-28 lg:flex-row lg:items-start lg:justify-between lg:text-left">
          <div className="flex max-w-xl flex-col items-center gap-6 text-center lg:items-start lg:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1 text-xs font-medium text-muted-foreground">
              <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
              Trusted academic verification
            </span>
            <h1 className="text-4xl font-semibold tracking-tight text-foreground sm:text-5xl">
              Credential Bridge
            </h1>
            <p className="text-lg text-muted-foreground">
              Centralised academic credential verification platform for Indonesia and Southeast
              Asia.
            </p>
          </div>
          <div id="auth" className="flex w-full max-w-sm scroll-mt-24 justify-center">
            <AuthStatus />
          </div>
        </div>
      </section>
      <section className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-16 sm:grid-cols-3">
        {audiences.map(({ icon: Icon, title, description }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="size-5 text-primary" aria-hidden="true" />
              <CardTitle className="mt-2">{title}</CardTitle>
              <CardDescription>{description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </section>
    </div>
  );
}
