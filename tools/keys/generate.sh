#!/usr/bin/env bash
set -euo pipefail

# Resolve project root from script location: tools/keys/generate.sh -> repo root
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TOOLS_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PROJECT_ROOT="$(cd "$TOOLS_DIR/.." && pwd)"

AUTH_KEYS_DIR="$PROJECT_ROOT/backend/auth-service/src/main/resources/keys"
USER_KEYS_DIR="$PROJECT_ROOT/backend/user-service/src/main/resources/keys"

PRIVATE_KEY="$AUTH_KEYS_DIR/jwt-private.pem"
PUBLIC_KEY="$USER_KEYS_DIR/jwt-public.pem"

TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

echo "Generating RS256 (2048-bit RSA) key pair..."

# Generate RSA private key in PKCS#8 PEM format ("BEGIN PRIVATE KEY")
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$TMP_DIR/jwt-private.pem"

# Derive the public key in PEM format ("BEGIN PUBLIC KEY")
openssl pkey -in "$TMP_DIR/jwt-private.pem" -pubout -out "$TMP_DIR/jwt-public.pem"

# Ensure destination directories exist
mkdir -p "$AUTH_KEYS_DIR" "$USER_KEYS_DIR"

# Copy keys to the classpath location each service expects
cp "$TMP_DIR/jwt-private.pem" "$PRIVATE_KEY"
cp "$TMP_DIR/jwt-public.pem" "$PUBLIC_KEY"

echo "Private key written to: $PRIVATE_KEY"
echo "Public key  written to: $PUBLIC_KEY"
echo "Key pair generated successfully."
