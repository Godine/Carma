#!/bin/sh
# Dump the database, check the dump can be read back, upload it.
#
#   DATABASE_URL  database to dump
#   BACKUP_DEST   rclone destination, e.g. r2:carma-db-backups/db (a plain
#                 directory path also works, for testing)
#   RCLONE_CONFIG_R2_*  the R2 remote, set as secrets on the cron job
#
# Old dumps are removed by a 30-day lifecycle rule on the bucket, not here, so
# a bug in this script can never delete backups.
set -eu
# The remote comes from RCLONE_CONFIG_R2_* variables; there is no config file.
export RCLONE_CONFIG="${RCLONE_CONFIG:-/dev/null}"
: "${DATABASE_URL:?DATABASE_URL is not set}"
: "${BACKUP_DEST:?BACKUP_DEST is not set}"

stamp=$(date -u +%Y-%m-%dT%H%M%SZ)
name="carma-$stamp.dump"
file="${TMPDIR:-/tmp}/$name"
trap 'rm -f "$file"' EXIT

pg_dump --format=custom --no-owner --no-privileges --file="$file" "$DATABASE_URL"
# A dump that pg_restore cannot list is useless; fail loudly rather than upload it.
tables=$(pg_restore --list "$file" | grep -c " TABLE DATA " || true)
if [ "$tables" -lt 1 ]; then
  echo "Dump $name lists no tables; not uploading." >&2
  exit 1
fi

rclone copyto "$file" "$BACKUP_DEST/$name" --s3-no-check-bucket
rclone lsf "$BACKUP_DEST/$name" | grep -qx "$name" || { echo "Upload of $name not found at destination." >&2; exit 1; }
echo "Backed up $name ($(wc -c < "$file") bytes, $tables tables) to $BACKUP_DEST"
