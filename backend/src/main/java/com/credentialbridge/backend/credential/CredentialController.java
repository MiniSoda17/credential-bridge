package com.credentialbridge.backend.credential;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class CredentialController {

  private final CredentialRepository credentialRepository;

  public CredentialController(CredentialRepository credentialRepository) {
    this.credentialRepository = credentialRepository;
  }

  @GetMapping("/api/credentials")
  public CredentialListResponse list() {
    List<CredentialResponse> credentials = credentialRepository.findAll().stream().map(CredentialResponse::from).toList();
    return new CredentialListResponse(credentials);
  }
}
