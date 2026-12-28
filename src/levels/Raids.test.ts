import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFENSE_ZONES, STORY_ZONES, SURVIVAL_ZONES, getLevelById } from './index';

test('All 6 Survival Zones contain zero legacy mercenaries and have unique IDs 1..6', () => {
  const legacyMercKinds = new Set(['guard', 'breacher', 'rifleman', 'heavy']);
  assert.equal(SURVIVAL_ZONES.length, 6);
  assert.equal(STORY_ZONES.length, 5);
  assert.equal(DEFENSE_ZONES.length, 1);

  const ids = new Set(SURVIVAL_ZONES.map((z) => z.id));
  assert.equal(ids.size, 6);

  for (const lvl of SURVIVAL_ZONES) {
    assert.ok(lvl.id >= 1 && lvl.id <= 6);
    for (const e of lvl.enemies) {
      assert.equal(legacyMercKinds.has(e.kind), false, `Zone ${lvl.code} must NEVER spawn legacy mercenary ${e.kind}`);
    }
    assert.ok(lvl.floors.length >= 1, `Zone ${lvl.code} needs floor geometry`);
  }
});

test('Mines, Village, City and Mountain Citadel spawn Tyrant bosses, found weapon caches and companions', () => {
  const foundWeapons = SURVIVAL_ZONES.flatMap((z) => z.interactables.filter((i) => i.kind === 'weapon_cache'));
  const rescueCompanions = SURVIVAL_ZONES.flatMap((z) => z.interactables.filter((i) => i.kind === 'survivor_npc'));

  assert.ok(foundWeapons.length >= 5, `Expected >= 5 abandoned weapon caches across zones, got ${foundWeapons.length}`);
  assert.equal(rescueCompanions.length, 5, 'Expected 5 rescueable companions across the campaign zones');

  const zone4 = getLevelById(4);
  const zone5 = getLevelById(5);
  assert.ok(zone4.enemies.some((e) => e.kind === 'boss_tyrant'), 'Zone 4 deep mine must feature a Tyrant boss');
  assert.ok(zone5.enemies.some((e) => e.kind === 'boss_tyrant'), 'Zone 5 mountain citadel must feature Apex Tyrant boss');
  assert.ok(zone4.floors.some((f) => f.mat === 'mud'), 'Zone 4 deep mine must feature mud floors');
});

test('Zone 6 Camp Defense has palisade fortifications, turrets and finite horde waves', () => {
  const camp = getLevelById(6);
  assert.equal(camp.isCampDefense, true);
  assert.equal(camp.modeKind, 'defense');
  assert.ok((camp.campTurrets?.length ?? 0) >= 4, 'Camp Defense needs >= 4 watchtower turret mounts');
  assert.ok(camp.horde && (camp.horde.targetWaves ?? 0) >= 4, 'Camp Defense must run multi-wave horde defense');
});
