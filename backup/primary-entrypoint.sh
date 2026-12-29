#!/bin/sh
# Starts the main database with change-log (WAL) archiving and replication turned on.
# Every change log is gzipped into /backups/wal at least once a minute, so the database can be
# restored to any moment, and the live standby can follow every change.
set -e

mkdir -p /backups/wal
chown postgres:postgres /backups/wal
chmod 700 /backups/wal

exec docker-entrypoint.sh postgres \
  -c hba_file=/backup-scripts/pg_hba.conf \
  -c wal_level=replica \
  -c archive_mode=on \
  -c "archive_command=test ! -f /backups/wal/%f.gz && gzip -c %p > /backups/wal/%f.gz.part && mv /backups/wal/%f.gz.part /backups/wal/%f.gz" \
  -c archive_timeout=60 \
  -c max_wal_senders=10 \
  -c max_replication_slots=10 \
  -c wal_keep_size=1GB \
  -c max_slot_wal_keep_size=10GB \
  "$@"
