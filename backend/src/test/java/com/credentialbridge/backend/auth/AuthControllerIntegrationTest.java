package com.credentialbridge.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;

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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
@SpringBootTest(webEnvironment = WebEnvironment.RANDOM_PORT)
@AutoConfigureTestRestTemplate
class AuthControllerIntegrationTest {

  @Container
  @ServiceConnection
  static PostgreSQLContainer postgres = new PostgreSQLContainer("postgres:16-alpine");

  @Autowired private TestRestTemplate restTemplate;

  @Test
  void registeringNewUserReturnsTokenAndEmail() {
    Map<String, String> body = Map.of("email", uniqueEmail(), "password", "correct-password-1");

    ResponseEntity<Map> response = restTemplate.postForEntity("/api/auth/register", body, Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    assertThat(response.getBody()).containsKey("token");
    assertThat(response.getBody().get("email")).isEqualTo(body.get("email"));
  }

  @Test
  void registeringWithAlreadyUsedEmailReturnsConflict() {
    String email = uniqueEmail();
    Map<String, String> body = Map.of("email", email, "password", "correct-password-1");
    restTemplate.postForEntity("/api/auth/register", body, Map.class);

    ResponseEntity<Map> response = restTemplate.postForEntity("/api/auth/register", body, Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
  }

  @Test
  void registeringWithBlankPasswordReturnsBadRequest() {
    Map<String, String> body = Map.of("email", uniqueEmail(), "password", "");

    ResponseEntity<Map> response = restTemplate.postForEntity("/api/auth/register", body, Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
  }

  @Test
  void loggingInWithCorrectCredentialsReturnsToken() {
    String email = uniqueEmail();
    Map<String, String> registerBody = Map.of("email", email, "password", "correct-password-1");
    restTemplate.postForEntity("/api/auth/register", registerBody, Map.class);

    ResponseEntity<Map> response = restTemplate.postForEntity("/api/auth/login", registerBody, Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(response.getBody()).containsKey("token");
  }

  @Test
  void loggingInWithWrongPasswordReturnsUnauthorized() {
    String email = uniqueEmail();
    restTemplate.postForEntity(
        "/api/auth/register", Map.of("email", email, "password", "correct-password-1"), Map.class);

    ResponseEntity<Map> response =
        restTemplate.postForEntity(
            "/api/auth/login", Map.of("email", email, "password", "wrong-password"), Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void meWithoutTokenReturnsUnauthorized() {
    ResponseEntity<Map> response = restTemplate.getForEntity("/api/auth/me", Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  @Test
  void meWithValidTokenReturnsCurrentUser() {
    String email = uniqueEmail();
    ResponseEntity<Map> registerResponse =
        restTemplate.postForEntity(
            "/api/auth/register", Map.of("email", email, "password", "correct-password-1"), Map.class);
    String token = (String) registerResponse.getBody().get("token");

    HttpHeaders headers = new HttpHeaders();
    headers.setBearerAuth(token);
    ResponseEntity<Map> response =
        restTemplate.exchange("/api/auth/me", org.springframework.http.HttpMethod.GET, new HttpEntity<>(headers), Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
    assertThat(response.getBody().get("email")).isEqualTo(email);
  }

  @Test
  void meWithGarbageTokenReturnsUnauthorized() {
    HttpHeaders headers = new HttpHeaders();
    headers.setBearerAuth("not-a-real-token");

    ResponseEntity<Map> response =
        restTemplate.exchange("/api/auth/me", org.springframework.http.HttpMethod.GET, new HttpEntity<>(headers), Map.class);

    assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
  }

  private static String uniqueEmail() {
    return "user-" + java.util.UUID.randomUUID() + "@example.com";
  }
}
