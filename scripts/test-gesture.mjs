// Unit tests for the hand-gesture logic (no camera needed): `npm test`
import assert from "node:assert/strict";
import { isPointing, FingerScroller } from "../src/gesture.js";

// A synthetic right hand, fingers pointing up in a normalized camera frame (y grows downward).
const hand = ({ index = "out", others = "in", tipY = 0.45, rotate = 0 } = {}) => {
  const lm = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.9, z: 0 }));
  const set = (i, x, y) => (lm[i] = { x, y, z: 0 });
  lm[0] = { x: 0.5, y: 0.9, z: 0 }; // wrist
  // finger = [mcp, pip, dip, tip]; extended reaches far from the wrist, folded comes back toward it
  const finger = (ids, x, ext) => {
    const [mcp, pip, dip, tip] = ids;
    set(mcp, x, 0.68);
    set(pip, x, 0.58);
    if (ext) {
      set(dip, x, tipY + 0.07);
      set(tip, x, tipY);
    } else {
      set(dip, x, 0.66);
      set(tip, x, 0.7);
    }
  };
  finger([5, 6, 7, 8], 0.42, index === "out");
  finger([9, 10, 11, 12], 0.48, others === "out");
  finger([13, 14, 15, 16], 0.54, others === "out");
  finger([17, 18, 19, 20], 0.6, others === "out");
  if (!rotate) return lm;
  const a = (rotate * Math.PI) / 180;
  return lm.map(({ x, y, z }) => ({
    x: 0.5 + (x - 0.5) * Math.cos(a) - (y - 0.5) * Math.sin(a),
    y: 0.5 + (x - 0.5) * Math.sin(a) + (y - 0.5) * Math.cos(a),
    z,
  }));
};

// --- pose detection
assert.equal(isPointing(hand()), true, "index out, others folded → pointing");
assert.equal(isPointing(hand({ others: "out" })), false, "open hand is not pointing");
assert.equal(isPointing(hand({ index: "in" })), false, "fist is not pointing");
assert.equal(isPointing(hand({ rotate: 90 })), true, "pointing is detected whatever the hand's orientation");
assert.equal(isPointing(hand({ rotate: 200 })), true, "…even upside down");
assert.equal(isPointing(null), false);
assert.equal(isPointing([]), false);

// --- control law
const run = (ys) => {
  const s = new FingerScroller();
  return ys.map((y) => s.update(hand({ tipY: y })));
};
const ramp = (from, to, n) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1));

let steps = run(ramp(0.6, 0.3, 20));
assert.ok(
  steps.slice(0, 2).every((v) => v === 0),
  "no movement while the pose settles",
);
assert.ok(steps.reduce((a, b) => a + b, 0) > 0.8, "finger moving UP moves forward in time");
assert.ok(
  steps.every((v) => v >= 0 && v <= 0.35),
  "steps are non-negative and capped",
);

steps = run(ramp(0.3, 0.6, 20));
assert.ok(steps.reduce((a, b) => a + b, 0) < -0.8, "finger moving DOWN moves back");

steps = run(Array(15).fill(0.45));
assert.ok(
  steps.every((v) => v === 0),
  "a still finger moves nothing (no drift)",
);

steps = run(ramp(0.5, 0.5 + 0.0012 * 14, 15));
assert.ok(
  steps.every((v) => v === 0),
  "sensor jitter under the dead zone is ignored",
);

// losing the pose resets: coming back must not "jump" from the old position
const s = new FingerScroller();
for (const y of ramp(0.7, 0.5, 10)) s.update(hand({ tipY: y }));
for (let i = 0; i < 6; i++) s.update(hand({ others: "out" })); // open hand → lost
const first = s.update(hand({ tipY: 0.2 }));
assert.equal(first, 0, "after losing the pose, the first frame never jumps");

console.log("✓ gesture logic: all tests passed");
