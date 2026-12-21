#!/bin/sh
# Monthly restore test: restore the newest dump into an EMPTY scratch database
# and print what it holds. Refuses to touch a database that has tables, so it
# cannot be pointed at production by mistake.
#
#   BACKUP_DEST            where backup.sh uploads
#   RESTORE_DATABASE_URL   an empty scratch database
#   MAX_AGE_HOURS          fail if the newest dump is older (default 36)
set -eu
# The remote comes from RCLONE_CONFIG_R2_* variables; there is no config file.
export RCLONE_CONFIG="${RCLONE_CONFIG:-/dev/null}"
: "${BACKUP_DEST:?BACKUP_DEST is not set}"
: "${RESTORE_DATABASE_URL:?RESTORE_DATABASE_URL is not set}"
max_age=${MAX_AGE_HOURS:-36}

existing=$(psql "$RESTORE_DATABASE_URL" -Atc "select count(*) from information_schema.tables where table_schema not in ('pg_catalog','information_schema')")
if [ "$existing" -ne 0 ]; then
  echo "RESTORE_DATABASE_URL has $existing tables; use an empty scratch database." >&2
  exit 1
fi

newest=$(rclone lsf "$BACKUP_DEST" --include 'carma-*.dump' | sort | tail -n 1)
[ -n "$newest" ] || { echo "No dump found in $BACKUP_DEST." >&2; exit 1; }

# Names carry the UTC time: carma-2026-12-21T023000Z.dump
ts=$(echo "$newest" | sed -E 's/^carma-([0-9-]+)T([0-9]{2})([0-9]{2})([0-9]{2})Z\.dump$/\1 \2:\3:\4/')
age_hours=$(( ($(date -u +%s) - $(date -u -d "$ts" +%s)) / 3600 ))
echo "Newest dump: $newest ($age_hours h old)"

file="${TMPDIR:-/tmp}/$newest"
trap 'rm -f "$file"' EXIT
rclone copyto "$BACKUP_DEST/$newest" "$file"
pg_restore --no-owner --no-privileges --exit-on-error --dbname="$RESTORE_DATABASE_URL" "$file"

psql "$RESTORE_DATABASE_URL" -c "select (select count(*) from outlets) outlets, (select count(*) from models) models, (select count(*) from reviews) reviews, (select max(id) from imports) last_import"

if [ "$age_hours" -gt "$max_age" ]; then
  echo "Restore worked, but the newest dump is $age_hours h old (limit $max_age h): the nightly job is not running." >&2
  exit 1
fi
echo "Restore check passed."
