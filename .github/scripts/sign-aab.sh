#!/usr/bin/env bash
# Signs an app bundle with the upload key: sign-aab.sh <in.aab> <out.aab>
# KEYSTORE_BASE64 and KEYSTORE_PASSWORD come from the environment. The key in
# the keystore is called "dicy" and has the keystore's password.
set -euo pipefail

IN=$1
OUT=$2
: "${KEYSTORE_BASE64:?the upload keystore is missing}" "${KEYSTORE_PASSWORD:?the keystore password is missing}"

KEYSTORE=$(mktemp)
trap 'rm -f "$KEYSTORE"' EXIT
printf '%s' "$KEYSTORE_BASE64" | base64 --decode > "$KEYSTORE"

cp "$IN" "$OUT"
# The build signed it with the public debug key: take that signature away.
zip -q -d "$OUT" 'META-INF/*.SF' 'META-INF/*.RSA' 'META-INF/*.DSA' 'META-INF/*.EC' 'META-INF/MANIFEST.MF'
# jarsigner explains a wrong password or key name on stdout: show it then.
LOG=$(jarsigner -keystore "$KEYSTORE" -storepass:env KEYSTORE_PASSWORD -keypass:env KEYSTORE_PASSWORD \
  -sigalg SHA256withRSA -digestalg SHA-256 "$OUT" dicy 2>&1) || { echo "::error::signing failed"; echo "$LOG"; exit 1; }

RESULT=$(jarsigner -verify -verbose -certs "$OUT")
grep -q '^jar verified' <<< "$RESULT" || { echo "::error::the signature is not valid"; exit 1; }
if grep -q 'CN=Android Debug' <<< "$RESULT"; then
  echo "::error::still signed with the debug key"
  exit 1
fi
echo "Signed with:"
keytool -printcert -jarfile "$OUT" | grep -E 'Owner:|SHA256:'
