# Database backups and recovery

The Supabase free plan keeps no backups of its own (`supabase backups list` returns none). The **Database backup** GitHub Action (`.github/workflows/backup.yml`) makes one every day at 02:00 IST and keeps each for 30 days.

## One-time setup (owner)

1. **Supabase → Project → Connect → Session pooler:** copy the connection string and fill in the database password.
2. **GitHub → Duesly repo → Settings → Secrets and variables → Actions → New repository secret:**
   - `SUPABASE_DB_URL`: that connection string.
   - `BACKUP_PASSPHRASE`: a long random passphrase. **Store it in your password manager too:** without it the backups can't be opened, and GitHub won't show it again.
3. **Actions → Database backup → Run workflow** once, and check that it finishes green.

Each backup is AES-256 encrypted before it leaves the runner, so the file is unreadable without the passphrase, even on a public repository.

## Restore (tested 2026-12-19 on the local stack)

1. Download the backup: **Actions → a Database backup run → Artifacts**. Then decrypt it:
   ```bash
   gpg --decrypt duesly-backup-YYYY-MM-DD.tar.gz.gpg | tar -xz
   ```
2. Prepare the target: a **new, empty** Supabase project, with the schema applied by `npx supabase db push` (migrations).
3. Load the data. Replica mode skips triggers, so the write guards and quota checks don't refuse restored rows:
   ```bash
   psql "$NEW_DB_URL" --single-transaction -v ON_ERROR_STOP=1 \
     -c "SET session_replication_role = replica" -f backup/data.sql
   ```
4. Point Vercel's `NEXT_PUBLIC_SUPABASE_URL` and anon key at the new project, and redeploy. Then redo the Google provider, the redirect URLs and CAPTCHA in the new project's Auth settings.
5. Check: row counts match the old project, and an owner can sign in and see their members.

**Drill result:** a dump of the local database was wiped and restored. Sign-ins, businesses, members, payments, subscriptions and agreements all matched (5/3/80/80/80/5), and the restored account signed in and used the app.
