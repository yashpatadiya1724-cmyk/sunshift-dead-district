// Blend from one animation action to another.
// A three.js action that has faded out is left disabled, so it must be reset before it
// can be faded in again; otherwise the model drops into its bind pose and stays there.
export function crossFade(prev, next, duration = 0.2) {
  next.reset();
  next.setEffectiveWeight(1);
  next.play();
  if (prev && prev !== next) next.crossFadeFrom(prev, duration, false);
}
