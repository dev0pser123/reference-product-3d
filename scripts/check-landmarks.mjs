#!/usr/bin/env node
import { readFileSync } from 'node:fs';

const help = `Usage: node check-landmarks.mjs <file.json | ->
{"anchors":[[[10,20],[0,0]],[[110,20],[50,0]]],"checks":{"dial":[[60,70],[26,25]]}}
Each pair is [[referenceX,referenceY],[renderX,renderY]] in pixels, right and down.
Two anchors fit translation, uniform scale and roll. Only checks are scored.
Offsets are aligned render minus reference in reference pixels and percent
of the reference anchor distance. The largest error comes first.`;

function requireValid(condition, message) {
  if (!condition) throw new Error(message);
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const pair = value => Array.isArray(value) && value.length === 2;
const point = value => pair(value) && value.every(Number.isFinite);
const diff = ([x, y], [u, v]) => [x - u, y - v];

function measure(input) {
  requireValid(record(input) && Object.keys(input).length === 2 &&
    pair(input.anchors) && record(input.checks) && Object.keys(input.checks).length,
    'Expected only anchors (two pairs) and checks (one or more named pairs).');
  const { anchors, checks } = input;
  for (const [name, match] of [...anchors.entries(), ...Object.entries(checks)]) {
    const label = typeof name === 'number' ? 'anchors[' + name + ']' : 'checks.' + name;
    requireValid(String(name).trim(), 'Give each check a nonempty name.');
    requireValid(pair(match) && match.every(point), label + ' needs [[refX,refY],[renderX,renderY]] with finite numbers.');
  }

  const [[r0, p0], [r1, p1]] = anchors;
  const [rx, ry] = diff(r1, r0), [px, py] = diff(p1, p0);
  const baselinePx = Math.hypot(rx, ry), span = Math.hypot(px, py);
  const scale = baselinePx / span;
  requireValid(scale > 0 && Number.isFinite(scale), 'Choose distinct, well-separated anchors in both images.');
  // Complex quotient (r1-r0)/(p1-p0) keeps handedness and aspect ratio.
  const a = (rx * (px / span) + ry * (py / span)) / span;
  const b = (ry * (px / span) - rx * (py / span)) / span;
  const pct = value => value / baselinePx * 100;
  const rows = Object.entries(checks).map(([name, [r, p]]) => {
    requireValid(anchors.every(([u, v]) => Math.hypot(...diff(r, u)) && Math.hypot(...diff(p, v))),
      'Check "' + name + '" repeats an anchor. Pick an independent landmark in both images.');
    const [x, y] = diff(p, p0), [u, v] = diff(r, r0);
    const dxPx = a * x - b * y - u, dyPx = b * x + a * y - v;
    const errorPx = Math.hypot(dxPx, dyPx);
    return { name, dxPx, dyPx, errorPx, dxPct: pct(dxPx), dyPct: pct(dyPx), errorPct: pct(errorPx) };
  }).sort((l, r) => r.errorPx - l.errorPx);
  const rmsPx = Math.sqrt(rows.reduce((sum, row) => sum + row.errorPx ** 2, 0) / rows.length);
  requireValid(Number.isFinite(pct(rmsPx)) && Number.isFinite(pct(rows[0].errorPx)),
    'Coordinates exceed numeric range. Use image pixel coordinates.');
  return { baselinePx, scale, rollDeg: Math.atan2(b, a) * 180 / Math.PI,
    rmsPx, rmsPct: pct(rmsPx), worst: rows[0].errorPx > 0 ? rows[0].name : null, checks: rows };
}

try {
  const args = process.argv.slice(2);
  requireValid(args.length === 1, help);
  if (['--help', '-h'].includes(args[0])) {
    console.log(help);
  } else {
    const json = readFileSync(args[0] === '-' ? 0 : args[0], 'utf8').replace(/^\uFEFF/, '');
    const result = measure(JSON.parse(json));
    console.log(JSON.stringify(result, (_, v) => typeof v === 'number' ? +v.toPrecision(10) : v, 2));
  }
} catch (error) {
  console.error('check-landmarks: ' + error.message);
  process.exitCode = 1;
}
