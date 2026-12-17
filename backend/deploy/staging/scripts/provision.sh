#!/usr/bin/env bash
# Provision the Dicho staging VM (Ubuntu 26.04 arm64, Lima rootless Docker).
# Runs inside the VM as root. Idempotent: keeps Consul data, tokens, TLS and KV.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPLOY_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"

BACKEND_DIR="${DICHO_BACKEND_DIR:-/home/phucnguyen204/dicho-stage/backend}"
GEMINI_KEY_FILE="${DICHO_GEMINI_KEY_FILE:-/home/phucnguyen204/dicho-stage/secrets/gemini.key}"
ROTATE_TLS=0

while [ $# -gt 0 ]; do
  case "$1" in
    --backend-dir) BACKEND_DIR="$2"; shift 2 ;;
    --gemini-key-file) GEMINI_KEY_FILE="$2"; shift 2 ;;
    --rotate-tls) ROTATE_TLS=1; shift ;;
    *) echo "unknown argument: $1" >&2; exit 2 ;;
  esac
done

if [ "$(id -u)" -ne 0 ]; then
  echo "provision.sh must run as root (use sudo)" >&2
  exit 1
fi
if [ ! -f "$BACKEND_DIR/.env" ] || [ ! -f "$BACKEND_DIR/.local/signing.key" ]; then
  echo "backend runtime files not found under $BACKEND_DIR" >&2
  exit 1
fi
if [ ! -f "$GEMINI_KEY_FILE" ]; then
  echo "Gemini key file not found: $GEMINI_KEY_FILE" >&2
  exit 1
fi

CONSUL_VERSION="2.1.1"
NOMAD_VERSION="2.1.1"
CONSUL_SHA256="9cd72f44d1bbaad083f84f2cb99fa96d00bc53bfc8a84c45b5b963a776a2ef56"
NOMAD_SHA256="ed7222af2f9b924262a8c4e053688ad9e7a7c82fa9485d6d147261072b3b8d50"

OWNER_UID="$(stat -c %u "$BACKEND_DIR")"
export DOCKER_HOST="unix:///run/user/${OWNER_UID}/docker.sock"
export PATH="/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"

log() { printf '[provision] %s\n' "$*"; }
die() { printf '[provision] ERROR: %s\n' "$*" >&2; exit 1; }

render() {
  python3 - "$1" "$2" "$3" "$4" <<'PY'
import sys
src, dst, needle, value = sys.argv[1:5]
with open(src, "r", encoding="utf-8") as f:
    text = f.read()
if needle not in text:
    raise SystemExit(f"placeholder {needle} missing in {src}")
with open(dst, "w", encoding="utf-8") as f:
    f.write(text.replace(needle, value))
PY
}

ensure_user() {
  if ! id dicho >/dev/null 2>&1; then
    useradd --system --no-create-home --home-dir /var/lib/dicho --shell /usr/sbin/nologin dicho
  fi
  DICHO_UID="$(id -u dicho)"
  DICHO_GID="$(id -g dicho)"
  log "service account dicho uid=${DICHO_UID} gid=${DICHO_GID}"
}

download_binary() {
  name="$1" version="$2" sha="$3" dest="$4"
  if [ -x "$dest" ]; then
    installed="$("$dest" version 2>/dev/null | head -1 || true)"
    case "$installed" in
      *"v${version}"*) log "$name v${version} already installed"; return ;;
    esac
  fi
  tmp="$(mktemp -d)"
  url="https://releases.hashicorp.com/${name}/${version}/${name}_${version}_linux_arm64.zip"
  log "downloading ${name} v${version}"
  curl -fsSL "$url" -o "$tmp/$name.zip"
  printf '%s  %s\n' "$sha" "$tmp/$name.zip" | sha256sum -c - >/dev/null
  python3 - "$tmp/$name.zip" "$tmp" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    z.extractall(sys.argv[2])
PY
  install -m 0755 "$tmp/$name" "$dest"
  rm -rf "$tmp"
  log "$name installed at $dest"
}

extract_image_binary() {
  image="$1" src="$2" dest="$3"
  cid="$(docker create "$image")"
  if ! docker cp "$cid:$src" "$dest.tmp" >/dev/null; then
    docker rm "$cid" >/dev/null 2>&1 || true
    die "cannot extract $src from $image"
  fi
  docker rm "$cid" >/dev/null 2>&1 || true
  chmod 0755 "$dest.tmp"
  mv -f "$dest.tmp" "$dest"
  log "installed $dest from $image"
}

wait_http() {
  url="$1" label="$2" attempts="${3:-60}"
  for _ in $(seq 1 "$attempts"); do
    if curl -fsS -m 2 "$url" >/dev/null 2>&1; then
      return 0
    fi
    sleep 1
  done
  die "timed out waiting for $label ($url)"
}

setup_dirs() {
  install -d -m 0755 /opt/dicho/bin /etc/dicho /etc/dicho/traefik
  install -d -m 0700 /etc/dicho/secrets
  install -d -m 0700 -o dicho -g dicho /var/lib/dicho /var/lib/dicho/consul
  install -d -m 0755 /var/lib/dicho
  chown dicho:dicho /var/lib/dicho
  install -d -m 0700 -o root -g root /var/lib/dicho/nomad
  # raw_exec tasks run as `dicho` and must traverse to their per-allocation
  # directories under /var/lib/dicho/nomad/alloc. Only the top directory gets
  # o+x; Nomad's own server/client subdirectories stay 0700.
  chmod 0711 /var/lib/dicho/nomad
}

install_binaries() {
  download_binary consul "$CONSUL_VERSION" "$CONSUL_SHA256" /opt/dicho/bin/consul
  download_binary nomad "$NOMAD_VERSION" "$NOMAD_SHA256" /opt/dicho/bin/nomad
  command -v docker >/dev/null || die "docker CLI not found"
  docker info >/dev/null 2>&1 || die "rootless Docker is not reachable at $DOCKER_HOST"
  extract_image_binary dicho-backend:local /usr/local/bin/dicho /opt/dicho/bin/dicho
  extract_image_binary dicho-backend:local /usr/local/bin/dicho-migrate /opt/dicho/bin/dicho-migrate
  extract_image_binary traefik:v3.6 /usr/local/bin/traefik /opt/dicho/bin/traefik
}

ensure_consul_token() {
  token_file=/etc/dicho/secrets/consul-master.token
  if [ ! -s "$token_file" ]; then
    python3 -c 'import uuid; print(uuid.uuid4())' > "$token_file"
    chmod 0600 "$token_file"
  fi
  CONSUL_MASTER_TOKEN="$(tr -d '\n' < "$token_file")"
}

install_services() {
  install -m 0644 "$DEPLOY_DIR/systemd/consul.service" /etc/systemd/system/consul.service
  install -m 0644 "$DEPLOY_DIR/systemd/nomad.service" /etc/systemd/system/nomad.service
  systemctl daemon-reload
}

start_consul() {
  render "$DEPLOY_DIR/consul.hcl.in" /etc/dicho/consul.hcl "__CONSUL_MASTER_TOKEN__" "$CONSUL_MASTER_TOKEN"
  chown root:dicho /etc/dicho/consul.hcl
  chmod 0640 /etc/dicho/consul.hcl
  /opt/dicho/bin/consul validate /etc/dicho/consul.hcl >/dev/null
  systemctl enable consul >/dev/null 2>&1 || true
  systemctl restart consul
  for _ in $(seq 1 60); do
    if [ "$(curl -fsS -m 2 -H "X-Consul-Token: $CONSUL_MASTER_TOKEN" http://127.0.0.1:8500/v1/status/leader 2>/dev/null | tr -d '"')" != "" ]; then
      log "consul leader elected"
      return 0
    fi
    sleep 1
  done
  journalctl -u consul -n 30 --no-pager >&2 || true
  die "consul did not elect a leader"
}

start_nomad() {
  NOMAD_CONSUL_TOKEN="$(tr -d '\n' < /etc/dicho/secrets/consul-nomad.token)"
  render "$DEPLOY_DIR/nomad.hcl.in" /etc/dicho/nomad.hcl "__NOMAD_CONSUL_TOKEN__" "$NOMAD_CONSUL_TOKEN"
  chown root:root /etc/dicho/nomad.hcl
  chmod 0600 /etc/dicho/nomad.hcl
  /opt/dicho/bin/nomad config validate /etc/dicho/nomad.hcl >/dev/null
  systemctl enable nomad >/dev/null 2>&1 || true
  systemctl restart nomad
  wait_http "http://127.0.0.1:4646/v1/status/leader" "nomad leader" 60
  for _ in $(seq 1 60); do
    leader="$(curl -fsS -m 2 "http://127.0.0.1:4646/v1/status/leader" 2>/dev/null | tr -d '"' || true)"
    if [ -n "$leader" ]; then
      log "nomad leader ready: $leader"
      return 0
    fi
    sleep 1
  done
  journalctl -u nomad -n 40 --no-pager >&2 || true
  die "nomad did not become ready"
}

bootstrap_nomad_acl() {
  python3 - <<'PY'
import json, os, urllib.error, urllib.request

BASE = "http://127.0.0.1:4646"
TOKEN_FILE = "/etc/dicho/secrets/nomad-management.token"

def call(method, path, token=None, body=None):
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Content-Type": "application/json"} if body is not None else {}
    if token:
        headers["X-Nomad-Token"] = token
    req = urllib.request.Request(BASE + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            raw = resp.read()
            return resp.status, (json.loads(raw) if raw else None)
    except urllib.error.HTTPError as err:
        raw = err.read()
        try:
            parsed = json.loads(raw) if raw else None
        except ValueError:
            parsed = raw.decode(errors="replace")
        return err.code, parsed

token = None
if os.path.exists(TOKEN_FILE):
    with open(TOKEN_FILE, "r", encoding="utf-8") as f:
        token = f.read().strip()
    status, _ = call("GET", "/v1/jobs?per_page=1", token)
    if status != 200:
        token = None

if not token:
    status, payload = call("POST", "/v1/acl/bootstrap")
    if status != 200 or not isinstance(payload, dict) or not payload.get("SecretID"):
        raise SystemExit(f"Nomad ACL bootstrap failed: HTTP {status} {str(payload)[:200]}")
    token = payload["SecretID"]
    tmp = TOKEN_FILE + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(token + "\n")
    os.chmod(tmp, 0o600)
    os.replace(tmp, TOKEN_FILE)
    print("nomad ACL bootstrapped")
else:
    print("nomad ACL already bootstrapped")
PY
}

main() {
  log "deploy dir: $DEPLOY_DIR"
  ensure_user
  setup_dirs
  install_binaries
  install_services
  ensure_consul_token
  start_consul

  seed_args=(--backend-dir "$BACKEND_DIR" --gemini-key-file "$GEMINI_KEY_FILE")
  if [ "$ROTATE_TLS" -eq 1 ]; then seed_args+=(--rotate-tls); fi
  python3 "$DEPLOY_DIR/scripts/seed_consul.py" "${seed_args[@]}"

  start_nomad
  bootstrap_nomad_acl

  # The legacy Compose app container must not run alongside Nomad tasks.
  app_containers="$(docker ps -aq \
    --filter "label=com.docker.compose.project=dicho-stage" \
    --filter "label=com.docker.compose.service=app" 2>/dev/null || true)"
  if [ -n "$app_containers" ]; then
    # shellcheck disable=SC2086
    docker rm -f $app_containers >/dev/null 2>&1 || true
  fi
  log "provision complete"
}

main
