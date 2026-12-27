import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CROSSHAIR,
  createDefaultSettings,
  sanitizeCrosshair,
  sanitizeSettings,
} from './SettingsManager';

test('SettingsManager defaults omit filmGrain and vignette and include valid crosshair', () => {
  const def = createDefaultSettings() as unknown as Record<string, unknown>;
  assert.equal('filmGrain' in def, false);
  assert.equal('vignette' in def, false);
  assert.deepEqual(def.crosshair, DEFAULT_CROSSHAIR);
});

test('sanitizeCrosshair clamps numeric bounds and rejects invalid hex colors', () => {
  const out = sanitizeCrosshair({
    color: 'javascript:alert(1)',
    thickness: 99,
    length: -5,
    gap: 50,
    dot: false,
    dotSize: 100,
    outline: false,
    opacity: 0.01,
    dynamic: false,
  });

  assert.equal(out.color, DEFAULT_CROSSHAIR.color);
  assert.equal(out.thickness, 6);
  assert.equal(out.length, 3);
  assert.equal(out.gap, 16);
  assert.equal(out.dot, false);
  assert.equal(out.dotSize, 8);
  assert.equal(out.outline, false);
  assert.equal(out.opacity, 0.25);
  assert.equal(out.dynamic, false);
});

test('sanitizeSettings recovers safely from malformed stored JSON and accepts custom crosshair', () => {
  const clean = sanitizeSettings({
    fov: 120,
    crosshair: { color: '#39e66b', length: 12, gap: 4, thickness: 3 },
  });
  assert.equal(clean.fov, 95);
  assert.equal(clean.crosshair.color, '#39e66b');
  assert.equal(clean.crosshair.length, 12);
  assert.equal(clean.crosshair.gap, 4);
  assert.equal(clean.crosshair.thickness, 3);
});
