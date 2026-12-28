import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PhysicsWorld } from './Physics';

test('PhysicsWorld blocks LOS and raycastShot when origin pokes inside a solid sight-blocking box', () => {
  const pw = new PhysicsWorld();
  pw.addBox({
    minX: -2,
    maxX: 2,
    minY: 0,
    maxY: 3,
    minZ: -1,
    maxZ: 1,
    surface: 'concrete',
    penetrable: false,
    blocksMovement: true,
    blocksSight: true,
  });
  pw.rebuildSpatialIndex();

  const insideOrigin = new THREE.Vector3(0, 1.5, 0.8);
  const playerEye = new THREE.Vector3(0, 1.5, 8);
  assert.equal(pw.hasLineOfSight(insideOrigin, playerEye), false);

  const dir = playerEye.clone().sub(insideOrigin).normalize();
  const hit = pw.raycastWorldOnly(insideOrigin, dir, 20);
  if (!hit) {
    assert.fail('Expected solid wall hit when ray starts inside wall');
  }
  assert.equal(hit.t, 0);
});

test('PhysicsWorld blocks vertical LOS through ground and elevated floor slabs', () => {
  const pw = new PhysicsWorld();
  assert.equal(pw.hasLineOfSight(new THREE.Vector3(0, 1.5, 0), new THREE.Vector3(0, -1.5, 0)), false);

  pw.addFloor(-5, 5, -5, 5, 3.6, 'metal');
  pw.addBox({
    minX: -5,
    maxX: 5,
    minY: 3.36,
    maxY: 3.59,
    minZ: -5,
    maxZ: 5,
    surface: 'metal',
    penetrable: false,
    blocksMovement: true,
    blocksSight: true,
  });
  pw.rebuildSpatialIndex();

  assert.equal(pw.hasLineOfSight(new THREE.Vector3(0, 1.4, 0), new THREE.Vector3(0, 5.1, 0)), false);
  assert.equal(pw.getCeilingAt(0, 0, 0), 3.36);

  // Spatial collision resolution keeps player outside wall bounds
  const pos = new THREE.Vector3(0, 0, 0);
  pw.addBox({
    minX: 4,
    maxX: 6,
    minY: 0,
    maxY: 3,
    minZ: -2,
    maxZ: 2,
    surface: 'concrete',
    penetrable: false,
    blocksMovement: true,
    blocksSight: true,
  });
  pw.rebuildSpatialIndex();
  pw.resolveMove(pos, 4.2, 0, 0.36, 1.72);
  assert.ok(pos.x <= 4 - 0.359, `Expected resolved X <= 3.64, got ${pos.x}`);
});
