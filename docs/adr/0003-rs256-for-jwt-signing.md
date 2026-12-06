# RS256 for JWT signing

Access and refresh tokens are signed with RS256 (RSASSA-PKCS1-v1_5 using SHA-256). `auth-service` holds the RSA private key and signs tokens; `user-service` verifies with the corresponding public key.

We chose RS256 over HS256 so that `user-service` can verify tokens without possessing a key capable of forging them. With HS256, any service holding the shared secret can mint arbitrary tokens, including OWNER-level tokens; a compromise of any service compromises all. RS256 also eases future migration to a third-party identity provider (Auth0, Clerk, etc.), which typically exposes a JWKS endpoint with public keys.

The trade-off is operational complexity: an RSA key pair must be generated, the private key stored securely in `auth-service`, and the public key distributed to `user-service`. Key rotation requires coordination. This is hard to reverse because issued tokens embed the algorithm, and surprising because HS256 is simpler and was used by the legacy Hostaway system.

## Considered options

- **HS256 with a shared secret**: simpler setup, but any compromised service can forge tokens for all services, and migrating to a third-party IdP is awkward because they will not share a symmetric secret.
- **ES256 (ECDSA)**: smaller signatures and faster sign/verify, but less universally supported in Spring Security's OAuth2 resource server auto-configuration and fewer third-party IdPs default to it.

## Consequences

- `auth-service` configures `NimbusJwtEncoder` with the private key; `user-service` configures `NimbusJwtDecoder` with the public key.
- Rotating the signing key requires distributing the new public key to `user-service` and re-signing with the new private key in `auth-service`.
- Future migration to an external IdP requires only pointing `user-service` at the IdP's JWKS endpoint.
