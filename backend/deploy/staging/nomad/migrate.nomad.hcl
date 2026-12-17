job "dicho-migrate" {
  datacenters = ["dc1"]
  type        = "batch"
  priority    = 60

  group "migrate" {
    network {
      mode = "host"
    }

    restart {
      attempts = 0
      mode     = "fail"
    }

    task "migrate" {
      driver = "raw_exec"
      user   = "dicho"

      config {
        command = "/opt/dicho/bin/dicho-migrate"
      }

      template {
        data = <<EOF
DATABASE_URL={{ key "dicho/runtime/database_url" }}
EOF
        destination = "local/secrets/runtime.env"
        env         = true
        perms       = "0600"
        uid         = __DICHO_UID__
        gid         = __DICHO_GID__
      }

      resources {
        cpu    = 200
        memory = 128
      }
    }
  }
}
