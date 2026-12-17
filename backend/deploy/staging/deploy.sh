#!/usr/bin/env bash
# Host-side entrypoint for the staging VM: sync deploy/ into the Lima VM,
# provision Consul/Nomad/Traefik, deploy Nomad jobs, export the CA certificate
# and (optionally) trust it in booted iOS simulators.
#
# Usage: backend/deploy/staging/deploy.sh [--no-trust-simulators] [--rotate-tls]
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VM="${DICHO_VM:-dicho-stage}"
TRUST_SIMULATORS=1
ROTATE_TLS=0

while [ $# -gt 0 ]; do
  case "$1" in
    --no-trust-simulators) TRUST_SIMULATORS=0; shift ;;
    --rotate-tls) ROTATE_TLS=1; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

command -v limactl >/dev/null || { echo "limactl not found" >&2; exit 1; }
limactl shell "$VM" -- true >/dev/null 2>&1 || {
  echo "Lima VM '$VM' is not running" >&2
  exit 1
}

VM_HOME="$(limactl shell "$VM" -- bash -lc 'printf %s "$HOME"')"
CA_FILE="${DICHO_CA_FILE:-$HOME/.local/share/dicho-dev/vm-stage/dicho-ca.crt}"

log() { printf '[deploy] %s\n' "$*"; }

log "syncing deploy directory to $VM:$VM_HOME/dicho-stage/deploy"
COPYFILE_DISABLE=1 tar -cf - --exclude '._*' --exclude '.DS_Store' -C "$SCRIPT_DIR" . \
  | limactl shell "$VM" -- bash -lc 'rm -rf "$HOME/dicho-stage/deploy" && mkdir -p "$HOME/dicho-stage/deploy" && tar -xf - -C "$HOME/dicho-stage/deploy"'

for required in backend/.env backend/.local/signing.key secrets/gemini.key; do
  if ! limactl shell "$VM" -- test -f "$VM_HOME/dicho-stage/$required"; then
    echo "missing VM runtime file: $VM_HOME/dicho-stage/$required" >&2
    exit 1
  fi
done

provision_args=""
if [ "$ROTATE_TLS" -eq 1 ]; then
  provision_args="--rotate-tls"
fi
log "provisioning Consul/Nomad and seeding Consul KV"
limactl shell "$VM" -- bash -lc "sudo bash \"\$HOME/dicho-stage/deploy/scripts/provision.sh\" --backend-dir \"\$HOME/dicho-stage/backend\" --gemini-key-file \"\$HOME/dicho-stage/secrets/gemini.key\" $provision_args"

log "deploying migrations and Nomad jobs"
limactl shell "$VM" -- bash -lc 'bash "$HOME/dicho-stage/deploy/scripts/deploy_jobs.sh"'

mkdir -p "$(dirname "$CA_FILE")"
limactl shell "$VM" -- sudo cat /etc/dicho/traefik/ca.crt > "$CA_FILE.tmp"
mv "$CA_FILE.tmp" "$CA_FILE"
chmod 0644 "$CA_FILE"
log "CA certificate exported to $CA_FILE"

if [ "$TRUST_SIMULATORS" -eq 1 ] && command -v xcrun >/dev/null 2>&1; then
  while IFS= read -r udid; do
    [ -n "$udid" ] || continue
    xcrun simctl keychain "$udid" add-root-cert "$CA_FILE" >/dev/null 2>&1 || true
    log "CA trusted in simulator $udid"
  done < <(xcrun simctl list devices booted -j 2>/dev/null | python3 -c 'import json,sys
try:
    data=json.load(sys.stdin).get("devices",{})
except Exception:
    raise SystemExit(0)
for runtime, devices in data.items():
    if "SimRuntime.iOS-" not in runtime:
        continue
    for d in devices:
        if d.get("state") == "Booted" and d.get("udid"):
            print(d["udid"])' 2>/dev/null || true)
fi

log "checking https://api.dicho.localhost/readyz from host"
curl -fsS -m 10 --cacert "$CA_FILE" https://api.dicho.localhost/readyz
echo
log "done"
