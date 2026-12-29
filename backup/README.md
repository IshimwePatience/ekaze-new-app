# Ekaze database backups

Three layers, all started by `docker compose up -d`:

| Layer | What it does | Where |
|---|---|---|
| Live standby (`postgres-replica`) | Copy of the database that receives every change within ~1 second | Docker volume `postgres_replica_data` |
| Change log (WAL) | Every change, archived at least once a minute; lets you restore to any moment | `./backups/wal/` |
| Scheduled backups (`db-backup`) | Database dump + uploads every 6 h, full copy every 24 h, kept 14 days | `./backups/db/`, `./backups/uploads/`, `./backups/base/` |

## Deploy on the server

```sh
cd /path/to/ekaze          # folder with docker-compose.yml
git pull
docker compose up -d --build
docker compose ps          # postgres, postgres-replica, db-backup should be Up
```

The main database restarts once (a few seconds) to turn on archiving. Existing data is kept.

## Check that it works

```sh
docker compose exec db-backup sh /backup-scripts/status.sh
```

You should see "standby connected", a growing "archived" count with "failed: 0", and recent files in each backup folder.

## Settings (in the `.env` next to docker-compose.yml)

```
BACKUP_INTERVAL_HOURS=6          # database dump + uploads
BASE_BACKUP_INTERVAL_HOURS=24    # full copy (for restore-to-any-moment)
BACKUP_RETENTION_DAYS=14
RCLONE_REMOTE=                   # off-server copy, see below
```

## Off-server copy (strongly recommended)

Everything above is on the same server. If the server's disk dies, the backups die with it.
To copy them to cloud storage (Backblaze B2, AWS S3, Cloudflare R2, Google Drive...):

```sh
docker run --rm -it -v "$PWD/backup/rclone:/config/rclone" rclone/rclone config
# create a remote, e.g. named "b2"
echo 'RCLONE_REMOTE=b2:ekaze-backups' >> .env
docker compose up -d db-backup
```

New files are copied every 5 minutes. Files are never deleted from the cloud before 2 x BACKUP_RETENTION_DAYS.

## Restore

**Test a backup safely** (restores into a separate database, the live one is untouched):

```sh
docker compose exec db-backup sh /backup-scripts/restore.sh            # lists dumps
docker compose exec db-backup sh /backup-scripts/restore.sh /backups/db/<file>.dump ekaze_restore_test
```

**Replace the live database with a dump** (a safety dump of the current data is taken first):

```sh
docker compose stop backend
docker compose exec -e FORCE=yes db-backup sh /backup-scripts/restore.sh /backups/db/<file>.dump ekaze_db
docker compose start backend
```

**Main database is broken, switch to the standby:**

```sh
docker compose exec postgres-replica su-exec postgres pg_ctl promote -D /var/lib/postgresql/data
# then point the backend at it: set DB_HOST: postgres-replica in docker-compose.yml and
docker compose up -d backend
```

**Restore uploads:** `tar -xzf backups/uploads/<file>.tar.gz -C <uploads volume path>`

**Restore to an exact moment** (for example just before data was deleted by mistake): unpack the
newest `backups/base/base_*` taken before that moment into an empty data folder, then start Postgres with
`restore_command = 'gunzip -c /backups/wal/%f.gz > %p'` and `recovery_target_time = '2026-12-29 14:05:00+02'`
plus an empty `recovery.signal` file.

## Notes

- `backups/` is in `.gitignore`. It contains all data, never commit it.
- The backend no longer runs `sequelize.sync({ alter: true })` on start (it could drop columns).
  New columns must be added with `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` in `server.js`,
  as already done for the existing ones. `DB_SYNC_ALTER=true` turns the old behaviour back on.
- The database password has a default value written in `docker-compose.yml`. Set `DB_PASSWORD`
  in `.env` on the server and change the password.
