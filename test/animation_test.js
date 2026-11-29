// Switching animations back and forth must never leave a character with no active pose
import assert from 'node:assert';
import * as THREE from 'three';
import { crossFade } from '../src/core/crossFade.js';

const root = new THREE.Object3D();
root.name = 'bone';
const mixer = new THREE.AnimationMixer(root);
const clip = (name) => new THREE.AnimationClip(name, 1, [
  new THREE.NumberKeyframeTrack('bone.position[x]', [0, 1], [0, 1])
]);
const actions = { idle: mixer.clipAction(clip('idle')), run: mixer.clipAction(clip('run')) };

let current = actions.idle;
current.play();

const weight = () => Object.values(actions)
  .reduce((sum, a) => sum + (a.isRunning() ? a.getEffectiveWeight() : 0), 0);

for (const name of ['run', 'idle', 'run', 'idle', 'run']) {
  crossFade(current, actions[name]);
  current = actions[name];
  for (let i = 0; i < 30; i++) mixer.update(1 / 60);
  assert(current.getEffectiveWeight() > 0.99, `${name} must be fully blended in`);
  assert(weight() > 0.99, `character must keep a pose after switching to ${name}`);
}

// Changing direction again before the previous blend finished
crossFade(current, actions.idle);
mixer.update(0.05);
crossFade(actions.idle, actions.run);
for (let i = 0; i < 30; i++) mixer.update(1 / 60);
assert(actions.run.getEffectiveWeight() > 0.99, 'interrupted blend must still finish');

console.log('Animation blend tests passed.');
