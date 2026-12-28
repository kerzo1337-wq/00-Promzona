import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMP_MAX_LEVEL,
  COMPANION_CATALOG,
  DEV_MODE_CODE,
  MAX_DEPLOYED_COMPANIONS,
  MAX_STAGES,
  SaveManager,
} from './SaveManager';
import { WEAPON_COUNT } from '../gameplay/WeaponCatalog';

test('Developer mode code 4829 unlocks all 6 survival zones, 5 companions, maxed camp and 50 weapons', () => {
  assert.equal(DEV_MODE_CODE, '4829');
  assert.equal(MAX_STAGES, 6);

  const mgr = new SaveManager();
  mgr.reset();

  assert.equal(mgr.isDevMode(), false);
  assert.equal(mgr.isStageUnlocked(3), false);
  assert.equal(mgr.isWeaponOwned(49), false);
  assert.equal(mgr.activateDevCode('0000'), false);

  assert.equal(mgr.activateDevCode('4829'), true);
  assert.equal(mgr.isDevMode(), true);
  for (let s = 1; s <= MAX_STAGES; s++) {
    assert.equal(mgr.isStageUnlocked(s), true);
  }
  for (let w = 0; w < WEAPON_COUNT; w++) {
    assert.equal(mgr.isWeaponOwned(w), true);
    assert.equal(mgr.getWeaponUpgrades(w).damage, 5);
  }
  assert.equal(mgr.getRecruitedCompanions().length, COMPANION_CATALOG.length);
  assert.equal(mgr.getCampState().turrets, CAMP_MAX_LEVEL);
  assert.ok(mgr.getCredits() >= 999999);
  assert.ok(mgr.getCrystals() >= 9999);

  mgr.deactivateDevMode();
  assert.equal(mgr.isDevMode(), false);
});

test('Solo XP leveling, found weapon unlocking, 5 companions (max 4 deployed) and camp upgrades work cleanly', () => {
  const mgr = new SaveManager();
  mgr.reset();

  const initialLv = mgr.getLevel();
  assert.equal(initialLv, 1);

  const lvRes = mgr.addXp(650);
  assert.equal(lvRes.leveledUp, true);
  assert.ok(mgr.getLevel() >= 3);
  assert.equal(mgr.isStageUnlocked(2), true);

  assert.equal(mgr.unlockFoundWeapon(24), true);
  assert.equal(mgr.isWeaponOwned(24), true);

  for (const comp of COMPANION_CATALOG) {
    assert.equal(mgr.recruitCompanion(comp.id), true);
  }
  assert.equal(mgr.getRecruitedCompanions().length, 5);
  assert.equal(mgr.getDeployedCompanions().length, MAX_DEPLOYED_COMPANIONS);
  assert.equal(mgr.toggleDeployCompanion(COMPANION_CATALOG[4].id), false);

  assert.equal(mgr.upgradeCampModule('turrets'), true);
  assert.equal(mgr.getCampState().turrets, 2);
});
