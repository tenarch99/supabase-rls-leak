import { spawnSync } from 'node:child_process';
const stage = process.argv[2] === 'broken' ? 'broken' : 'fixed';
const r = spawnSync(process.execPath, ['--test', 'test/rls.test.mjs'], { stdio: 'inherit', env: { ...process.env, STAGE: stage } });
process.exit(r.status ?? 1);
