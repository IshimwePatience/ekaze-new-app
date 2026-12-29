#!/bin/sh
# Restore a database dump made by backup.sh.
#
#   Safe test (restores into a separate database, nothing live is touched):
#     docker compose exec db-backup sh /backup-scripts/restore.sh /backups/db/<file>.dump ekaze_restore_test
#
#   Replace the LIVE database (stop the backend first: docker compose stop backend):
#     docker compose exec -e FORCE=yes db-backup sh /backup-scripts/restore.sh /backups/db/<file>.dump ekaze_db
set -eu

FILE="${1:-}"
TARGET="${2:-}"
if [ -z "$FILE" ] || [ -z "$TARGET" ]; then
  echo "Usage: restore.sh <dump file> <target database>"
  echo "Available dumps (newest last):"
  ls -1tr /backups/db/*.dump 2>/dev/null | tail -10
  exit 1
fi
[ -f "$FILE" ] || { echo "Dump not found: $FILE"; exit 1; }
pg_restore -l "$FILE" >/dev/null || { echo "Dump is unreadable: $FILE"; exit 1; }

exists=$(psql -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$TARGET'")
if [ "$exists" = "1" ]; then
  if [ "${FORCE:-}" != "yes" ]; then
    echo "Database '$TARGET' already exists. Re-run with FORCE=yes to replace it."
    exit 1
  fi
  echo "Taking a safety dump of '$TARGET' before replacing it..."
  pg_dump -Fc -d "$TARGET" -f "/backups/db/${TARGET}_before_restore_$(date +%Y%m%d_%H%M%S).dump"
  psql -d postgres -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname='$TARGET' AND pid <> pg_backend_pid();" >/dev/null
  dropdb "$TARGET"
fi

createdb "$TARGET"
pg_restore --no-owner --no-privileges -d "$TARGET" "$FILE"
echo "Restored $(basename "$FILE") into database '$TARGET'."
psql -d "$TARGET" -c "SELECT relname AS table, n_live_tup AS rows FROM pg_stat_user_tables ORDER BY n_live_tup DESC LIMIT 10;"
