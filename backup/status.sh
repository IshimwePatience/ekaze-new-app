#!/bin/sh
# Shows whether backups and the live standby are healthy.
#   docker compose exec db-backup sh /backup-scripts/status.sh
B=/backups

echo "== Live standby (replication) =="
psql -d postgres -tAc "SELECT 'standby connected: ' || client_addr || '  state: ' || state || '  delay: ' || COALESCE(replay_lag::text, '0') FROM pg_stat_replication" \
  | grep . || echo "WARNING: no standby connected"

echo
echo "== Change-log archive =="
psql -d postgres -tAc "SELECT 'archived: ' || archived_count || '  last: ' || COALESCE(last_archived_time::text, 'never') || '  failed: ' || failed_count FROM pg_stat_archiver"
echo "files kept: $(ls -1 $B/wal 2>/dev/null | wc -l)  size: $(du -sh $B/wal 2>/dev/null | cut -f1)"

echo
echo "== Latest backups =="
echo "database dump: $(ls -1t $B/db/*.dump 2>/dev/null | head -1)"
echo "uploads:       $(ls -1t $B/uploads/*.tar.gz 2>/dev/null | head -1)"
echo "full copy:     $(ls -1dt $B/base/base_* 2>/dev/null | grep -v '\.part$' | head -1)"
echo "total size:    $(du -sh $B 2>/dev/null | cut -f1)"
if [ -f $B/.state/offsite ]; then
  echo "off-server:    last copy $(date -d @"$(cat $B/.state/offsite)" '+%Y-%m-%d %H:%M' 2>/dev/null || cat $B/.state/offsite)"
else
  echo "off-server:    NOT CONFIGURED (backups only exist on this server)"
fi

echo
echo "== Recent log =="
tail -8 $B/logs/backup.log 2>/dev/null
