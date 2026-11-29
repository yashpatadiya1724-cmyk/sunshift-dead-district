// Zombies must keep the model's texture through tinting, freeze, hit flash and dawn fade
import assert from 'node:assert';
import * as THREE from 'three';
import { Zombie } from '../src/entities/Zombie.js';
import { assets } from '../src/core/Assets.js';
import { CONFIG } from '../src/config.js';

const texture = new THREE.Texture();
const source = new THREE.MeshStandardMaterial({ map: texture });
assets.getInstance = () => {
  const group = new THREE.Group();
  group.add(new THREE.SkinnedMesh(new THREE.BoxGeometry(), source));
  return group;
};

globalThis.window = {}; // Zombie reads the running game from window

const scene = new THREE.Scene();
const spawn = (type, isNight = false) =>
  new Zombie(scene, new THREE.Vector3(), null, CONFIG.enemies[type], isNight);
const player = { mesh: new THREE.Group() };
player.mesh.position.set(50, 0, 0);

const normal = spawn('normal');
const runner = spawn('runner');
const brute = spawn('brute');
const body = (z) => z.skinnedMesh.material;

for (const z of [normal, runner, brute]) {
  assert.strictEqual(body(z).map, texture, `${z.typeKey} must show the model texture`);
}
assert.strictEqual(body(normal).color.getHex(), 0xffffff, 'normal zombie keeps its real colours');
assert.notStrictEqual(body(runner).color.getHex(), body(brute).color.getHex(), 'types stay tellable apart');
assert.strictEqual(body(spawn('runner')), body(runner), 'one shared material per type');

const original = body(runner);
runner.freeze(0.1);
assert.notStrictEqual(body(runner), original, 'frozen zombie changes colour');
assert.strictEqual(body(runner).map, texture);

runner.takeDamage(1);
await new Promise(resolve => setTimeout(resolve, 120));
assert.notStrictEqual(body(runner), original, 'hit flash must return to the frozen colour');

runner.update(0.2, player, false, []);
assert.strictEqual(body(runner), original, 'colours return after the freeze');

const night = spawn('normal', true);
night.startDawnFade();
night.update(0.5, player, false, []);
assert(body(night).transparent && body(night).opacity < 1, 'night zombie fades out');
assert.strictEqual(body(night).map, texture);
assert(!body(normal).transparent && body(normal).opacity === 1, 'other zombies stay solid');

night.takeDamage(1);
await new Promise(resolve => setTimeout(resolve, 120));
assert(body(night).transparent, 'hit flash must not undo the fade');

console.log('Zombie material tests passed.');
process.exit(0);
