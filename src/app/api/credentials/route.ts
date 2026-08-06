import { NextResponse } from "next/server";
import type { Credential } from "@/lib/api/types";

// Temporary mock data. Replace with a real data source once the backend
// exists; the response shape here is what src/lib/api/credentials.ts
// expects, so callers won't need to change.
const MOCK_CREDENTIALS: Credential[] = [
  {
    id: "cred_1",
    studentName: "Sari Wijaya",
    institution: "Universitas Indonesia",
    program: "B.Sc. Computer Science",
    issuedOn: "2023-07-15",
    status: "verified",
  },
  {
    id: "cred_2",
    studentName: "Nguyen Van An",
    institution: "Vietnam National University",
    program: "B.A. Economics",
    issuedOn: "2024-02-01",
    status: "pending",
  },
];

export function GET() {
  return NextResponse.json({ credentials: MOCK_CREDENTIALS });
}
