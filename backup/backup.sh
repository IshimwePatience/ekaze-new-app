#!/bin/sh
# Ekaze scheduled backups. Runs forever inside the db-backup container.
#
#   /backups/db/       database dumps (pg_dump), every BACKUP_INTERVAL_HOURS
#   /backups/uploads/  driver photos & documents (tar.gz), same schedule
#   /backups/base/     full physical copies, every BASE_BACKUP_INTERVAL_HOURS
#   /backups/wal/      every database change (written by the main database itself)
#
# base + wal together allow restoring the database to any moment.
# Files older than BACKUP_RETENTION_DAYS are deleted. If RCLONE_REMOTE is set,
# everything is also copied off the server (never deleted there by this script
# before 2 x BACKUP_RETENTION_DAYS).
set -u

B=/backups
INTERVAL_H="${BACKUP_INTERVAL_HOURS:-6}"
BASE_H="${BASE_BACKUP_INTERVAL_HOURS:-24}"
RET="${BACKUP_RETENTION_DAYS:-14}"
TICK="${BACKUP_TICK_SECONDS:-300}"
DB="${PGDATABASE:-ekaze_db}"

mkdir -p "$B/db" "$B/uploads" "$B/base" "$B/wal" "$B/logs" "$B/.state"

log() { echo "[$(date '+%Y-%m-%d %H:%M:%S')] $*" | tee -a "$B/logs/backup.log"; }

due() { # due <name> <hours>
  last=$(cat "$B/.state/$1" 2>/dev/null || echo 0)
  [ $(( $(date +%s) - last )) -ge $(( $2 * 3600 )) ]
}
mark() { date +%s > "$B/.state/$1"; }

run_dump() {
  ts=$(date +%Y%m%d_%H%M%S)
  f="$B/db/${DB}_${ts}.dump"
  if pg_dump -Fc -d "$DB" -f "$f.part" && pg_restore -l "$f.part" >/dev/null; then
    mv "$f.part" "$f"
    log "OK   database dump  $(basename "$f") ($(du -h "$f" | cut -f1))"
  else
    rm -f "$f.part"
    log "FAIL database dump"
    return 1
  fi
}

run_uploads() {
  ts=$(date +%Y%m%d_%H%M%S)
  f="$B/uploads/uploads_${ts}.tar.gz"
  if [ ! -d /uploads ]; then log "SKIP uploads (volume not mounted)"; return 0; fi
  if tar -czf "$f.part" -C /uploads . && tar -tzf "$f.part" >/dev/null; then
    mv "$f.part" "$f"
    log "OK   uploads        $(basename "$f") ($(du -h "$f" | cut -f1))"
  else
    rm -f "$f.part"
    log "FAIL uploads archive"
    return 1
  fi
}

run_base() {
  ts=$(date +%Y%m%d_%H%M%S)
  d="$B/base/base_${ts}"
  if pg_basebackup -D "$d.part" -Ft -z -X stream --checkpoint=fast; then
    mv "$d.part" "$d"
    log "OK   full copy      $(basename "$d") ($(du -sh "$d" | cut -f1))"
  else
    rm -rf "$d.part"
    log "FAIL full copy (pg_basebackup)"
    return 1
  fi
}

cleanup() {
  find "$B/db" -name '*.dump' -mtime +"$RET" -delete
  find "$B/uploads" -name '*.tar.gz' -mtime +"$RET" -delete
  find "$B/base" -mindepth 1 -maxdepth 1 -type d -name 'base_*' ! -name '*.part' -mtime +"$RET" -exec rm -rf {} +
  # Change logs are only needed from the oldest kept full copy onwards.
  oldest=$(ls -1d "$B"/base/base_* 2>/dev/null | grep -v '\.part$' | sort | head -1)
  if [ -n "$oldest" ] && [ -f "$oldest/base.tar.gz" ]; then
    find "$B/wal" -type f -name '*.gz' ! -newer "$oldest/base.tar.gz" -delete
  fi
}

offsite() {
  [ -n "${RCLONE_REMOTE:-}" ] || return 0
  if rclone copy "$B" "$RCLONE_REMOTE" --config /config/rclone/rclone.conf \
       --exclude '.state/**' --exclude '*.part' --exclude 'base/*.part/**' >/dev/null 2>>"$B/logs/backup.log"; then
    rclone delete "$RCLONE_REMOTE" --config /config/rclone/rclone.conf --min-age "$(( RET * 2 ))d" \
      --exclude 'logs/**' >/dev/null 2>>"$B/logs/backup.log" || true
    mark offsite
  else
    log "FAIL off-server copy to $RCLONE_REMOTE"
  fi
}

if [ -n "${RCLONE_REMOTE:-}" ] && ! command -v rclone >/dev/null 2>&1; then
  log "Installing rclone for off-server copies..."
  apk add --no-cache rclone >/dev/null 2>&1 || log "FAIL could not install rclone"
fi

log "Backup service started: dumps every ${INTERVAL_H}h, full copy every ${BASE_H}h, keep ${RET} days, off-server: ${RCLONE_REMOTE:-not configured}"
until pg_isready -d "$DB" >/dev/null 2>&1; do sleep 3; done

while true; do
  if due dump "$INTERVAL_H"; then
    run_dump && run_uploads && mark dump
  fi
  if due base "$BASE_H"; then
    run_base && mark base
  fi
  cleanup
  offsite
  sleep "$TICK"
done
