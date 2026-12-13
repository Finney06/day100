"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { currentFx, onFxChange } from "@/lib/display";

/**
 * A real-time glass "100": extruded, bevelled, refracting a glowing backdrop, with
 * dispersion and a thin-film shimmer. It swings in, then sways gently and leans toward
 * the pointer. Fills its parent. Falls back to a CSS "100" if WebGL isn't available.
 */
export default function GlassHundredScene({
  variant = "slide",
  className = "",
}: {
  /** "slide": the "100" sits high, copy goes below. "hero": centred, edges fade to the page. */
  variant?: "slide" | "hero";
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    // Lite effects (see lib/display): one pixel per screen pixel, and no idle motion.
    let lite = currentFx() === "lite";
    const ratio = () => Math.min(window.devicePixelRatio || 1, lite ? 1 : coarse ? 1.75 : 2);
    // Something changed that the next frame must show, even when holding still.
    let dirty = true;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      // No WebGL here: show the CSS "100" instead (on the next tick, not during the effect).
      queueMicrotask(() => setFailed(true));
      return;
    }
    renderer.setPixelRatio(ratio());
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    scene.environment = env;

    const cam = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    cam.position.set(0, 0, 29);

    // The backdrop the glass refracts: dark, with mint and violet light pools and a dot grid.
    const tex = backdropTexture(variant);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    back.position.z = -4;
    scene.add(back);

    const glass = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.035,
      transmission: 1,
      thickness: 0.9,
      ior: 1.52,
      dispersion: 0.45,
      iridescence: 0.7,
      iridescenceIOR: 1.32,
      iridescenceThicknessRange: [160, 560],
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      attenuationColor: new THREE.Color("#d8fff2"),
      attenuationDistance: 2.4,
      specularIntensity: 1,
      envMapIntensity: 1.6,
    });
    const ext = {
      depth: 0.46,
      bevelEnabled: true,
      bevelThickness: 0.17,
      bevelSize: 0.13,
      bevelSegments: coarse ? 8 : 14,
      curveSegments: coarse ? 48 : 80,
    };
    const geo = (s: THREE.Shape) => {
      const g = new THREE.ExtrudeGeometry(s, ext);
      g.translate(0, 0, -ext.depth / 2);
      g.computeVertexNormals();
      return g;
    };
    const H = 2.6;
    const pill = stadium(new THREE.Shape(), 0, 0, 0.54, H);
    const ring = stadium(new THREE.Shape(), 0, 0, 1.6, H);
    ring.holes.push(stadium(new THREE.Path(), 0, 0, 0.6, H - 1.0));
    const pillGeo = geo(pill);
    const ringGeo = geo(ring);
    const group = new THREE.Group();
    const one = new THREE.Mesh(pillGeo, glass);
    one.position.x = -2.12;
    const z1 = new THREE.Mesh(ringGeo, glass);
    z1.position.x = -0.53;
    const z2 = new THREE.Mesh(ringGeo, glass);
    z2.position.x = 1.59;
    const inner = new THREE.Group();
    inner.add(one, z1, z2);
    inner.position.x = 0.27; // centre the digits
    group.add(inner);
    scene.add(group);

    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(-4, 6, 8);
    const l1 = new THREE.PointLight(0x5ef2c2, 40);
    l1.position.set(-4, -1, 4);
    const l2 = new THREE.PointLight(0x8f7bff, 40);
    l2.position.set(4, 5, 3);
    scene.add(key, l1, l2);

    // Layout: fill the view with the backdrop, size the digits to the width.
    let baseY = 0;
    let baseScale = 1;
    const layout = () => {
      const w = Math.max(1, el.clientWidth);
      const h = Math.max(1, el.clientHeight);
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      cam.updateProjectionMatrix();
      const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
      const viewW = viewH * cam.aspect;
      const backH = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * (cam.position.z - back.position.z);
      back.scale.set(backH * cam.aspect * 1.04, backH * 1.04, 1);
      const widthFit = ((variant === "hero" ? 0.62 : 0.68) * viewW) / 5.6;
      const heightFit = (variant === "hero" ? 0.5 : 0.3) * viewH / 2.9;
      baseScale = Math.min(widthFit, heightFit);
      baseY = variant === "hero" ? 0 : viewH * 0.13;
      dirty = true;
    };
    layout();
    requestAnimationFrame(layout);
    const ro = new ResizeObserver(layout);
    ro.observe(el);

    // Pointer lean, eased.
    const target = { x: 0, y: 0 };
    const lean = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      target.x = THREE.MathUtils.clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1.4, 1.4);
      target.y = THREE.MathUtils.clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1.4, 1.4);
    };
    window.addEventListener("pointermove", onMove);

    const t0 = performance.now();
    let last = t0;
    // Clock for the idle sway; it stops while the glass holds still (and while off screen).
    let sway = reduce ? 10 : 0;
    let first = true;
    const easeOut = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
    const tick = () => {
      const now = performance.now();
      const t = reduce ? 10 : (now - t0) / 1000;
      // Lite: after the swing-in the glass holds still, and draws only when the pointer
      // leans it or the view changes, instead of on every frame.
      const still = lite && t >= 1.9;
      if (!still) sway += Math.min(now - last, 100) / 1000;
      last = now;
      const leaning = Math.abs(target.x - lean.x) > 0.002 || Math.abs(target.y - lean.y) > 0.002;
      if (still && !leaning && !dirty && !first) return;
      dirty = false;
      const e = easeOut(t / 1.8);
      lean.x += (target.x - lean.x) * 0.05;
      lean.y += (target.y - lean.y) * 0.05;
      const idleY = -0.3 + Math.sin(sway * 0.45) * 0.16;
      group.rotation.y = THREE.MathUtils.lerp(-1.5, idleY, e) + lean.x * 0.22;
      group.rotation.x = THREE.MathUtils.lerp(0.5, 0.1 + Math.sin(sway * 0.33) * 0.05, e) + lean.y * 0.12;
      group.position.y = baseY + Math.sin(sway * 0.9) * 0.07 * baseScale + (1 - e) * -0.8;
      group.scale.setScalar(baseScale * THREE.MathUtils.lerp(0.82, 1, e));
      renderer.render(scene, cam);
      if (first) {
        first = false;
        setReady(true);
      }
    };
    const offFx = onFxChange((fx) => {
      lite = fx === "lite";
      renderer.setPixelRatio(ratio());
      layout();
      if (reduce) tick();
    });
    // Set further down, for the animated path only; cleanup runs on both paths.
    const watch: { io?: IntersectionObserver } = {};
    if (reduce) {
      tick();
      const again = () => tick();
      ro.disconnect();
      const ro2 = new ResizeObserver(() => {
        layout();
        again();
      });
      ro2.observe(el);
      return () => {
        ro2.disconnect();
        cleanup();
      };
    }
    renderer.setAnimationLoop(tick);

    // Refraction is the costliest thing on the page: draw only while it can be seen.
    let shown = true;
    watch.io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting === shown) return;
        shown = entry.isIntersecting;
        renderer.setAnimationLoop(shown ? tick : null);
      },
      { rootMargin: "80px 0px" },
    );
    watch.io.observe(el);

    function cleanup() {
      offFx();
      watch.io?.disconnect();
      window.removeEventListener("pointermove", onMove);
      renderer.setAnimationLoop(null);
      pillGeo.dispose();
      ringGeo.dispose();
      glass.dispose();
      tex.dispose();
      env.dispose();
      (back.material as THREE.Material).dispose();
      back.geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    }
    return () => {
      ro.disconnect();
      cleanup();
    };
  }, [variant]);

  const mask =
    variant === "hero"
      ? "radial-gradient(closest-side at 50% 50%, #000 58%, transparent 100%)"
      : "linear-gradient(to bottom, #000 0%, #000 56%, transparent 82%)";

  return (
    <div
      ref={host}
      aria-hidden
      className={`absolute inset-0 transition-opacity duration-1000 ${ready || failed ? "opacity-100" : "opacity-0"} ${className}`}
      style={{ WebkitMaskImage: mask, maskImage: mask }}
    >
      {failed ? <CssHundred variant={variant} /> : null}
    </div>
  );
}

/** Used when WebGL isn't there: the same "100" as glowing light text. */
export function CssHundred({ variant }: { variant: "slide" | "hero" }) {
  return (
    <div className={`absolute inset-x-0 flex justify-center ${variant === "hero" ? "inset-y-0 items-center" : "top-[22%]"}`}>
      <span
        className="font-display font-light grad-text"
        style={{
          fontSize: variant === "hero" ? "min(34vw, 300px)" : "calc(var(--u) * 46)",
          letterSpacing: "-0.07em",
          lineHeight: 0.8,
          filter: "drop-shadow(0 0 40px rgb(110 240 200 / 0.35))",
        }}
      >
        100
      </span>
    </div>
  );
}

function stadium<T extends THREE.Path>(p: T, cx: number, cy: number, w: number, h: number): T {
  const r = w / 2;
  const top = cy + h / 2 - r;
  const bot = cy - h / 2 + r;
  p.absarc(cx, top, r, 0, Math.PI, false);
  p.absarc(cx, bot, r, Math.PI, Math.PI * 2, false);
  return p;
}

function backdropTexture(variant: "slide" | "hero"): THREE.CanvasTexture {
  const w = 1024;
  const h = 2048;
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  const blob = (x: number, y: number, r: number, col: string) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, col);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, w, h);
  };
  g.fillStyle = "#02070a";
  g.fillRect(0, 0, w, h);
  if (variant === "hero") {
    blob(w * 0.2, h * 0.42, w * 0.6, "rgba(36,226,172,.75)");
    blob(w * 0.82, h * 0.56, w * 0.6, "rgba(126,98,255,.75)");
    blob(w * 0.5, h * 0.5, w * 0.36, "rgba(205,255,240,.3)");
    blob(w * 0.6, h * 0.46, w * 0.25, "rgba(255,176,146,.22)");
  } else {
    blob(w * 0.14, h * 0.33, w * 0.66, "rgba(36,226,172,.9)");
    blob(w * 0.9, h * 0.2, w * 0.66, "rgba(126,98,255,.9)");
    blob(w * 0.58, h * 0.42, w * 0.3, "rgba(255,176,146,.28)");
    blob(w * 0.5, h * 0.3, w * 0.42, "rgba(205,255,240,.34)");
    blob(w * 0.5, h * 0.43, w * 0.5, "rgba(36,226,172,.22)");
    blob(w * 0.08, h * 0.98, w * 0.6, "rgba(36,226,172,.32)");
  }
  g.fillStyle = "rgba(255,255,255,.17)";
  for (let y = 17; y < h; y += 34) {
    for (let x = 17; x < w; x += 34) {
      g.beginPath();
      g.arc(x, y, 2.1, 0, 7);
      g.fill();
    }
  }
  if (variant === "slide") {
    const v = g.createLinearGradient(0, h * 0.44, 0, h);
    v.addColorStop(0, "rgba(2,7,10,0)");
    v.addColorStop(0.5, "rgba(2,7,10,.8)");
    v.addColorStop(1, "rgba(2,7,10,.9)");
    g.fillStyle = v;
    g.fillRect(0, 0, w, h);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
