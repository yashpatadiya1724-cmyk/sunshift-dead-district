// All sounds must pass through the limiter on the master bus before reaching the speakers
import assert from 'node:assert';
import { Sound } from '../src/core/Sound.js';

const param = () => ({ value: 0, setValueAtTime(v) { this.value = v; } });
const node = (extra = {}) => ({ targets: [], connect(t) { this.targets.push(t); }, ...extra });

class FakeContext {
  constructor() {
    this.currentTime = 0;
    this.state = 'running';
    this.destination = node();
  }
  createGain() { return node({ gain: param() }); }
  createDynamicsCompressor() {
    return node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() });
  }
}

globalThis.window = { AudioContext: FakeContext };

const sound = new Sound();
sound.ensureContext();
const { masterGain, compressor, ctx } = sound;

assert.deepStrictEqual(masterGain.targets, [compressor], 'master gain must feed only the limiter');
assert.deepStrictEqual(compressor.targets, [ctx.destination], 'limiter must feed the output');
assert.strictEqual(compressor.threshold.value, -12);
assert(compressor.ratio.value >= 10, 'a high ratio makes it act as a limiter');

sound.ensureContext();
assert.strictEqual(sound.compressor, compressor, 'the audio chain is built once');

sound.setMasterVolume(0.8);
assert.strictEqual(masterGain.gain.value, 0.8, 'volume setting still works');

console.log('Sound routing tests passed.');
