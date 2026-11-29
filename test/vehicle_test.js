// Vehicle collider: turning beside a wall must never trap the car
import assert from 'node:assert';
import * as THREE from 'three';
import { Vehicle } from '../src/entities/Vehicle.js';

// Exercise the real driving code without building a scene
const car = Object.create(Vehicle.prototype);
Object.assign(car, {
  mesh: new THREE.Group(), headlights: [], wheels: [], isDestroyed: false, isOccupied: true,
  speed: 0, yaw: 0, health: 100, sound: null, colliderHalfWidth: 1.05, colliderHalfLength: 2.4,
  onBuildingCrash() {}, checkZombieRoadkill() {}
});
// Wall running along Z, 1.2 m from the car centre (clear of the 1.05 m half width)
const walls = [{ min: { x: 1.2, z: -50 }, max: { x: 5, z: 50 } }];
const input = (...keys) => ({ isKey: (k) => keys.includes(k) });

for (let i = 0; i < 120; i++) car.update(1 / 60, input('KeyW', 'KeyA'), walls, [], false);
assert(!car.checkCarCollision(car.mesh.position, walls), 'Car must never end up inside a wall');

const startZ = car.mesh.position.z;
car.speed = 0;
for (let i = 0; i < 120; i++) car.update(1 / 60, input('KeyS'), walls, [], false);
assert(car.mesh.position.z < startZ - 1, 'Car must still be able to reverse away');

console.log('Vehicle collision tests passed.');
