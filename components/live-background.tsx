"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

/*
 * Live background: a breathing dot-matrix "signal field".
 * - dots swell along a travelling wave shaped by fbm noise
 * - red-pen pulses race along the grid lines
 * - the cursor lights up and pushes the field, a click sends a ripple
 * One raw WebGL1 fragment shader on a full-screen triangle. No Three.js.
 * Static CSS dot grid on <body> is the fallback (no JS / no WebGL / context loss).
 */

const VERT = `
attribute vec2 aPos;
void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uDpr;
uniform float uTime;
uniform float uScroll;
uniform float uIntensity;
uniform float uPointerActive;
uniform vec2 uPointer;
uniform vec3 uRipple;
uniform vec3 uCanvas;
uniform vec3 uInk;
uniform vec3 uPen;

float hash11(float n){ return fract(sin(n * 127.1) * 43758.5453); }
float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
             mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; }
  return v;
}

// a pulse travelling along a line; s = position along the line, L = line length
float pulse(float idx, float s, float L, float salt){
  float hh = hash11(idx * 1.37 + salt);
  if (hh < 0.58) return 0.0;
  float sp = 110.0 + hh * 260.0;
  float dir = hash11(idx * 7.7 + salt) > 0.5 ? 1.0 : -1.0;
  float span = L + 1400.0;
  float head = mod(uTime * sp + hh * 5000.0, span) - 700.0;
  float hx = dir > 0.0 ? head : L - head;
  float behind = (hx - s) * dir;
  return behind >= 0.0 ? exp(-behind / 190.0) : exp(behind / 2.5);
}

void main(){
  vec2 frag = gl_FragCoord.xy / uDpr;
  vec2 p = vec2(frag.x, uRes.y - frag.y);      // screen, css px, top-left origin
  float par = uScroll * 0.35;
  vec2 w = vec2(p.x, p.y + par);               // world (parallax)
  float t = uTime;
  vec3 col = uCanvas;

  // ── dot matrix riding a noise-shaped wave ──
  const float D = 24.0;
  vec2 cell = floor(w / D);
  vec2 cc = (cell + 0.5) * D;
  vec2 ccS = vec2(cc.x, cc.y - par);
  float n = fbm(cc * 0.0032 + vec2(t * 0.035, -t * 0.022));
  float wave = 0.5 + 0.5 * sin(dot(cc, vec2(0.8, 0.6)) * 0.0105 - t * 0.85 + n * 6.2831);
  float crest = wave * wave * smoothstep(0.2, 0.8, n + 0.12);

  vec2 dm = ccS - uPointer;
  float pf = exp(-dot(dm, dm) / (2.0 * 170.0 * 170.0)) * uPointerActive;

  float rf = 0.0;
  if (uRipple.z >= 0.0) {
    float rr = uRipple.z * 560.0;
    float dist = length(ccS - uRipple.xy);
    float k = (dist - rr) / 42.0;
    rf = exp(-k * k) * (1.0 - smoothstep(0.0, 1.5, uRipple.z));
  }
  // scanner sweep, top to bottom every ~9s
  float scanY = mod(t * 120.0, uRes.y + 700.0) - 350.0;
  float sk = (ccS.y - scanY) / 70.0;
  float scan = exp(-sk * sk);
  float energy = clamp(crest + pf * 0.95 + rf + scan * 0.45, 0.0, 1.0);

  vec2 local = (w - cc) - normalize(dm + 0.0001) * pf * 4.0;
  float r = mix(0.6, 2.5, energy);
  float dotMask = 1.0 - smoothstep(r - 0.6, r + 0.6, length(local));
  float dotA = mix(0.09, 0.42, energy);
  vec3 dotCol = mix(uInk, uPen, smoothstep(0.55, 1.0, energy) * 0.9);
  col = mix(col, dotCol, dotMask * dotA * uIntensity);

  // ── circuit grid every 4 cells ──
  const float G = 96.0;
  vec2 g = w / G;
  vec2 gd = abs(fract(g + 0.5) - 0.5) * G;      // px to nearest line
  float lineH = 1.0 - smoothstep(0.0, 1.0, gd.y);
  float lineV = 1.0 - smoothstep(0.0, 1.0, gd.x);
  float grid = max(lineH, lineV) * (0.045 + pf * 0.16);
  col = mix(col, uInk, grid * uIntensity);

  // nodes at intersections glow on crests
  vec2 nd = gd;
  float node = (1.0 - smoothstep(1.2, 2.6, length(nd))) * (0.12 + energy * 0.5);
  col = mix(col, mix(uInk, uPen, energy), node * uIntensity);

  // ── signal pulses along grid lines ──
  float ph = pulse(floor(g.y + 0.5), p.x, uRes.x, 3.1);
  float pv = pulse(floor(g.x + 0.5) + 400.0, p.y, uRes.y, 9.7);
  float coreH = exp(-gd.y * gd.y / 0.9), glowH = exp(-gd.y * gd.y / 30.0) * 0.35;
  float coreV = exp(-gd.x * gd.x / 0.9), glowV = exp(-gd.x * gd.x / 30.0) * 0.35;
  float sig = ph * (coreH + glowH) + pv * (coreV + glowV);
  col = mix(col, uPen, clamp(sig, 0.0, 1.0) * 0.62 * uIntensity);

  // scan line itself: a hairline with a soft trailing wash
  float sd = p.y - scanY;
  float scanLine = exp(-sd * sd / 0.8) * 0.22 + (sd < 0.0 ? exp(sd / 90.0) * 0.035 : 0.0);
  col = mix(col, uPen, scanLine * uIntensity);

  // ── cursor halo ──
  vec2 dp = p - uPointer;
  float halo = exp(-dot(dp, dp) / (2.0 * 260.0 * 260.0)) * uPointerActive;
  col = mix(col, uPen, halo * 0.045 * uIntensity);

  // grain
  col += (hash21(p + fract(t * 7.0) * 113.0) - 0.5) * 0.022 * uIntensity;

  gl_FragColor = vec4(col, 1.0);
}
`;

type RGB = [number, number, number];

function readColor(name: string, fallback: RGB): RGB {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const m = /^#?([0-9a-f]{6})$/i.exec(v);
  if (!m) return fallback;
  const n = parseInt(m[1], 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

// loud on the landing, calm where people read
function intensityFor(path: string) {
  const narrow = typeof window !== "undefined" && window.innerWidth < 768 ? 0.65 : 1;
  if (path === "/") return 1 * narrow;
  if (path.startsWith("/practice") || path.startsWith("/about")) return 0.42 * narrow;
  return 0.75 * narrow;
}

export default function LiveBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intensity = useRef({ v: 0.75 });
  const pathname = usePathname();

  // route-driven intensity, tweened
  useEffect(() => {
    gsap.to(intensity.current, { v: intensityFor(pathname), duration: 0.9, ease: "power2.out" });
  }, [pathname]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return; // CSS dot grid stays

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("[live-background]", gl.getShaderInfoLog(s));
        gl.deleteShader(s);
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      res: U("uRes"), dpr: U("uDpr"), time: U("uTime"), scroll: U("uScroll"),
      intensity: U("uIntensity"), pActive: U("uPointerActive"), pointer: U("uPointer"),
      ripple: U("uRipple"), canvas: U("uCanvas"), ink: U("uInk"), pen: U("uPen"),
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const colors = {
      canvas: readColor("--canvas", [0.95, 0.94, 0.91]),
      ink: readColor("--ink", [0.11, 0.11, 0.09]),
      pen: readColor("--pen", [0.76, 0.21, 0.11]),
    };
    const pointer = { x: -9999, y: -9999, active: 0 };
    const ripple = { x: 0, y: 0, start: -1 };
    let w = 0, h = 0, dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const t0 = performance.now();
    const render = (time = (performance.now() - t0) / 1000) => {
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.dpr, dpr);
      gl.uniform1f(u.time, time + 40);
      gl.uniform1f(u.scroll, reduce ? 0 : window.scrollY);
      gl.uniform1f(u.intensity, intensity.current.v);
      gl.uniform1f(u.pActive, pointer.active);
      gl.uniform2f(u.pointer, pointer.x, pointer.y);
      const age = ripple.start < 0 ? -1 : time - ripple.start;
      gl.uniform3f(u.ripple, ripple.x, ripple.y, age > 1.6 ? -1 : age);
      gl.uniform3fv(u.canvas, colors.canvas);
      gl.uniform3fv(u.ink, colors.ink);
      gl.uniform3fv(u.pen, colors.pen);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // first frame, then reveal
    render();
    gsap.fromTo(canvas, { opacity: 0 }, { opacity: 1, duration: 1.2, ease: "power2.out" });

    // pointer, smoothed with quickTo
    const toX = gsap.quickTo(pointer, "x", { duration: 0.6, ease: "power3.out" });
    const toY = gsap.quickTo(pointer, "y", { duration: 0.6, ease: "power3.out" });
    let seen = false;
    const onMove = (e: PointerEvent) => {
      if (!seen) { pointer.x = e.clientX; pointer.y = e.clientY; seen = true; }
      toX(e.clientX);
      toY(e.clientY);
      if (pointer.active < 1) gsap.to(pointer, { active: 1, duration: 0.5, overwrite: "auto" });
    };
    const onLeave = () => gsap.to(pointer, { active: 0, duration: 0.6, overwrite: "auto" });
    const onDown = (e: PointerEvent) => {
      ripple.x = e.clientX;
      ripple.y = e.clientY;
      ripple.start = (performance.now() - t0) / 1000;
    };

    // theme: re-read tokens and tween to them
    const onTheme = () => {
      requestAnimationFrame(() => {
        (["canvas", "ink", "pen"] as const).forEach((k) => {
          const next = readColor(`--${k}`, colors[k]);
          gsap.to(colors[k], { 0: next[0], 1: next[1], 2: next[2], duration: 0.35, ease: "power1.out", onUpdate: reduce ? () => render() : undefined });
        });
      });
    };
    const mo = new MutationObserver(onTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const onResize = () => { resize(); render(); };
    window.addEventListener("resize", onResize);

    let tick: (() => void) | null = null;
    if (!reduce) {
      tick = () => render();
      gsap.ticker.add(tick);
      window.addEventListener("pointermove", onMove, { passive: true });
      window.addEventListener("pointerdown", onDown, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      window.addEventListener("blur", onLeave);
    }
    const onVis = () => {
      if (!tick) return;
      if (document.hidden) gsap.ticker.remove(tick);
      else gsap.ticker.add(tick);
    };
    document.addEventListener("visibilitychange", onVis);

    const onLost = (e: Event) => {
      e.preventDefault();
      if (tick) gsap.ticker.remove(tick);
      tick = null;
      canvas.style.opacity = "0"; // CSS dot grid shows through
    };
    canvas.addEventListener("webglcontextlost", onLost);

    return () => {
      if (tick) gsap.ticker.remove(tick);
      gsap.killTweensOf([pointer, canvas, colors.canvas, colors.ink, colors.pen]);
      mo.disconnect();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("blur", onLeave);
      document.removeEventListener("visibilitychange", onVis);
      canvas.removeEventListener("webglcontextlost", onLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 h-full w-full opacity-0"
    />
  );
}
