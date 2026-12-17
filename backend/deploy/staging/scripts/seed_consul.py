#!/usr/bin/env python3
"""Seed Consul ACLs, TLS material and Dicho staging KV entries.

Runs on the staging VM as root after Consul is listening on 127.0.0.1:8500.
Secret values are written to Consul KV and never printed. Keep this file free
of literal credentials: everything comes from files or development defaults.
"""

import argparse
import json
import os
import secrets
import subprocess
import tempfile
import urllib.error
import urllib.request
import uuid

CONSUL = os.environ.get("CONSUL_HTTP_ADDR", "http://127.0.0.1:8500").rstrip("/")

NOMAD_AGENT_RULES = """\
node_prefix "" {
  policy = "read"
}
service_prefix "" {
  policy = "write"
}
key_prefix "dicho/" {
  policy = "read"
}
agent_prefix "" {
  policy = "read"
}
"""

TRAEFIK_RULES = """\
node_prefix "" {
  policy = "read"
}
service_prefix "" {
  policy = "read"
}
"""


def http(method, path, token, body=None, raw=False, expect=None):
    data = None
    headers = {"X-Consul-Token": token}
    if body is not None:
        if isinstance(body, (bytes, bytearray)):
            data = bytes(body)
        elif isinstance(body, str):
            data = body.encode()
        else:
            data = json.dumps(body).encode()
            headers["Content-Type"] = "application/json"
    req = urllib.request.Request(CONSUL + path, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = resp.read()
            status = resp.status
    except urllib.error.HTTPError as err:
        payload = err.read()
        status = err.code
    if expect is not None and status != expect:
        raise RuntimeError(f"Consul {method} {path} returned HTTP {status}: {payload[:200]!r}")
    if raw:
        return status, payload
    if not payload:
        return status, None
    try:
        return status, json.loads(payload)
    except ValueError:
        return status, payload


def read_token(path):
    with open(path, "r", encoding="utf-8") as f:
        return f.read().strip()


def write_private(path, value, mode=0o600):
    os.makedirs(os.path.dirname(path), mode=0o700, exist_ok=True)
    tmp = path + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(value if isinstance(value, str) else value.decode())
    os.chmod(tmp, mode)
    os.replace(tmp, path)


def upsert_policy(master, name, description, rules):
    status, existing = http("GET", f"/v1/acl/policy/name/{name}", master)
    body = {"Name": name, "Description": description, "Rules": rules}
    if status == 200:
        http("PUT", f"/v1/acl/policy/{existing['ID']}", master, body, expect=200)
    else:
        http("PUT", "/v1/acl/policy", master, body, expect=200)
    print(f"consul policy ok: {name}")


def ensure_token(master, secrets_dir, label, description, policy):
    token_file = os.path.join(secrets_dir, f"consul-{label}.token")
    accessor_file = os.path.join(secrets_dir, f"consul-{label}.accessor")
    if os.path.exists(token_file) and os.path.exists(accessor_file):
        secret = read_token(token_file)
        accessor = read_token(accessor_file)
    else:
        accessor = str(uuid.uuid4())
        secret = str(uuid.uuid4())
        write_private(accessor_file, accessor + "\n")
        write_private(token_file, secret + "\n")

    create_body = {
        "AccessorID": accessor,
        "SecretID": secret,
        "Description": description,
        "Policies": [{"Name": policy}],
    }
    status, payload = http("PUT", "/v1/acl/token", master, create_body)
    if status != 200:
        update_body = {"Description": description, "Policies": [{"Name": policy}]}
        status, payload = http("PUT", f"/v1/acl/token/{accessor}", master, update_body)
    if status != 200:
        # Token creation may not accept caller-supplied IDs on every Consul
        # version. Let Consul generate both IDs and persist them.
        status, created = http(
            "PUT",
            "/v1/acl/token",
            master,
            {"Description": description, "Policies": [{"Name": policy}]},
        )
        if status != 200:
            raise RuntimeError(f"cannot create Consul token {label}: HTTP {status} {payload!r}")
        accessor = created["AccessorID"]
        secret = created["SecretID"]
        write_private(accessor_file, accessor + "\n")
        write_private(token_file, secret + "\n")

    status, self_info = http("GET", "/v1/acl/token/self", secret)
    if status != 200:
        raise RuntimeError(f"Consul token {label} failed self lookup: HTTP {status}")
    print(f"consul token ok: {label}")
    return secret


def kv_put(master, key, value):
    if isinstance(value, str):
        value = value.encode()
    http("PUT", f"/v1/kv/{key}", master, value, expect=200)


def kv_get(master, key):
    status, payload = http("GET", f"/v1/kv/{key}?raw", master, raw=True)
    if status == 200:
        return payload
    if status == 404:
        return None
    raise RuntimeError(f"Consul KV GET {key} returned HTTP {status}")


def parse_env_file(path):
    values = {}
    if not os.path.exists(path):
        return values
    with open(path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            value = value.strip()
            if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
                value = value[1:-1]
            values[key.strip()] = value
    return values


def generate_tls():
    tmp = tempfile.mkdtemp(prefix="dicho-tls-")
    key = os.path.join(tmp, "server.key")
    csr = os.path.join(tmp, "server.csr")
    cert = os.path.join(tmp, "server.crt")
    ca_key = os.path.join(tmp, "ca.key")
    ca_cert = os.path.join(tmp, "ca.crt")
    ext = os.path.join(tmp, "server.ext")
    with open(ext, "w", encoding="utf-8") as f:
        f.write(
            "basicConstraints=critical,CA:FALSE\n"
            "keyUsage=critical,digitalSignature\n"
            "extendedKeyUsage=serverAuth\n"
            "subjectAltName=DNS:dicho.localhost,DNS:*.dicho.localhost,IP:127.0.0.1\n"
        )
    subprocess.run(
        [
            "openssl", "req", "-x509", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256",
            "-nodes", "-keyout", ca_key, "-out", ca_cert, "-days", "3650", "-sha256",
            "-subj", "/CN=Dicho Staging Root CA/O=Dicho",
            "-addext", "basicConstraints=critical,CA:TRUE",
            "-addext", "keyUsage=critical,keyCertSign,cRLSign",
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            "openssl", "req", "-newkey", "ec", "-pkeyopt", "ec_paramgen_curve:P-256",
            "-nodes", "-keyout", key, "-out", csr, "-subj", "/CN=dicho.localhost/O=Dicho",
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    subprocess.run(
        [
            "openssl", "x509", "-req", "-in", csr, "-CA", ca_cert, "-CAkey", ca_key,
            "-CAcreateserial", "-out", cert, "-days", "825", "-sha256", "-extfile", ext,
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    def read(path):
        with open(path, "rb") as f:
            return f.read()

    result = {"ca": read(ca_cert), "cert": read(cert), "key": read(key)}
    for name in os.listdir(tmp):
        os.unlink(os.path.join(tmp, name))
    os.rmdir(tmp)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--master-token-file", default="/etc/dicho/secrets/consul-master.token")
    parser.add_argument("--secrets-dir", default="/etc/dicho/secrets")
    parser.add_argument("--backend-dir", required=True)
    parser.add_argument("--gemini-key-file", required=True)
    parser.add_argument("--rotate-tls", action="store_true")
    args = parser.parse_args()

    master = read_token(args.master_token_file)
    status, _ = http("GET", "/v1/status/leader", master)
    if status != 200:
        raise RuntimeError("Consul is not ready")

    upsert_policy(master, "dicho-nomad-agent", "Nomad agent service registration and KV template reads", NOMAD_AGENT_RULES)
    upsert_policy(master, "dicho-traefik-catalog", "Traefik Consul Catalog discovery", TRAEFIK_RULES)

    nomad_token = ensure_token(master, args.secrets_dir, "nomad", "Nomad agent", "dicho-nomad-agent")
    traefik_token = ensure_token(master, args.secrets_dir, "traefik", "Traefik Consul Catalog", "dicho-traefik-catalog")
    kv_put(master, "dicho/consul/traefik_token", traefik_token + "\n")

    ca_present = all(kv_get(master, f"dicho/tls/{k}") for k in ("ca_cert", "server_cert", "server_key"))
    if args.rotate_tls or not ca_present:
        material = generate_tls()
        kv_put(master, "dicho/tls/ca_cert", material["ca"])
        kv_put(master, "dicho/tls/server_cert", material["cert"])
        kv_put(master, "dicho/tls/server_key", material["key"])
        print("tls material generated")
    else:
        print("tls material present")
    ca_pem = kv_get(master, "dicho/tls/ca_cert")
    os.makedirs("/etc/dicho/traefik", mode=0o755, exist_ok=True)
    with open("/etc/dicho/traefik/ca.crt", "wb") as f:
        f.write(ca_pem)
    os.chmod("/etc/dicho/traefik/ca.crt", 0o644)

    password_file = os.path.join(args.secrets_dir, "traefik-dashboard.password")
    if os.path.exists(password_file):
        password = read_token(password_file)
    else:
        password = secrets.token_urlsafe(18)
        write_private(password_file, password + "\n")
    hashed = subprocess.run(
        ["openssl", "passwd", "-apr1", "-stdin"],
        input=(password + "\n").encode(),
        check=True,
        capture_output=True,
    ).stdout.decode().strip()
    kv_put(master, "dicho/traefik/dashboard_users", f"admin:{hashed}")

    env = parse_env_file(os.path.join(args.backend_dir, ".env"))
    pg_port = env.get("POSTGRES_PORT", "55532")
    redis_port = env.get("REDIS_PORT", "56479")
    kv_put(master, "dicho/runtime/database_url", f"postgres://dicho:dicho-local-test@127.0.0.1:{pg_port}/dicho_test?sslmode=disable")
    kv_put(master, "dicho/runtime/redis_url", f"redis://127.0.0.1:{redis_port}/0")
    kv_put(master, "dicho/runtime/s3_access_key", "dicho-test")
    kv_put(master, "dicho/runtime/s3_secret_key", "dicho-local-storage-test")

    for key, name in (("signing_key", "signing.key"), ("queue_key", "queue.key")):
        path = os.path.join(args.backend_dir, ".local", name)
        if not os.path.isfile(path):
            raise RuntimeError(f"missing runtime key file: {path}")
        with open(path, "rb") as f:
            value = f.read().strip()
        if not value:
            raise RuntimeError(f"empty runtime key file: {path}")
        kv_put(master, f"dicho/runtime/{key}", value)

    with open(args.gemini_key_file, "r", encoding="utf-8") as f:
        gemini = f.read().strip()
    if not gemini:
        raise RuntimeError("empty Gemini API key file")
    kv_put(master, "dicho/runtime/gemini_api_key", gemini + "\n")

    print("consul kv seeded: dicho/runtime/*, dicho/tls/*, dicho/traefik/*, dicho/consul/*")


if __name__ == "__main__":
    main()
