// Visual standard v1.0 (bit-explorer-studio docs/standards/visual-standard.md): constants, token defaults, score check.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import tokens from '../src/bit/tokens.ts';
import { standard, checkScores } from '../src/bit/standard.ts';

test('standard v1.0: the numbers Yash approved on 2026-12-11', () => {
  assert.equal(standard.version, '1.0');
  assert.equal(standard.pace.maxFrozenS, 1.5);
  assert.equal(standard.pace.maxBeatGapS, 2.8);
  assert.deepEqual(standard.framing.safe, { x: 0.05, y: 0.07 });
  assert.deepEqual([...standard.framing.solid], [0.08, 0.15]);
  assert.equal(standard.size.keyword, 92);
  assert.ok(standard.size.label.default >= 40 && standard.size.label.default <= 45);
  assert.equal(standard.size.line.min, 6);
});

test('standard: tokens default to it (keyword, label, lines, safe area)', () => {
  assert.equal(tokens.type.keyword.size, standard.size.keyword);
  assert.ok(tokens.type.label.size >= standard.size.label.min && tokens.type.label.size <= standard.size.label.max);
  assert.ok(tokens.stroke.thin >= standard.size.line.min);
  assert.ok(tokens.stroke.base >= standard.size.line.meaning[0] && tokens.stroke.bold <= standard.size.line.meaning[1]);
  assert.deepEqual(tokens.grid.safe, standard.framing.safe);
});

test('standard: checkScores passes the v3.1 pilot and fails v2', () => {
  assert.deepEqual(checkScores({ longestFrozenS: 1.4, longestGapS: 2.6, solidMedian: 0.09, centreX: 0.53 }), { ok: true, fails: [] });
  const v2 = checkScores({ longestFrozenS: 2.0, longestGapS: 3.4, solidMedian: 0.02, centreX: 0.47 });
  assert.equal(v2.ok, false);
  assert.equal(v2.fails.length, 3);
});
