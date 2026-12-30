#!/usr/bin/env bash

set -euo pipefail

script_dir="$(dirname "${BASH_SOURCE[0]}")"

# Generate a key pair for JWT signing.
openssl genpkey \
    -algorithm ML-DSA-65 \
    -out "${script_dir}/jwt-private-key.pem"
openssl pkey \
    -in "${script_dir}/jwt-private-key.pem" \
    -out "${script_dir}/jwt-public-key.pem" \
    -pubout
chmod 600 "${script_dir}/jwt-private-key.pem"
