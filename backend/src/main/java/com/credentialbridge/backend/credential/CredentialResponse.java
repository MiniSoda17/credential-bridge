package com.credentialbridge.backend.credential;

import java.time.LocalDate;

public record CredentialResponse(
    String id, String studentName, String institution, String program, LocalDate issuedOn, CredentialStatus status) {

  static CredentialResponse from(Credential credential) {
    return new CredentialResponse(
        credential.getId().toString(),
        credential.getStudentName(),
        credential.getInstitution(),
        credential.getProgram(),
        credential.getIssuedOn(),
        credential.getStatus());
  }
}
