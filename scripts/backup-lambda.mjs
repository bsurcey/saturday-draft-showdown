import { execFile } from 'node:child_process';
import { X509Certificate } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const script = fileURLToPath(new URL('./ledger-backup.mjs', import.meta.url));

export async function handler(event, context) {
  const command = event?.command;
  if (command !== 'backup' && command !== 'backup-code') {
    throw new Error('Set command to backup or backup-code.');
  }

  const certificate = new X509Certificate(Buffer.from(process.env.FRIPP_BACKUP_CERT_BASE64 ?? '', 'base64'));
  const directory = await mkdtemp(join(tmpdir(), 'fripp-lambda-'));
  const certPath = join(directory, 'backup-cert.pem');
  try {
    await writeFile(certPath, certificate.toString(), { mode: 0o600 });
    const { stdout } = await execute(process.execPath, [script, command], {
      cwd: directory,
      env: { ...process.env, FRIPP_BACKUP_CERT: certPath, GIT_TERMINAL_PROMPT: '0' },
      timeout: Math.max(1, context.getRemainingTimeInMillis() - 2000),
    });
    console.log(stdout.trim());
  } catch (error) {
    const diagnostic = error.stderr?.split('\n').find(line => line.startsWith('Fripp backup failed:'));
    throw new Error(diagnostic ?? 'The Fripp backup process could not finish.');
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}
