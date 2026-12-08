#!/usr/bin/env bash
set -euo pipefail

# Resolve project root from script location: backend/tools/generate-keys.sh -> repo root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"

AUTH_KEYS_DIR="$PROJECT_ROOT/backend/auth-service/src/main/resources/keys"
# auth-service verifies tokens too (jwtDecoder bean), so it needs the public key alongside the private key.
PUBLIC_KEY_SERVICES=(
  auth-service
  user-service
  task-service
  notification-service
  websocket-service
)

PRIVATE_KEY="$AUTH_KEYS_DIR/jwt-private.pem"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Generating RS256 (2048-bit RSA) key pair..."

# Generate RSA private key in PKCS#8 PEM format ("BEGIN PRIVATE KEY")
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$TMP_DIR/jwt-private.pem"

# Derive the public key in PEM format ("BEGIN PUBLIC KEY")
openssl pkey -in "$TMP_DIR/jwt-private.pem" -pubout -out "$TMP_DIR/jwt-public.pem"

# Ensure destination directories exist
mkdir -p "$AUTH_KEYS_DIR"
for service in "${PUBLIC_KEY_SERVICES[@]}"; do
  mkdir -p "$PROJECT_ROOT/backend/$service/src/main/resources/keys"
done

# Copy the private key to auth-service (signing side only)
cp "$TMP_DIR/jwt-private.pem" "$PRIVATE_KEY"

# Copy the public key to every child service that verifies JWTs
for service in "${PUBLIC_KEY_SERVICES[@]}"; do
  PUBLIC_KEY="$PROJECT_ROOT/backend/$service/src/main/resources/keys/jwt-public.pem"
  cp "$TMP_DIR/jwt-public.pem" "$PUBLIC_KEY"
  echo "✅ Public key written to $PUBLIC_KEY"
done

echo "🔒 Private key written to $PRIVATE_KEY"
echo "🎉 Key pair generated successfully."
