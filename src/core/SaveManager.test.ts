import test from 'node:test';
import assert from 'node:assert/strict';
import { DEV_MODE_CODE, MAX_STAGES, SaveManager } from './SaveManager';
import { WEAPON_COUNT } from '../gameplay/WeaponCatalog';

test('Developer mode code 4829 unlocks all 8 stages, all 50 weapons, upgrades, and test currency', () => {
  assert.equal(DEV_MODE_CODE, '4829');
  assert.equal(MAX_STAGES, 8);

  const mgr = new SaveManager();
  mgr.reset();

  assert.equal(mgr.isDevMode(), false);
  assert.equal(mgr.isStageUnlocked(3), false);
  assert.equal(mgr.isWeaponOwned(49), false);

  assert.equal(mgr.activateDevCode('0000'), false);
  assert.equal(mgr.isDevMode(), false);

  assert.equal(mgr.activateDevCode('4829'), true);
  assert.equal(mgr.isDevMode(), true);
  for (let s = 1; s <= MAX_STAGES; s++) {
    assert.equal(mgr.isStageUnlocked(s), true);
  }
  for (let w = 0; w < WEAPON_COUNT; w++) {
    assert.equal(mgr.isWeaponOwned(w), true);
    assert.equal(mgr.getWeaponUpgrades(w).damage, 5);
  }
  assert.ok(mgr.getCredits() >= 999999);
  assert.ok(mgr.getCrystals() >= 9999);

  mgr.deactivateDevMode();
  assert.equal(mgr.isDevMode(), false);
});
