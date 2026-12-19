#!/usr/bin/env bash
# Render Nomad jobs for the staging VM, run the migration batch job, then
# deploy/update the API, worker and Traefik jobs and wait for HTTPS readiness.
# Runs inside the VM as the regular user; sudo is used only to read the Nomad
# management token and CA certificate. No secret values are printed.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

STAGE_DIR="${DICHO_STAGE_DIR:-$HOME/dicho-stage}"
JOBS_DIR="$STAGE_DIR/jobs"
NOMAD_BIN="${DICHO_NOMAD_BIN:-/opt/dicho/bin/nomad}"
export NOMAD_ADDR="${NOMAD_ADDR:-http://127.0.0.1:4646}"
NOMAD_TOKEN="$(sudo cat /etc/dicho/secrets/nomad-management.token)"
export NOMAD_TOKEN

log() { printf '[deploy_jobs] %s\n' "$*"; }
die() { printf '[deploy_jobs] ERROR: %s\n' "$*" >&2; exit 1; }

DICHO_UID="$(id -u dicho)"
DICHO_GID="$(id -g dicho)"

mkdir -p "$JOBS_DIR"
for name in migrate api worker traefik; do
  sed -e "s/__DICHO_UID__/${DICHO_UID}/g" -e "s/__DICHO_GID__/${DICHO_GID}/g" \
    "$DEPLOY_DIR/nomad/${name}.nomad.hcl" > "$JOBS_DIR/${name}.nomad.hcl"
  "$NOMAD_BIN" job validate "$JOBS_DIR/${name}.nomad.hcl" >/dev/null
done
log "job specs rendered to $JOBS_DIR"

submit() {
  "$NOMAD_BIN" job run -detach "$JOBS_DIR/$1.nomad.hcl" >/dev/null
}

wait_job_running() {
  python3 - "$NOMAD_ADDR" "$NOMAD_TOKEN" "$1" 90 <<'PY'
import json, sys, time, urllib.error, urllib.request

base, token, job = sys.argv[1:4]
deadline = time.time() + int(sys.argv[4]) if len(sys.argv) > 4 else time.time() + 90

def get(path):
    req = urllib.request.Request(base + path, headers={"X-Nomad-Token": token})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read() or b"null")

while time.time() < deadline:
    info = get(f"/v1/job/{job}")
    version = info.get("Version")
    allocs = get(f"/v1/job/{job}/allocations") or []
    latest = [a for a in allocs if a.get("JobVersion") == version]
    running = [a for a in latest if a.get("ClientStatus") == "running"]
    failed = [a for a in latest if a.get("ClientStatus") == "failed"]
    if running:
        print(f"[deploy_jobs] {job} v{version} running")
        raise SystemExit(0)
    if failed and not running:
        raise SystemExit(f"[deploy_jobs] ERROR: {job} v{version} failed to start")
    time.sleep(2)
raise SystemExit(f"[deploy_jobs] ERROR: {job} did not become running in time")
PY
}

submit migrate
python3 - "$NOMAD_ADDR" "$NOMAD_TOKEN" 120 <<'PY'
import json, sys, time, urllib.request

base, token, timeout = sys.argv[1], sys.argv[2], int(sys.argv[3])
deadline = time.time() + timeout

def get(path):
    req = urllib.request.Request(base + path, headers={"X-Nomad-Token": token})
    with urllib.request.urlopen(req, timeout=10) as r:
        return json.loads(r.read() or b"null")

# Give the scheduler a moment to accept the new batch version, then inspect
# only allocations belonging to that version.
time.sleep(2)
version = get("/v1/job/dicho-migrate").get("Version")
while time.time() < deadline:
    allocs = [
        a for a in (get("/v1/job/dicho-migrate/allocations") or [])
        if a.get("JobVersion") == version
    ]
    statuses = {a.get("ClientStatus") for a in allocs}
    if "failed" in statuses:
        raise SystemExit(f"[deploy_jobs] ERROR: migration v{version} failed")
    if "complete" in statuses:
        print(f"[deploy_jobs] migration v{version} complete")
        raise SystemExit(0)
    time.sleep(2)
raise SystemExit(f"[deploy_jobs] ERROR: migration v{version} did not complete in time")
PY

for job in api worker traefik; do
  submit "$job"
done
# Binaries are installed from the freshly built image into /opt/dicho/bin.
# Nomad does not replace allocations when the job spec is unchanged, so
# restart API and worker tasks in place to run the new binary.
for job in dicho-api dicho-worker; do
  "$NOMAD_BIN" job restart -no-color -on-error=fail "$job" >/dev/null
  log "$job restarted onto installed binary"
done
for job in dicho-api dicho-worker dicho-traefik; do
  wait_job_running "$job"
done

CA=/etc/dicho/traefik/ca.crt
ready=0
for _ in $(seq 1 60); do
  if curl -fsS -m 3 --cacert "$CA" \
      --resolve api.dicho.localhost:443:127.0.0.1 \
      https://api.dicho.localhost/readyz >/dev/null 2>&1; then
    ready=1
    break
  fi
  sleep 1
done
[ "$ready" -eq 1 ] || die "API did not become ready at https://api.dicho.localhost/readyz"
log "API ready over HTTPS"
