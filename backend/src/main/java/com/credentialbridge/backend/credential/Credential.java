package com.credentialbridge.backend.credential;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "credentials")
public class Credential {

  @Id
  @GeneratedValue
  private UUID id;

  @Column(name = "student_name", nullable = false)
  private String studentName;

  @Column(nullable = false)
  private String institution;

  @Column(nullable = false)
  private String program;

  @Column(name = "issued_on", nullable = false)
  private LocalDate issuedOn;

  @Enumerated(EnumType.STRING)
  @Column(nullable = false, length = 20)
  private CredentialStatus status;

  protected Credential() {
    // JPA
  }

  public UUID getId() {
    return id;
  }

  public String getStudentName() {
    return studentName;
  }

  public String getInstitution() {
    return institution;
  }

  public String getProgram() {
    return program;
  }

  public LocalDate getIssuedOn() {
    return issuedOn;
  }

  public CredentialStatus getStatus() {
    return status;
  }
}
