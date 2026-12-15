import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cli = fileURLToPath(new URL('./check-landmarks.mjs', import.meta.url));
const run = (input, args = ['-']) => spawnSync(process.execPath, [cli, ...args], { input, encoding: 'utf8' });
const anchors = [[[10,20],[33,40]], [[210,20],[33,140]]];
const center = [[110,70],[8,90]];

function measure(checks) {
  const result = run(JSON.stringify({ anchors, checks }));
  assert.equal(result.status, 0, result.stderr);
  return JSON.parse(result.stdout);
}

test('translation, uniform scale and roll cancel for independent points', () => {
  const result = measure({ center, mark: [[50,10],[38,60]] });
  assert.equal(result.baselinePx, 200);
  assert.equal(result.scale, 2);
  assert.equal(result.rollDeg, -90);
  assert.equal(result.rmsPx, 0);
  assert.equal(result.worst, null);
});

test('signed residuals, percentages and RMS exclude both fitted anchors', () => {
  const result = measure({ center, dial: [[150,70],[6,111.5]] });
  assert.equal(result.worst, 'dial');
  assert.deepEqual(result.checks[0], {
    name: 'dial', dxPx: 3, dyPx: 4, errorPx: 5, dxPct: 1.5, dyPct: 2, errorPct: 2.5,
  });
  assert.ok(Math.abs(result.rmsPx - Math.sqrt(25 / 2)) < 1e-8);
  assert.ok(Math.abs(result.rmsPct - result.rmsPx / 2) < 1e-8);
});

test('mirroring and unequal axis scales remain visible', () => {
  const result = measure({ mirror: [[110,70],[58,90]], stretch: [[110,120],[-42,90]] });
  assert.equal(result.checks[0].dyPx, -100);
  assert.equal(result.checks[1].dyPx, 50);
});

test('rejects malformed, degenerate and dependent data without printing scores', () => {
  for (const invalid of [
    { anchors, checks: {} }, { anchors: [anchors[0], anchors[0]], checks: { center } },
    { anchors, checks: { edge: anchors[1] } }, { anchors, checks: { center }, extra: null },
    { anchors, checks: { dial: [[0,0],[1,'2']] } }, { anchors, checks: { ' ': center } },
  ]) {
    const result = run(JSON.stringify(invalid));
    assert.equal(result.status, 1);
    assert.match(result.stderr, /^check-landmarks: /);
    assert.equal(result.stdout, '');
  }
});

test('help contains an executable example', () => {
  const help = run('', ['--help']);
  assert.equal(help.status, 0);
  const result = run('\uFEFF' + help.stdout.split('\n')[1]);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout).rmsPx, 2);
});
