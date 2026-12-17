job "dicho-traefik" {
  datacenters = ["dc1"]
  type        = "system"
  priority    = 70

  group "ingress" {
    network {
      mode = "host"
      port "web" {
        static = 80
      }
      port "websecure" {
        static = 443
      }
      port "metrics" {
        static = 8082
      }
    }

    task "traefik" {
      driver = "raw_exec"
      user   = "dicho"

      config {
        command = "/opt/dicho/bin/traefik"
        args    = ["--configfile=${NOMAD_TASK_DIR}/traefik.yml"]
      }

      template {
        data        = "{{ key \"dicho/tls/server_cert\" }}"
        destination = "local/certs/server.crt"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data        = "{{ key \"dicho/tls/server_key\" }}"
        destination = "local/certs/server.key"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data = <<EOF
global:
  checkNewVersion: false
  sendAnonymousUsage: false
api:
  dashboard: true
entryPoints:
  web:
    address: "127.0.0.1:80"
    http:
      redirections:
        entryPoint:
          to: websecure
          scheme: https
          permanent: true
  websecure:
    address: "127.0.0.1:443"
  metrics:
    address: "127.0.0.1:8082"
metrics:
  prometheus:
    addEntryPointsLabels: true
    addRoutersLabels: true
    addServicesLabels: true
    entryPoint: metrics
providers:
  consulCatalog:
    exposedByDefault: false
    refreshInterval: 10s
    endpoint:
      address: "http://127.0.0.1:8500"
      token: "{{ key "dicho/consul/traefik_token" }}"
  file:
    filename: "{{ env "NOMAD_TASK_DIR" }}/dynamic.yml"
    watch: true
log:
  level: INFO
  format: json
accessLog:
  format: json
  bufferingSize: 100
  fields:
    defaultMode: keep
    headers:
      defaultMode: drop
      names:
        User-Agent: keep
        X-Request-Id: keep
EOF
        destination = "local/traefik.yml"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data = <<EOF
http:
  middlewares:
    security-headers:
      headers:
        stsSeconds: 31536000
        stsIncludeSubdomains: true
        stsPreload: true
        forceSTSHeader: true
        contentTypeNosniff: true
        frameDeny: true
        browserXssFilter: true
        referrerPolicy: "strict-origin-when-cross-origin"
        permissionsPolicy: "camera=(), microphone=(), geolocation=(), payment=()"
        customResponseHeaders:
          X-Robots-Tag: "noindex, nofollow"
    dashboard-auth:
      basicAuth:
        users:
          - '{{ key "dicho/traefik/dashboard_users" }}'
    rate-limit-api:
      rateLimit:
        average: 60
        burst: 120
        period: 1s
    compress:
      compress: {}
  routers:
    traefik-dashboard:
      rule: "Host(`traefik.dicho.localhost`)"
      entryPoints: ["websecure"]
      service: "api@internal"
      middlewares: ["dashboard-auth@file", "security-headers@file"]
      tls: {}
    consul-ui:
      rule: "Host(`consul.dicho.localhost`)"
      entryPoints: ["websecure"]
      service: "consul-ui"
      middlewares: ["dashboard-auth@file", "security-headers@file"]
      tls: {}
    mailpit-ui:
      rule: "Host(`mail.dicho.localhost`)"
      entryPoints: ["websecure"]
      service: "mailpit-ui"
      middlewares: ["dashboard-auth@file", "security-headers@file"]
      tls: {}
    files-s3:
      rule: "Host(`files.dicho.localhost`)"
      entryPoints: ["websecure"]
      service: "s3-public"
      middlewares: ["security-headers@file"]
      tls: {}
  services:
    consul-ui:
      loadBalancer:
        servers:
          - url: "http://127.0.0.1:8500"
    mailpit-ui:
      loadBalancer:
        servers:
          - url: "http://127.0.0.1:58125"
    s3-public:
      loadBalancer:
        servers:
          - url: "http://127.0.0.1:59100"
tls:
  certificates:
    - certFile: "{{ env "NOMAD_TASK_DIR" }}/certs/server.crt"
      keyFile: "{{ env "NOMAD_TASK_DIR" }}/certs/server.key"
  stores:
    default:
      defaultCertificate:
        certFile: "{{ env "NOMAD_TASK_DIR" }}/certs/server.crt"
        keyFile: "{{ env "NOMAD_TASK_DIR" }}/certs/server.key"
  options:
    default:
      minVersion: "VersionTLS12"
      sniStrict: true
      alpnProtocols: ["h2", "http/1.1"]
      cipherSuites:
        - TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256
        - TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384
        - TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256
        - TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384
        - TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256
        - TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256
EOF
        destination = "local/dynamic.yml"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      resources {
        cpu    = 300
        memory = 128
      }
    }
  }
}
