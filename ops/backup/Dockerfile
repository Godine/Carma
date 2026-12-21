# Nightly database dump, run as a Render cron job. The client tools must be at
# least as new as the server: keep this major version equal to
# postgresMajorVersion in render.yaml.
FROM postgres:16-bookworm
RUN apt-get update && apt-get install -y --no-install-recommends rclone ca-certificates && rm -rf /var/lib/apt/lists/*
COPY backup.sh restore-check.sh /usr/local/bin/
USER postgres
CMD ["backup.sh"]
