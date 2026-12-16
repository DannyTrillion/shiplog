#!/usr/bin/env bash
# Deploy Shiplog (and the Shipbot example) to a Gno.land network.
#
#   ./deploy.sh <testnet|mainnet> <gnokey key name> <github repo url> [shiplog|shipbot]
#
# Example:
#   ./deploy.sh testnet mykey https://github.com/me/shiplog
#
# Code on chain can't be replaced. To publish a new version next to an old
# one, set PATH_SUFFIX, e.g. PATH_SUFFIX=/v2 deploys .../shiplog/v2.
#
# gnokey asks for the key's password. To run without a prompt, put the password
# in a file and set GNOKEY_PASSWORD_FILE=/path/to/file.
#
# The code lives under gno.land/r/demo/... for local development and tests.
# This script copies it to build/<network>/, rewrites the package paths to
# your address namespace (gno.land/r/<your g1 address>/...), and publishes it
# with gnokey. Deploy shiplog first: shipbot imports it, so on mainnet wait
# until shiplog shows "passed" on https://gpas.gno.land before deploying shipbot.
set -euo pipefail

NETWORK="${1:?network: testnet or mainnet}"
KEY="${2:?gnokey key name}"
REPO="${3:?GitHub repo URL, e.g. https://github.com/me/shiplog}"
WHAT="${4:-shiplog}"

case "$NETWORK" in
  testnet) CHAIN_ID="onyx-1";    REMOTE="https://rpc.onyx.testnets.gno.land:443"; WEB="https://onyx.testnets.gno.land"; GPAS="https://gpas.onyx.testnets.gno.land" ;;
  mainnet) CHAIN_ID="gnoland-1"; REMOTE="https://rpc.gno.land:443";               WEB="https://gno.land"; GPAS="https://gpas.gno.land" ;;
  *) echo "network must be testnet or mainnet" >&2; exit 1 ;;
esac

GNOKEY="${GNOKEY:-$(command -v gnokey || echo "$HOME/gno-tools/bin/gnokey")}"
GAS_FEE="${GAS_FEE:-1500000ugnot}"
GAS_WANTED="${GAS_WANTED:-150000000}"
SFX="${PATH_SUFFIX:-}"

ADDR="$("$GNOKEY" list | awk -v k="$KEY" '$2==k {for (i=1;i<=NF;i++) if ($i=="addr:") print $(i+1)}')"
if [[ -z "$ADDR" ]]; then
  echo "key '$KEY' not found in gnokey list" >&2
  exit 1
fi

ROOT="$(cd "$(dirname "$0")" && pwd)"
BUILD="$ROOT/build/$NETWORK"
rm -rf "${BUILD:?}"
mkdir -p "$BUILD"
cp -R "$ROOT/realm" "$BUILD/shiplog"
cp -R "$ROOT/shipbot" "$BUILD/shipbot"
rm -f "${BUILD:?}"/*/*_test.gno  # tests stay in the repo; no need to pay storage for them

# Rewrite package paths and the repo link.
for f in "$BUILD"/*/*.gno "$BUILD"/*/gnomod.toml; do
  sed -i.bak \
    -e "s#gno.land/r/demo/shiplog#gno.land/r/$ADDR/shiplog$SFX#g" \
    -e "s#gno.land/r/demo/shipbot#gno.land/r/$ADDR/shipbot$SFX#g" \
    -e "s#r/demo/shiplog#r/$ADDR/shiplog$SFX#g" \
    -e "s#https://github.com/REPLACE_ME/shiplog#$REPO#g" \
    "$f"
  rm -f "$f.bak"
done

# Make sure the rewritten code still compiles before spending anything.
GNO="${GNO:-$(command -v gno || echo "$HOME/gno-tools/bin/gno")}"
(cd "$BUILD/shiplog" && GNOROOT="${GNOROOT:-$HOME/gno-tools/src}" "$GNO" lint . >/dev/null)
echo "Build OK: $BUILD"
echo "Network:  $NETWORK ($CHAIN_ID)"
echo "Deployer: $KEY ($ADDR)"
echo "Repo:     $REPO"
echo

deploy() {
  local name="$1"
  local path="gno.land/r/$ADDR/$name$SFX"
  echo "==> Deploying $path"
  local args=(maketx addpkg
    -pkgpath "$path"
    -pkgdir "$BUILD/$name"
    -gas-fee "$GAS_FEE" -gas-wanted "$GAS_WANTED"
    -broadcast -chainid "$CHAIN_ID" -remote "$REMOTE")
  if [[ -n "${GNOKEY_PASSWORD_FILE:-}" ]]; then
    # Non-interactive: read the keystore password from a file.
    "$GNOKEY" "${args[@]}" -insecure-password-stdin "$KEY" < "$GNOKEY_PASSWORD_FILE"
  else
    "$GNOKEY" "${args[@]}" "$KEY"
  fi
  echo "    Page:   $WEB/r/$ADDR/$name$SFX"
  echo "    Status: $GPAS (search $path)"
  echo
}

case "$WHAT" in
  shiplog) deploy shiplog ;;
  shipbot) deploy shipbot ;;
  *) echo "what to deploy: shiplog or shipbot" >&2; exit 1 ;;
esac
