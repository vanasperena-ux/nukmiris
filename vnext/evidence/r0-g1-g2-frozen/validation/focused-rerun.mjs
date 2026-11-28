import { spawn } from 'node:child_process';
import { mkdtemp } from 'node:fs/promises';
import { startCluster } from '../nukmiris/vnext/dist/test/support/postgres-fixture.js';

const cluster = await startCluster();
const evidence = await mkdtemp('/workspace/work/focused-evidence-');
try {
  const environment = { ...process.env, WP1_SOCKET_PATH: cluster.socket, WP1_EVIDENCE_DIRECTORY: evidence };
  for (const args of [
    ['--test', '--test-reporter=spec', '--test-name-pattern=G2 idle/name/service/human', 'dist/test/l2-r0-flows.test.js'],
    ['--test', '--test-reporter=spec', '/workspace/work/validation/g2-diagnostic.mjs'],
  ]) {
    const child = spawn(process.execPath, args, { env: environment, stdio: 'inherit' });
    const result = await new Promise((resolve, reject) => {
      child.on('error', reject);
      child.on('exit', resolve);
    });
    console.log('Focused exit code:', result);
    if (result) process.exitCode = result;
  }
} finally {
  await cluster.stop();
}
