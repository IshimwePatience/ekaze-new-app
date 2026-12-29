#!/bin/sh
# Live standby copy of the Ekaze database.
# On first start it clones the main database, then it follows every change
# (streaming replication) within about a second. It is read-only until promoted.
set -e

: "${PRIMARY_HOST:=postgres}"
: "${PRIMARY_PORT:=5432}"
: "${PGDATA:=/var/lib/postgresql/data}"
: "${REPLICA_SLOT:=ekaze_standby}"
export PGPASSWORD="$POSTGRES_PASSWORD"

mkdir -p "$PGDATA"
chown -R postgres:postgres "$PGDATA"
chmod 700 "$PGDATA"

if [ ! -s "$PGDATA/PG_VERSION" ]; then
  echo "[standby] Waiting for main database at $PRIMARY_HOST:$PRIMARY_PORT..."
  until pg_isready -h "$PRIMARY_HOST" -p "$PRIMARY_PORT" -U "$POSTGRES_USER" >/dev/null 2>&1; do sleep 2; done

  echo "[standby] Cloning main database (first start)..."
  rm -rf "${PGDATA:?}"/* 2>/dev/null || true
  # Create the replication slot on the first try; reuse it if it already exists.
  if ! su-exec postgres pg_basebackup -h "$PRIMARY_HOST" -p "$PRIMARY_PORT" -U "$POSTGRES_USER" \
        -D "$PGDATA" -X stream -R -C -S "$REPLICA_SLOT" --checkpoint=fast; then
    rm -rf "${PGDATA:?}"/* 2>/dev/null || true
    su-exec postgres pg_basebackup -h "$PRIMARY_HOST" -p "$PRIMARY_PORT" -U "$POSTGRES_USER" \
      -D "$PGDATA" -X stream -R -S "$REPLICA_SLOT" --checkpoint=fast
  fi
  echo "[standby] Clone finished."
fi

exec su-exec postgres postgres -c hot_standby=on -c "hba_file=/backup-scripts/pg_hba.conf"
