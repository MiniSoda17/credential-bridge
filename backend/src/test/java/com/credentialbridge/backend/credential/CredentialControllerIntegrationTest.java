package com.credentialbridge.backend.credential;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.resttestclient.TestRestTemplate;
import org.springframework.boot.resttestclient.autoconfigure.AutoConfigureTestRestTemplate;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.SpringBootTest.WebEnvironment;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
class CredentialControllerIntegrationTest {

  @Container
  @ServiceConnection
  static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

  @Autowired private TestRestTemplate restTemplate;

  @Test
  void listingCredentialsWithoutTokenReturnsUnauthorized() {
    ResponseEntity<Map> response = restTemplate.getForEntity("/api/credentials", Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void listingCredentialsWithValidTokenReturnsSeededData() {
    String token = registerAndGetToken();

    HttpHeaders headers = new HttpHeaders();
    headers.setBearerAuth(token);
    ResponseEntity<Map> response =
        restTemplate.exchange("/api/credentials", HttpMethod.GET, new HttpEntity<>(headers), Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    List<Map<String, Object>> credentials = (List<Map<String, Object>>) response.getBody().get("credentials");
    assertThat(credentials).isNotEmpty();
    assertThat(credentials)
        .anySatisfy(
            credential -> {
              assertThat(credential.get("studentName")).isEqualTo("Sari Wijaya");
              assertThat(credential.get("institution")).isEqualTo("Universitas Indonesia");
              assertThat(credential.get("status")).isEqualTo("verified");
            });
  }

  private String registerAndGetToken() {
    Map<String, String> body =
        Map.of("email", "user-" + java.util.UUID.randomUUID() + "@example.com", "password", "correct-password-1");
    ResponseEntity<Map> response = restTemplate.postForEntity("/api/auth/register", body, Map.class);
    return (String) response.getBody().get("token");
  }
}
