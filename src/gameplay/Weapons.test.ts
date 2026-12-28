import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildWeaponSilhouetteSvg,
  CATEGORY_ORDER,
  getAverageShopWeaponPriceJt,
  isOpticalScope,
  WEAPON_CATALOG,
  WEAPON_COUNT,
} from './WeaponCatalog';
import {
  computeRaidReward,
  createInitialWeaponState,
  getEffectiveWeaponStats,
} from './Weapons';

test('Weapon catalog contains 50 unique weapons across 6 categories with tiers 1..4 and valid SVG silhouettes', () => {
  assert.equal(WEAPON_COUNT, 50);
  const ids = new Set(WEAPON_CATALOG.map((w) => w.id));
  const codes = new Set(WEAPON_CATALOG.map((w) => w.code));
  assert.equal(ids.size, 50);
  assert.equal(codes.size, 50);

  const perCat: Record<string, number> = {};
  for (const w of WEAPON_CATALOG) {
    perCat[w.category] = (perCat[w.category] ?? 0) + 1;
    assert.ok(w.tier >= 1 && w.tier <= 4, `${w.code} tier ${w.tier} out of 1..4`);
    assert.ok(w.spreadPercent >= 5.0 && w.spreadPercent <= 9.0, `${w.code} spread ${w.spreadPercent}% out of 5-9% band`);
    assert.ok(w.spreadHip >= 0.025 && w.spreadHip <= 0.1, `${w.code} spreadHip unexpected`);
    assert.ok(w.audio.pitchMul > 0.5 && w.audio.pitchMul < 1.6);
    const svg = buildWeaponSilhouetteSvg(w);
    assert.ok(svg.includes('<svg') && svg.includes('gun-sil-svg'), `${w.code} missing SVG silhouette`);
  }
  for (const c of CATEGORY_ORDER) {
    assert.ok((perCat[c] ?? 0) >= 6, `category ${c} should have at least 6 weapons`);
  }
});

test('Optical scopes mark AWP, SVD, SV-98, VSS and other snipers for full-screen reticle mode', () => {
  const awp = WEAPON_CATALOG.find((w) => w.code === 'AWP')!;
  const svd = WEAPON_CATALOG.find((w) => w.code === 'SVD')!;
  const sv98 = WEAPON_CATALOG.find((w) => w.code === 'SV-98')!;
  const vss = WEAPON_CATALOG.find((w) => w.code === 'VSS')!;
  const ak = WEAPON_CATALOG.find((w) => w.code === 'AK-74M')!;

  assert.equal(isOpticalScope(awp.scopeType), true);
  assert.equal(isOpticalScope(svd.scopeType), true);
  assert.equal(isOpticalScope(sv98.scopeType), true);
  assert.equal(isOpticalScope(vss.scopeType), true);
  assert.equal(isOpticalScope(ak.scopeType), false);
});

test('Survival Zone and Camp Defense rewards grant balanced JT, crystals, and XP', () => {
  const avg = getAverageShopWeaponPriceJt();
  assert.ok(avg >= 1800 && avg <= 3800, `average gun cost ${avg}`);

  const zoneReward = computeRaidReward('zone', 1, 3, false);
  assert.ok(zoneReward.totalJt >= 400);
  assert.ok(zoneReward.xpEarned >= 120);

  const defenseReward = computeRaidReward('defense', 6, 0, true);
  assert.ok(defenseReward.totalJt >= 600);
  assert.ok(defenseReward.xpEarned >= 240);
  assert.ok(defenseReward.adBonusJt >= Math.round(defenseReward.totalJt * 0.5));
});

test('Initial WeaponState supports all 50 weapons and applies upgrade + player solo bonuses', () => {
  const ws = createInitialWeaponState([8, 0, 26, 42]);
  assert.equal(ws.active, 8);
  assert.equal(Object.keys(ws.mag).length, 50);

  const baseAwp = getEffectiveWeaponStats(42);
  const maxAwp = getEffectiveWeaponStats(
    42,
    { damage: 5, mag: 5, stability: 5 },
    'ru',
    { damageMult: 1.25, reloadSpeedMult: 1.2 }
  );
  assert.ok(maxAwp.damagePerPellet > baseAwp.damagePerPellet * 1.8);
  assert.ok(maxAwp.magSize > baseAwp.magSize);
  assert.ok(maxAwp.spreadHip < baseAwp.spreadHip);
  assert.ok(maxAwp.reloadTime < baseAwp.reloadTime);
});
