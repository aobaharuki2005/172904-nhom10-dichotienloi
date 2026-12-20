job "dicho-api" {
  datacenters = ["dc1"]
  type        = "service"
  priority    = 50

  update {
    max_parallel      = 1
    min_healthy_time  = "10s"
    healthy_deadline  = "2m"
    progress_deadline = "5m"
    auto_revert       = true
  }

  group "api" {
    count = 1

    network {
      mode = "host"
      port "http" {
        static = 18080
      }
      port "ops" {
        static = 18081
      }
    }

    task "api" {
      driver = "raw_exec"
      user   = "dicho"

      config {
        command = "/opt/dicho/bin/dicho"
      }

      env {
        APP_ENV             = "development"
        AUTO_MIGRATE        = "false"
        MODE                = "api"
        LISTEN_ADDR         = "127.0.0.1:18080"
        OPS_LISTEN_ADDR     = "127.0.0.1:18081"
        S3_ENDPOINT         = "http://127.0.0.1:59100"
        S3_PUBLIC_ENDPOINT  = "https://files.dicho.localhost"
        S3_REGION           = "us-east-1"
        MEDIA_BUCKET        = "media"
        EXPORT_BUCKET       = "exports"
        INVITE_BASE_URL     = "https://dicho.localhost"
        AI_PROVIDER         = "gemini"
        GEMINI_MODEL        = "gemini-3.1-flash-lite"
        TRUSTED_PROXIES     = "127.0.0.1/32"
        MIN_APP_VERSION     = "1.0.0"
        SIGNING_KEY_FILE    = "${NOMAD_TASK_DIR}/secrets/signing.key"
        QUEUE_KEY_FILE      = "${NOMAD_TASK_DIR}/secrets/queue.key"
        GEMINI_API_KEY_FILE = "${NOMAD_TASK_DIR}/secrets/gemini.key"
      }

      template {
        data = <<EOF
DATABASE_URL={{ key "dicho/runtime/database_url" }}
REDIS_URL={{ key "dicho/runtime/redis_url" }}
S3_ACCESS_KEY={{ key "dicho/runtime/s3_access_key" }}
S3_SECRET_KEY={{ key "dicho/runtime/s3_secret_key" }}
SMTP_ADDR={{ keyOrDefault "dicho/runtime/smtp_addr" "127.0.0.1:51125" | toJSON }}
SMTP_FROM={{ keyOrDefault "dicho/runtime/smtp_from" "sender@example.test" | toJSON }}
SMTP_USER={{ keyOrDefault "dicho/runtime/smtp_user" "" | toJSON }}
SMTP_PASSWORD={{ keyOrDefault "dicho/runtime/smtp_password" "" | toJSON }}
EOF
        destination = "local/secrets/runtime.env"
        env         = true
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data        = "{{ key \"dicho/runtime/signing_key\" }}"
        destination = "local/secrets/signing.key"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data        = "{{ key \"dicho/runtime/queue_key\" }}"
        destination = "local/secrets/queue.key"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      template {
        data        = "{{ key \"dicho/runtime/gemini_api_key\" }}"
        destination = "local/secrets/gemini.key"
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      service {
        name     = "dicho-api"
        provider = "consul"
        port     = "http"
        address  = "127.0.0.1"
        tags = [
          "traefik.enable=true",
          "traefik.http.routers.dicho-api.rule=Host(`api.dicho.localhost`)",
          "traefik.http.routers.dicho-api.entrypoints=websecure",
          "traefik.http.routers.dicho-api.tls=true",
          "traefik.http.routers.dicho-api.middlewares=security-headers@file,rate-limit-api@file,compress@file",
          "traefik.http.routers.dicho-api.service=dicho-api",
          "traefik.http.services.dicho-api.loadbalancer.healthcheck.path=/readyz",
          "traefik.http.services.dicho-api.loadbalancer.healthcheck.interval=5s",
          "traefik.http.services.dicho-api.loadbalancer.healthcheck.timeout=2s",
        ]

        check {
          type     = "http"
          path     = "/readyz"
          port     = "ops"
          interval = "10s"
          timeout  = "2s"
        }
      }

      resources {
        cpu    = 500
        memory = 512
      }
    }
  }
}
