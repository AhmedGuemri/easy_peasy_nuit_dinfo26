import * as THREE from 'three';

let listener: THREE.AudioListener | null = null;
let noiseBuffer: AudioBuffer | null = null;

/**
 * The ear for 3D sound, attached to the player's camera. Created on first use, which
 * happens after a click or key press, so browsers let its AudioContext start.
 */
export function getListener(camera: THREE.Camera): THREE.AudioListener {
  if (!listener) listener = new THREE.AudioListener();
  if (listener.parent !== camera) camera.add(listener);
  return listener;
}

/** Two seconds of soft static, looped by a TV that has no video file yet. */
export function getNoiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const length = ctx.sampleRate * 2;
  noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  let smooth = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    smooth = 0.85 * smooth + 0.15 * white;
    data[i] = smooth * 1.6 + white * 0.12;
  }
  return noiseBuffer;
}
