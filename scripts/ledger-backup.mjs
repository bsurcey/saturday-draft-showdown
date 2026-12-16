import { execFile } from 'node:child_process';
import { createHash, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { getStore } from '@netlify/blobs';
import { result, summarize } from '../netlify/lib/ledger.mjs';

const execute = promisify(execFile);
const ledgerKey = 'games-v2';
const storeName = 'fripp-points';

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error('Set ' + name + ' before running this command.');
  return value;
}

function sourceStore(siteID, token) {
  if (globalThis.netlifyBlobsContext || process.env.NETLIFY_BLOBS_CONTEXT) {
    throw new Error('Run backup and restore from outside the Netlify runtime.');
  }
  return getStore(storeName, { siteID, token, consistency: 'strong' });
}

function ledgerSummary(ledger) {
  if (!ledger || typeof ledger !== 'object' || Array.isArray(ledger)) throw new Error('Ledger is missing or malformed.');
  const entries = Object.entries(ledger);
  let pickCount = 0;
  for (const [id, entry] of entries) {
    const soccer = entry?.game?.league === 'ucl';
    const sides = soccer ? ['home', 'away', 'draw'] : ['home', 'away'];
    if (entry?.game?.id !== id || !entry.game.home || !entry.game.away
      || !Number.isFinite(Date.parse(entry.game.start)) || !/^\d{4}-\d{2}-\d{2}$/.test(entry.week)
      || !entry.picks || typeof entry.picks !== 'object' || Array.isArray(entry.picks)
      || !Object.values(entry.picks).every(side => sides.includes(side))
      || (!soccer && Object.keys(entry.picks).length && !Number.isFinite(entry.line))
      || (entry.final && (!entry.final.home || !entry.final.away || !result(entry.final, entry.line)))) {
      throw new Error('Invalid ledger entry for ' + id + '.');
    }
    pickCount += Object.keys(entry.picks).length;
  }
  const week = entries.reduce((latest, [, entry]) => entry.week > latest ? entry.week : latest, '');
  const { standings } = summarize(entries.map(([, entry]) => entry), new Map(), week);
  const balances = standings.map(({ name, settled }) => [name, settled]).sort(([a], [b]) => a.localeCompare(b));
  return { games: entries.length, picks: pickCount, balances };
}

export function makeSnapshot(source, ledger, now = new Date()) {
  return {
    version: 1, source, capturedAt: now.toISOString(), ledger,
    digest: createHash('sha256').update(JSON.stringify(ledger)).digest('hex'),
    summary: ledgerSummary(ledger),
  };
}

export function verifySnapshot(snapshot) {
  if (snapshot?.version !== 1 || typeof snapshot.source !== 'string'
    || !snapshot.source || !Number.isFinite(Date.parse(snapshot.capturedAt))) throw new Error('Invalid snapshot metadata.');
  const actual = makeSnapshot(snapshot.source, snapshot.ledger, new Date(snapshot.capturedAt));
  if (actual.digest !== snapshot.digest || JSON.stringify(actual.summary) !== JSON.stringify(snapshot.summary)) {
    throw new Error('Snapshot data or balance totals do not match.');
  }
  return actual.summary;
}

function openssl(args, input) {
  // Only encrypted bytes go to disk. The ledger stays in memory.
  return new Promise((resolve, reject) => {
    const child = execFile('openssl', args, { encoding: 'buffer', maxBuffer: 25 * 1024 * 1024 },
      (error, stdout) => error ? reject(new Error('Snapshot encryption or decryption failed.')) : resolve(stdout));
    child.stdin.on('error', () => {}); // OpenSSL's exit status handles broken input pipes.
    child.stdin.end(input);
  });
}

async function upload(file, bucket, key, days, { acceptExisting = false } = {}) {
  const until = new Date(Date.now() + days * 86_400_000).toISOString();
  try {
    await execute('aws', ['s3api', 'put-object', '--bucket', bucket, '--key', key,
      '--body', file, '--checksum-algorithm', 'SHA256', '--if-none-match', '*',
      '--object-lock-mode', 'COMPLIANCE', '--object-lock-retain-until-date', until, '--no-cli-pager']);
  } catch (error) {
    if (!acceptExisting || !error.stderr?.includes('PreconditionFailed')) throw error;
  }
}

async function backUpCode(file) {
  const cert = required('FRIPP_BACKUP_CERT');
  const bucket = file ? null : required('FRIPP_BACKUP_BUCKET');
  const directory = await mkdtemp(join(tmpdir(), 'fripp-code-backup-'));
  try {
    const mirror = join(directory, 'mirror');
    const bundle = join(directory, 'fripp.bundle');
    await execute('git', ['clone', '--mirror', 'https://github.com/bsurcey/saturday-draft-showdown.git', mirror]);
    await execute('git', ['-C', mirror, 'bundle', 'create', bundle, '--all']);
    await execute('git', ['-C', mirror, 'bundle', 'verify', bundle]);
    const encrypted = await openssl(['cms', '-encrypt', '-binary', '-aes-256-gcm', '-outform', 'DER', cert],
      await readFile(bundle));
    if (file) {
      await writeFile(file, encrypted, { flag: 'wx', mode: 0o600 });
    } else {
      const staged = join(directory, 'code.cms');
      await writeFile(staged, encrypted, { mode: 0o600 });
      await upload(staged, bucket, 'fripp/code/' + new Date().toISOString().slice(0, 10) + '.cms',
        30, { acceptExisting: true });
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
  console.log('Verified and backed up the Git repository.');
}

async function backUp(file) {
  const siteId = required('FRIPP_SOURCE_SITE_ID');
  const token = required('FRIPP_SOURCE_NETLIFY_TOKEN');
  const cert = required('FRIPP_BACKUP_CERT');
  const bucket = file ? null : required('FRIPP_BACKUP_BUCKET');
  const ledger = await sourceStore(siteId, token).get(ledgerKey, { type: 'json' });
  if (ledger === null) throw new Error('The source ledger does not exist. No snapshot was written.');
  const snapshot = makeSnapshot(siteId, ledger);
  const encrypted = await openssl(['cms', '-encrypt', '-binary', '-aes-256-gcm', '-outform', 'DER', cert],
    JSON.stringify(snapshot));

  if (file) {
    await writeFile(file, encrypted, { flag: 'wx', mode: 0o600 });
  } else {
    const directory = await mkdtemp(join(tmpdir(), 'fripp-backup-'));
    try {
      const staged = join(directory, 'ledger.cms');
      await writeFile(staged, encrypted, { mode: 0o600 });
      const name = snapshot.capturedAt.replaceAll(':', '-') + '-' + randomUUID() + '.cms';
      await upload(staged, bucket, 'fripp/hourly/' + name, 7);
      await upload(staged, bucket, 'fripp/daily/' + snapshot.capturedAt.slice(0, 10) + '.cms',
        30, { acceptExisting: true });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
    if (process.env.FRIPP_BACKUP_HEARTBEAT) {
      const response = await fetch(process.env.FRIPP_BACKUP_HEARTBEAT, { method: 'POST', signal: AbortSignal.timeout(10_000) })
        .catch(() => null);
      if (!response?.ok) throw new Error('Snapshot uploaded, but the backup monitor did not acknowledge it.');
    }
  }
  console.log('Backed up %d games and %d picks.', snapshot.summary.games, snapshot.summary.picks);
}

async function restoreCheck(file, writeTest) {
  const privateKey = required('FRIPP_BACKUP_PRIVATE_KEY');
  const decrypted = await openssl(['cms', '-decrypt', '-binary', '-inform', 'DER', '-inkey', privateKey],
    await readFile(file));
  const snapshot = JSON.parse(decrypted);
  const summary = verifySnapshot(snapshot);
  if (writeTest) {
    const testSite = required('FRIPP_RESTORE_TEST_SITE_ID');
    if (testSite === snapshot.source || testSite === required('FRIPP_SOURCE_SITE_ID')) {
      throw new Error('Restore testing requires a different Netlify site from production.');
    }
    const store = sourceStore(testSite, required('FRIPP_RESTORE_TEST_NETLIFY_TOKEN'));
    const saved = await store.setJSON(ledgerKey, snapshot.ledger, { onlyIfNew: true });
    if (!saved.modified) throw new Error('The test site already has a ledger. Nothing was overwritten.');
    const restored = await store.get(ledgerKey, { type: 'json' });
    verifySnapshot({ ...snapshot, ledger: restored });
  }
  console.log('Verified %d games, %d picks, and %d balances.', summary.games, summary.picks, summary.balances.length);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [command, file, option, ...extra] = process.argv.slice(2);
  try {
    if (extra.length || (['backup', 'backup-code'].includes(command) && option)) throw new Error('Unexpected argument.');
    if (command === 'backup') await backUp(file);
    else if (command === 'backup-code') await backUpCode(file);
    else if (command === 'restore-check' && file && (!option || option === '--write-test')) {
      await restoreCheck(file, Boolean(option));
    } else {
      throw new Error('Usage: ledger-backup.mjs backup [file] | backup-code [file] | restore-check <file> [--write-test]');
    }
  } catch (error) {
    console.error('Fripp backup failed:', error.code ? 'A backup dependency or storage command failed (' + error.code + ').' : error.message);
    process.exitCode = 1;
  }
}
