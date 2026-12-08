# Each service verifies JWTs independently

Every service that consumes the `Authorization: Bearer` JWT (auth-service, user-service, and any future service such as task-service, notification-service, websocket-service) verifies the token itself with the RS256 public key, exactly as user-service does today via NimbusJwtDecoder. No service trusts forwarded identity headers from another service or from the API gateway.

## Considered options

- **Option 2: per-service independent verification** (chosen): each service verifies the JWT signature, expiry, issuer, audience, and claims itself. Matches OWASP defense-in-depth — no single point of trust, no reliance on a trusted internal network, and services remain safe if called directly (bypassing the gateway). Config duplication is the cost.
- **Option 1: API gateway central verification** (rejected): gateway verifies once and forwards identity via internal headers. Simpler per service, but downstream services blindly trust headers; a compromised gateway or direct service call enables spoofing.
- **Option 3: hybrid** (rejected): gateway verifies plus task-service re-verifies. Added complexity for inconsistent posture across services.
- **Option 4: central introspection via auth-service** (rejected): online validation adds latency and couples every request to auth-service being up; breaks the stateless JWT benefit.
- **Option 5: service mesh** (rejected): overkill for a Docker Compose + Spring Boot stack with no Kubernetes.

## Consequences

- Each service that accepts JWTs needs its own copy of the public key and its own resource-server decoder config (Spring Security `NimbusJwtDecoder`).
- task-service, notification-service, and websocket-service currently have no security config; they must be added before they accept JWT-bearing requests.
- No single service can spoof identity for another; compromise of one service does not let it forge or bypass tokens for others.
