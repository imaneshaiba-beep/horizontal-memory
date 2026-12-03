// Hand navigation with MediaPipe — optional, opt-in, 100 % local, and deliberately invisible:
// the camera image is never drawn anywhere. Everything (WASM + model) is served by this site.
//
//   Point the index finger at the camera, then move it up or down: the memories follow, exactly
//   like a finger dragging on a touch screen. Fold the finger away and the control pauses.

const BASE = typeof import.meta.env !== "undefined" ? import.meta.env.BASE_URL : "./";

const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z ?? 0) - (b.z ?? 0));

/**
 * "Pointing" pose from the 21 MediaPipe landmarks: index finger extended, the other three folded.
 * Uses distances to the wrist, so it works whatever the orientation of the hand.
 */
export function isPointing(lm) {
  if (!lm || lm.length < 21) return false;
  const wrist = lm[0];
  const reach = (tip, pip) => dist(lm[tip], wrist) / Math.max(dist(lm[pip], wrist), 1e-6);
  const indexOut = reach(8, 6) > 1.12;
  const othersIn = reach(12, 10) < 1.02 && reach(16, 14) < 1.02 && reach(20, 18) < 1.02;
  return indexOut && othersIn;
}

/**
 * Turns the index fingertip's vertical motion into a number of slides to move.
 * Positive = forward in time. Steady pose required before anything moves; jitter is ignored.
 */
export class FingerScroller {
  constructor({ gain = 7, dead = 0.002, maxStep = 0.35, settle = 3, lose = 5 } = {}) {
    Object.assign(this, { gain, dead, maxStep, settle, lose });
    this.reset();
  }

  reset() {
    this.y = null;
    this.held = 0;
    this.missed = 0;
  }

  update(landmarks) {
    if (!isPointing(landmarks)) {
      if (++this.missed >= this.lose) this.reset();
      return 0;
    }
    this.missed = 0;
    const y = landmarks[8].y; // 0 = top of the camera frame, 1 = bottom
    if (this.y === null) this.y = y;
    if (++this.held < this.settle) {
      this.y = y;
      return 0;
    }
    const smooth = this.y + (y - this.y) * 0.6;
    const dy = smooth - this.y;
    this.y = smooth;
    if (Math.abs(dy) < this.dead) return 0;
    return Math.max(-this.maxStep, Math.min(this.maxStep, -dy * this.gain)); // finger up → forward
  }
}

/**
 * Asks for the camera, loads MediaPipe on demand, then calls `onStep(slides)` as the finger moves.
 * Resolves to `{ stop }`. Throws if the camera is refused or MediaPipe cannot start.
 */
export async function startHandControl({ onStep, onEnd }) {
  if (!navigator.mediaDevices?.getUserMedia) throw new Error("unsupported");

  const stream = await navigator.mediaDevices.getUserMedia({
    video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 } },
    audio: false,
  });

  // The video only feeds the model: it is off-screen, invisible, hidden from assistive tech.
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.setAttribute("aria-hidden", "true");
  video.style.cssText = "position:fixed;left:-9999px;top:0;width:1px;height:1px;opacity:0;pointer-events:none";
  document.body.appendChild(video);
  video.srcObject = stream;

  let landmarker = null;
  let raf = 0;
  let stopped = false;

  const stop = (notify = false) => {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(raf);
    document.removeEventListener("visibilitychange", onVisibility);
    stream.getTracks().forEach((t) => t.stop());
    video.srcObject = null;
    video.remove();
    try {
      landmarker?.close();
    } catch {
      /* already closed */
    }
    if (notify) onEnd?.();
  };

  // Never keep the camera on in the background.
  const onVisibility = () => document.hidden && stop(true);
  document.addEventListener("visibilitychange", onVisibility);

  try {
    await video.play();
    const { FilesetResolver, HandLandmarker } = await import("@mediapipe/tasks-vision");
    const root = new URL(`${BASE}mediapipe/`, document.baseURI).href;
    const fileset = await FilesetResolver.forVisionTasks(`${root}wasm`);
    const make = (delegate) =>
      HandLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${root}hand_landmarker.task`, delegate },
        runningMode: "VIDEO",
        numHands: 1,
        minHandDetectionConfidence: 0.6,
        minHandPresenceConfidence: 0.6,
        minTrackingConfidence: 0.5,
      });
    try {
      landmarker = await make("GPU");
    } catch {
      landmarker = await make("CPU");
    }
  } catch (error) {
    stop();
    throw error;
  }

  const scroller = new FingerScroller();
  let lastTime = -1;
  let lastRun = 0;
  const loop = (now) => {
    if (stopped) return;
    raf = requestAnimationFrame(loop);
    if (now - lastRun < 33 || video.readyState < 2 || video.currentTime === lastTime) return; // ~30 fps
    lastTime = video.currentTime;
    lastRun = now;
    const result = landmarker.detectForVideo(video, now);
    const slides = scroller.update(result.landmarks?.[0]);
    if (slides) onStep(slides);
  };
  raf = requestAnimationFrame(loop);

  return { stop: () => stop(false) };
}
