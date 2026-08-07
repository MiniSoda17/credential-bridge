export interface Credential {
  id: string;
  studentName: string;
  institution: string;
  program: string;
  issuedOn: string;
  status: "verified" | "pending" | "revoked";
}
