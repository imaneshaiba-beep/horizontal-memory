import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { LinearFilter, SRGBColorSpace, TextureLoader } from "three";
import WebGLErrorBoundary from "@/components/WebGLErrorBoundary.jsx";

const SCROLL_SENSITIVITY = 0.0012; // slides per pixel of wheel delta
const DRAG_SENSITIVITY = 0.0028; // slides per pixel of pointer drag

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

// Scrubbed transition: a wavy wipe travels down the screen, the older memory (A) entering from the top
// while the newer one (B) leaves. Chromatic split + a hint of zoom follow the edge.
const fragmentShader = `
  uniform sampler2D uA;
  uniform sampler2D uB;
  uniform float uAspectA;
  uniform float uAspectB;
  uniform float uView;
  uniform float uT;
  uniform float uAgeA;
  uniform float uAgeB;
  uniform float uGrain;
  uniform float uSeed;
  uniform float uTime;
  uniform vec2 uPointer;
  uniform vec2 uFocA;
  uniform vec2 uFocB;
  uniform float uCalm;
  varying vec2 vUv;

  float hash(vec2 p) {
    p = fract(p * vec2(443.897, 441.423));
    p += dot(p, p.yx + 19.19);
    return fract((p.x + p.y) * p.x);
  }

  vec2 cover(vec2 uv, float imgAspect, float zoom, vec2 focus) {
    vec2 scale = vec2(1.0);
    if (imgAspect > uView) scale.x = uView / imgAspect;
    else scale.y = imgAspect / uView;
    scale /= zoom;
    // slide the cropped window toward the focal point (never past the picture's edge)
    return (uv - 0.5) * scale + 0.5 + (focus - 0.5) * (1.0 - scale);
  }

  vec3 grade(vec3 c, float age) {
    float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c = mix(vec3(lum), c, 1.22 - age * 0.15);          // older memories lose colour
    c *= mix(vec3(1.0), vec3(0.94, 0.98, 1.04), age);   // ... drift cold
    return c * (1.0 - age * 0.07);                       // ... and dim
  }

  void main() {
    float wipe = uT;                                   // 1 = newer fully shown, 0 = older fully shown
    float wave = sin(vUv.x * 7.0 + uTime * 1.4 * (1.0 - uCalm)) * 0.018 + sin(vUv.x * 19.0 - uTime * 2.1 * (1.0 - uCalm)) * 0.006;
    float amp = sin(3.14159265 * uT) * (1.0 - uCalm);   // strongest mid-transition (none when calm)
    float edge = wipe + wave * amp;
    float d = vUv.y - edge;                            // < 0: below the edge (newer), > 0: above (older)
    float band = 1.0 - smoothstep(0.0, 0.22, abs(d));

    vec2 shift = vec2(0.0, 1.0) * band * amp * 0.035;
    float zA = 1.04 + (1.0 - uT) * 0.06;
    float zB = 1.04 + uT * 0.06;
    vec2 par = uPointer * 0.012 * (1.0 - uCalm);

    vec2 uvA = cover(vUv + shift - par, uAspectA, zA, uFocA);
    vec2 uvB = cover(vUv - shift - par, uAspectB, zB, uFocB);
    float ca = band * amp * 0.012;                     // chromatic aberration along the edge

    vec3 colA = vec3(texture2D(uA, uvA + vec2(0.0, ca)).r, texture2D(uA, uvA).g, texture2D(uA, uvA - vec2(0.0, ca)).b);
    vec3 colB = vec3(texture2D(uB, uvB + vec2(0.0, ca)).r, texture2D(uB, uvB).g, texture2D(uB, uvB - vec2(0.0, ca)).b);
    colA = grade(colA, uAgeA);
    colB = grade(colB, uAgeB);

    float m = smoothstep(-0.004, 0.004, d);            // 0 below the edge -> B, 1 above -> A
    vec3 rgb = mix(colB, colA, m);
    rgb += exp(-abs(d) * 90.0) * amp * 0.22;           // thin light along the edge

    float g = hash(vUv * vec2(1100.0, 700.0) + uSeed) - 0.5;
    rgb += g * uGrain;
    gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), 1.0);
  }
`;

function imageAspect(texture) {
  const image = texture.image;

  const width = image?.naturalWidth ?? image?.width ?? 1;
  const height = image?.naturalHeight ?? image?.height ?? 1;
  return width / Math.max(height, 1);
}

const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

function ReelScene({ items, target, lastInteraction, smoothing, grain, calm, onFocusChange }) {
  const textures = useLoader(
    TextureLoader,
    items.map((item) => item.src),
  );
  const { gl, viewport, pointer } = useThree();
  const progress = useRef(target.current);
  const material = useRef(null);
  const lastFocus = useRef(-1);
  const seed = useRef({ t: 0, v: 0 });
  const time = useRef(0);
  const pos = useRef({ x: 0, y: 0 });

  const aspects = useMemo(() => textures.map(imageAspect), [textures]);
  const uniforms = useMemo(
    () => ({
      uA: { value: textures[0] ?? null },
      uB: { value: textures[0] ?? null },
      uAspectA: { value: 1.5 },
      uAspectB: { value: 1.5 },
      uView: { value: 1.6 },
      uT: { value: 0 },
      uAgeA: { value: 0 },
      uAgeB: { value: 0 },
      uGrain: { value: grain },
      uSeed: { value: 0 },
      uTime: { value: 0 },
      uCalm: { value: 0 },
      uFocA: { value: [0.5, 0.5] },
      uFocB: { value: [0.5, 0.5] },
      uPointer: { value: [0, 0] },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [textures],
  );

  useEffect(() => {
    textures.forEach((texture) => {
      texture.colorSpace = SRGBColorSpace;
      texture.minFilter = LinearFilter;
      texture.magFilter = LinearFilter;
      texture.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
      texture.needsUpdate = true;
    });
  }, [gl, textures]);

  useFrame((_state, delta) => {
    const n = items.length;
    const mat = material.current;
    if (!mat) return;

    // Settle on the nearest memory once the user lets go.
    if (performance.now() - lastInteraction.current > 380) {
      target.current += (Math.round(target.current) - target.current) * Math.min(delta * 3.4, 1);
    }
    target.current = clamp(target.current, 0, n - 1);

    const frameScale = Math.min(delta * 60, 3);
    const ease = calm ? 0.35 : smoothing;
    progress.current += (target.current - progress.current) * (1 - Math.pow(1 - ease, frameScale));

    time.current += delta;
    seed.current.t += delta;
    if (seed.current.t > 0.1) {
      seed.current.t = 0;
      seed.current.v = Math.random() * 100;
    }
    pos.current.x += (pointer.x - pos.current.x) * 0.06;
    pos.current.y += (pointer.y - pos.current.y) * 0.06;

    const p = progress.current;
    const i0 = clamp(Math.floor(p), 0, n - 1); // older slide
    const i1 = clamp(i0 + 1, 0, n - 1); // newer slide
    const t = i0 === i1 ? 0 : p - i0;

    const u = mat.uniforms;
    u.uA.value = textures[i0];
    u.uB.value = textures[i1];
    u.uFocA.value = items[i0]?.focus ?? [0.5, 0.5];
    u.uFocB.value = items[i1]?.focus ?? [0.5, 0.5];
    u.uAspectA.value = aspects[i0];
    u.uAspectB.value = aspects[i1];
    u.uView.value = viewport.width / viewport.height;
    u.uT.value = t;
    u.uAgeA.value = 1 - i0 / Math.max(n - 1, 1);
    u.uAgeB.value = 1 - i1 / Math.max(n - 1, 1);
    u.uGrain.value = calm ? 0 : grain;
    u.uCalm.value = calm ? 1 : 0;
    u.uSeed.value = seed.current.v;
    u.uTime.value = time.current;
    u.uPointer.value[0] = pos.current.x;
    u.uPointer.value[1] = pos.current.y;

    const focus = clamp(Math.round(p), 0, n - 1);
    if (focus !== lastFocus.current) {
      lastFocus.current = focus;
      onFocusChange?.(focus);
    }
  });

  return (
    <mesh scale={[viewport.width, viewport.height, 1]} frustumCulled={false}>
      <planeGeometry args={[1, 1]} />
      <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} />
    </mesh>
  );
}

/**
 * Full-screen WebGL reel of photographs.
 *
 * @param items          `{ src, focus? }[]`, oldest first. `focus` is the [x, y] point (0–1) kept in frame when cropping.
 * @param smoothing      motion smoothing, between 0 and 1
 * @param grain          film grain intensity
 * @param calm           reduced motion: no wave, no parallax, no grain, quick settle
 * @param fallback       shown instead of the scene if WebGL fails at runtime
 * @param apiRef         receives `{ step(n), goTo(i) }` so buttons and the keyboard can move the reel
 * @param onFocusChange  called with the index of the memory on screen
 */
export function MemoryReel({
  items,
  className = "",
  smoothing = 0.085,
  grain = 0.05,
  initialProgress = 0,
  calm = false,
  fallback,
  apiRef,
  onFocusChange,
}) {
  const target = useRef(initialProgress);
  const lastInteraction = useRef(0);
  const drag = useRef(null);

  const nudge = (amount) => {
    lastInteraction.current = performance.now();
    target.current += amount;
  };

  useEffect(() => {
    if (!apiRef) return;
    apiRef.current = {
      step: nudge,
      goTo: (index) => {
        lastInteraction.current = performance.now();
        target.current = index;
      },
    };
    return () => {
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiRef]);

  // Wheel up = back in time. Each event is capped so a hard flick can't skip the whole reel.
  const handleWheel = (event) => {
    nudge(Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 140) * SCROLL_SENSITIVITY);
  };

  // Touch / mouse drag: pulling down (like scrolling up) goes back in time.
  const handlePointerDown = (event) => {
    drag.current = { y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const handlePointerMove = (event) => {
    if (!drag.current) return;
    nudge(-(event.clientY - drag.current.y) * DRAG_SENSITIVITY);
    drag.current.y = event.clientY;
  };
  const handlePointerUp = () => {
    drag.current = null;
  };

  if (!items.length) return null;

  return (
    <div
      aria-hidden="true"
      className={`touch-none overflow-hidden outline-none ${className}`}
      onWheel={handleWheel}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <div className="absolute inset-0">
          <Canvas
            dpr={[1, 1.75]}
            orthographic
            camera={{ position: [0, 0, 5], zoom: 1, near: 0.1, far: 20 }}
            gl={{ alpha: false, antialias: false, powerPreference: "high-performance" }}
          >
            <Suspense fallback={null}>
              <ReelScene
                items={items}
                target={target}
                lastInteraction={lastInteraction}
                smoothing={smoothing}
                grain={grain}
                calm={calm}
                onFocusChange={onFocusChange}
              />
            </Suspense>
          </Canvas>
        </div>
      </WebGLErrorBoundary>
    </div>
  );
}
