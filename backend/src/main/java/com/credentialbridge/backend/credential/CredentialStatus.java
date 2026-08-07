package com.credentialbridge.backend.credential;

import com.fasterxml.jackson.annotation.JsonValue;

public enum CredentialStatus {
  VERIFIED,
  PENDING,
  REVOKED;

  @JsonValue
  public String toJson() {
    return name().toLowerCase();
  }
}
