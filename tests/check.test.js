import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

test('scripts/check.mjs passe sur le projet', () => {
  const out = execFileSync(process.execPath, ['scripts/check.mjs'], { encoding: 'utf8' });
  assert.match(out, /check : OK/);
});
