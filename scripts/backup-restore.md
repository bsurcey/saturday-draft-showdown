# Fripp backup and recovery

The ledger backup reads `fripp-points/games-v2` from the production Netlify site. It contains picks, locked spreads, and final results. The restore check recalculates the settled balances from those records. PINs, active sessions, and push subscriptions are outside this snapshot. Players would set those up again on a replacement site.

Run the jobs on a host outside Netlify and GitHub with the repository and its npm dependencies, Node.js, OpenSSL, Git, and AWS CLI v2. Set the following values in the runner’s secret or environment configuration.

| Name | Purpose |
|---|---|
| `FRIPP_SOURCE_SITE_ID` | Production Fripp site ID |
| `FRIPP_SOURCE_NETLIFY_TOKEN` | Credential that can read the production Blobs store |
| `FRIPP_BACKUP_CERT` | Path to the public encryption certificate |
| `FRIPP_BACKUP_BUCKET` | An Object Lock-enabled S3 bucket in a separate account |
| `FRIPP_BACKUP_HEARTBEAT` | Optional private monitor URL that expects a successful hourly check-in |

Keep the corresponding private key outside the runner, in a recovery location Brad controls. Use a bucket with public access blocked. Scope the runner’s S3 credentials to adding and retaining objects in the three Fripp prefixes. Keep restore and deletion access on separate credentials. Configure bucket lifecycle expiry for hourly copies after seven days and daily ledger and code copies after 30 days, including expiry of eligible noncurrent versions.

Run `node scripts/ledger-backup.mjs backup` hourly and `node scripts/ledger-backup.mjs backup-code` daily. The first successful ledger backup each UTC day also adds a daily copy. An external monitor can notify Brad after two missed hourly check-ins. The code backup is a full Git bundle. Netlify build configuration is in `netlify.toml`. Keep any deployment secrets and external account recovery information separately from the repository.

## Test a restore

1. Download an encrypted ledger snapshot using your recovery credentials. Set `FRIPP_BACKUP_PRIVATE_KEY` to the path to the private key.
2. Run `node scripts/ledger-backup.mjs restore-check snapshot.cms` to decrypt, validate, and check the saved balances in memory.
3. Use `--write-test` with `FRIPP_RESTORE_TEST_SITE_ID` and `FRIPP_RESTORE_TEST_NETLIFY_TOKEN` to restore the snapshot to an empty independent Netlify site and read it back. The command rejects the production site and refuses to overwrite an existing ledger. Configure a separate Fripp deployment there to spot-check balances and individual bets.
4. For the repository, decrypt the code snapshot to a protected recovery folder with `openssl cms -decrypt -binary -inform DER -inkey private-key.pem -in code.cms -out fripp.bundle`, then clone the bundle with `git clone fripp.bundle fripp-recovered`.

If there’s suspected tampering, pause new picks, preserve the damaged ledger for comparison, and test the last known good snapshot on a separate site before deciding where to bring the board back.
