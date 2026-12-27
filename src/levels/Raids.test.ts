import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_LEVELS, CAMPAIGN_LEVELS, CONTRACT_LEVELS, RAID_LEVELS, getLevelById } from './index';

test('All 3 Muddy Horde Mines and 2 Drill Contracts contain zero mercenaries and valid crystal veins', () => {
  const mercKinds = new Set(['guard', 'breacher', 'rifleman', 'heavy']);
  assert.equal(RAID_LEVELS.length, 3);
  assert.equal(CONTRACT_LEVELS.length, 2);

  for (const lvl of [...RAID_LEVELS, ...CONTRACT_LEVELS]) {
    assert.ok(lvl.enemies.length >= 16, `${lvl.code} should have substantial initial zombie population`);
    for (const e of lvl.enemies) {
      assert.equal(mercKinds.has(e.kind), false, `Mine/Contract ${lvl.code} must NEVER contain mercenary ${e.kind}`);
    }
    const veins = lvl.interactables.filter((i) => i.kind === 'crystal_vein');
    assert.ok(veins.length >= 4, `${lvl.code} should have mineable crystal veins`);
    assert.ok(lvl.horde, `${lvl.code} must include a continuous horde spawner configuration`);
    assert.ok((lvl.horde?.spawnPoints.length ?? 0) >= 4, `${lvl.code} needs >= 4 horde tunnel spawn points`);
  }
});

test('Muddy Horde Mines (101..103) use muddy floors and narrow corridor horde settings', () => {
  for (const raidId of [101, 102, 103]) {
    const lvl = getLevelById(raidId);
    assert.equal(lvl.modeKind, 'raid');
    assert.ok(lvl.floors.some((f) => f.mat === 'mud'), `Mine ${raidId} must feature mud floors`);
    assert.ok((lvl.horde?.maxAlive ?? 0) >= 22, `Mine ${raidId} must support dense >=22 zombie hordes`);
  }
});

test('Campaign operations count is 8 and all IDs across ALL_LEVELS are unique', () => {
  assert.equal(CAMPAIGN_LEVELS.length, 8);
  const ids = new Set(ALL_LEVELS.map((l) => l.id));
  assert.equal(ids.size, ALL_LEVELS.length);
  for (const lvl of CAMPAIGN_LEVELS) {
    assert.ok(lvl.id >= 1 && lvl.id <= 8);
  }
});
