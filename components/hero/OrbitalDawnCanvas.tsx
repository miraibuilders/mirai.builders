'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePerformanceProfile } from '@/components/providers/LocaleProvider';
import { acquirePointerStore, getSunPointer } from '@/lib/pointer-store';

/**
 * Generates deterministic night-light point coordinates across the Japanese archipelago
 * (Kyushu -> Chugoku -> Kansai -> Chubu -> Kanto/Tokyo -> Tohoku -> Hokkaido)
 * positioned on the night-side Earth curvature below the orbital horizon limb.
 */
function buildJapanCityLights(count: number): Float32Array {
  const corridors: [number, number, number, number, number][] = [
    // Tokyo / Kanto plain
    [0.14, -0.54, 0.085, 0.042, 0.28],
    // Yokohama / Shonan / Chiba arc
    [0.09, -0.58, 0.055, 0.028, 0.10],
    // Nagoya / Chubu corridor
    [-0.08, -0.59, 0.06, 0.032, 0.11],
    // Osaka / Kyoto / Kobe (Kansai)
    [-0.22, -0.62, 0.078, 0.036, 0.17],
    // Setouchi / Hiroshima / Okayama
    [-0.38, -0.67, 0.072, 0.024, 0.08],
    // Fukuoka / Kitakyushu
    [-0.53, -0.72, 0.055, 0.032, 0.09],
    // Sendai / Tohoku
    [0.24, -0.45, 0.045, 0.036, 0.06],
    // Sapporo / Hokkaido
    [0.36, -0.34, 0.055, 0.034, 0.06],
    // Niigata / Hokuriku coast
    [0.02, -0.48, 0.05, 0.02, 0.05],
  ];

  const data = new Float32Array(count * 4); // x, y, brightness, isMajorHub
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  const gauss = () => {
    const u1 = Math.max(1e-6, rand());
    const u2 = rand();
    return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  };

  let idx = 0;
  for (let i = 0; i < count; i++) {
    let pick = rand();
    let cluster = corridors[0];
    for (const c of corridors) {
      if (pick <= c[4]) {
        cluster = c;
        break;
      }
      pick -= c[4];
    }

    const x = cluster[0] + gauss() * cluster[2];
    const y = cluster[1] + gauss() * cluster[3];
    const brightness = 0.3 + rand() * 0.7;
    const isMajorHub = rand() > 0.88 ? 1.0 : 0.0;
    data[idx++] = x;
    data[idx++] = y;
    data[idx++] = brightness;
    data[idx++] = isMajorHub;
  }

  return data;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

function buildSkyFragmentShader(octaves: 1 | 2 | 3): string {
  return `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uSunX;
uniform float uSunY;
uniform float uAltitude;
uniform float uTime;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < ${octaves}; i++) {
    v += a * noise2(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 p = vec2((vUv.x - 0.5) * aspect, vUv.y - 0.5);

  // Subtle orbital cupola parallax driven by damped cursor & scroll altitude
  float tiltOffset = (uSunY - 0.5) * -0.05;
  float radius = mix(14.5, 2.38, uAltitude);
  float limbTop = mix(-0.34, -0.145, uAltitude) + tiltOffset;
  vec2 earthCenter = vec2((uSunX - 0.5) * -0.11, limbTop - radius);

  float dist = length(p - earthCenter) - radius;
  float earthMask = 1.0 - smoothstep(-0.0035, 0.0035, dist);

  // Deep pre-dawn navy zenith (#030916 -> #0A1D47)
  vec3 spaceDeep = vec3(0.012, 0.035, 0.086);
  vec3 spaceMid = vec3(0.031, 0.092, 0.228);
  vec3 spaceColor = mix(spaceDeep, spaceMid, pow(clamp(1.0 - vUv.y * 1.12, 0.0, 1.0), 1.65));

  // First-light sunrise crest sweeping smoothly along the full curved limb
  float sunWorldX = (uSunX - 0.5) * aspect * 0.96;
  float sunDx = clamp(sunWorldX - earthCenter.x, -radius * 0.92, radius * 0.92);
  float sunY = earthCenter.y + sqrt(max(0.01, radius * radius - sunDx * sunDx));
  vec2 sunPos = vec2(earthCenter.x + sunDx, sunY);
  float sunDist = length(p - sunPos);

  float aboveLimb = max(0.0, dist);
  float razorAirglow = exp(-aboveLimb * 168.0) * smoothstep(-0.007, 0.002, dist);
  float innerGlow = exp(-aboveLimb * 46.0) * smoothstep(-0.012, 0.004, dist);
  float ozoneLayer = exp(-pow((aboveLimb - 0.022) * 34.0, 2.0)) * smoothstep(-0.01, 0.01, dist);
  float upperHalo = exp(-aboveLimb * 12.5) * smoothstep(-0.025, 0.005, dist);
  float deepScatter = exp(-aboveLimb * 4.8) * smoothstep(-0.04, 0.01, dist);

  float angle = atan(p.x - earthCenter.x, p.y - earthCenter.y);
  float limbHaze = fbm(vec2(angle * 8.0 + uTime * 0.03, aboveLimb * 24.0 - uTime * 0.018));
  float hazeEnvelope = exp(-aboveLimb * 34.0) * smoothstep(0.0, 0.025, dist) * limbHaze;

  float sunWide = exp(-pow(sunDist * 1.35, 2.0));
  float sunProximity = exp(-pow(sunDist * 2.35, 2.0));
  float sunMedium = exp(-pow(sunDist * 5.6, 2.0));
  float sunCore = exp(-pow(sunDist * 16.5, 2.0));

  vec3 cobalt = vec3(0.045, 0.165, 0.540);
  vec3 miraiBlue = vec3(0.165, 0.420, 1.000);   // #2A6BFF
  vec3 horizonCyan = vec3(0.149, 0.604, 0.851); // #269AD9
  vec3 skySoft = vec3(0.510, 0.720, 1.000);     // #7FA6FF lifted
  vec3 firstLight = vec3(0.961, 0.976, 0.996);  // #F5F8FD

  vec3 airglow =
    cobalt * deepScatter * (0.10 + 0.34 * sunWide) +
    miraiBlue * upperHalo * (0.20 + 0.66 * sunProximity) +
    horizonCyan * innerGlow * (0.22 + 0.62 * sunProximity) +
    horizonCyan * razorAirglow * (0.48 + 1.15 * sunProximity) +
    skySoft * ozoneLayer * (0.11 + 0.34 * sunMedium) +
    horizonCyan * hazeEnvelope * (0.18 + 0.48 * sunProximity) +
    mix(horizonCyan, firstLight, 0.78) * sunCore * 1.15;

  // Velvety dark Earth body with delicate atmospheric scatter right inside the limb
  float nightVeil = fbm(p * 3.6 + vec2(uTime * 0.009, 0.0));
  vec3 earthSurface = vec3(0.008, 0.020, 0.055)
    + miraiBlue * nightVeil * 0.028 * (0.25 + 0.75 * sunProximity)
    + horizonCyan * exp(-abs(dist) * 78.0) * 0.28 * (0.28 + 0.72 * sunProximity);

  vec3 col = mix(spaceColor, earthSurface, earthMask);
  col += airglow * (1.0 - earthMask * 0.58);

  // Razor crisp luminous limb seam
  float limbEdge = exp(-abs(dist) * 430.0) * (0.48 + 0.58 * sunProximity);
  col += mix(horizonCyan, firstLight, sunProximity * 0.84) * limbEdge;

  gl_FragColor = vec4(col, 1.0);
}
`;
}

const LIGHTS_VERT_SRC = `
attribute vec4 aLight;
uniform vec2 uRes;
uniform float uSunX;
uniform float uSunY;
uniform float uAltitude;
uniform float uTime;
uniform float uDpr;
varying float vAlpha;
varying float vWarmth;
varying float vHub;

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 pos = aLight.xy;
  pos.x += (uSunX - 0.5) * -0.055 * uAltitude;
  pos.y += (1.0 - uAltitude) * -0.15 + (uSunY - 0.5) * 0.025;

  vec2 ndc = vec2(pos.x / max(0.8, aspect * 0.72), pos.y);
  gl_Position = vec4(ndc, 0.0, 1.0);

  float baseSize = (mix(1.3, 2.5, aLight.z) + aLight.w * 1.35) * uDpr;
  gl_PointSize = baseSize;

  float twinkle = 0.80 + 0.20 * sin(uTime * 0.85 + aLight.x * 41.0 + aLight.y * 59.0);
  vAlpha = aLight.z * twinkle * smoothstep(0.08, 0.55, uAltitude);
  vWarmth = aLight.z;
  vHub = aLight.w;
}
`;

const LIGHTS_FRAG_SRC = `
precision mediump float;
varying float vAlpha;
varying float vWarmth;
varying float vHub;

void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5) discard;
  float soft = pow(smoothstep(0.5, 0.02, r), mix(1.4, 1.0, vHub));
  vec3 coolLed = vec3(0.498, 0.651, 1.0);
  vec3 warmSodium = vec3(1.0, 0.88, 0.66);
  vec3 col = mix(coolLed, warmSodium, vWarmth * 0.85 + vHub * 0.15);
  gl_FragColor = vec4(col, soft * vAlpha * mix(0.72, 0.94, vHub));
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const p = gl.createProgram();
  if (!p) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    return null;
  }
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    gl.deleteProgram(p);
    return null;
  }
  return p;
}

/**
 * Adaptive curved dawn horizon backdrop:
 * - Zero-texture layered CSS orbital horizon renders immediately on first paint
 *   and serves Lite tier / reduced-motion / WebGL-unavailable devices cleanly.
 * - On High and Balanced tiers, upgrades seamlessly to a lightweight raw WebGL1
 *   shader with cached uniform locations, zero per-frame DOM style reads,
 *   ResizeObserver buffer scaling, FPS throttling, and off-screen pausing.
 */
export function OrbitalDawnCanvas() {
  const perf = usePerformanceProfile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [glActive, setGlActive] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !perf.enableHeroWebGL || perf.cityLightCount <= 0) {
      const reset = window.setTimeout(() => setGlActive(false), 0);
      return () => window.clearTimeout(reset);
    }

    const gl = (canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    }) || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;

    if (!gl) {
      const reset = window.setTimeout(() => setGlActive(false), 0);
      return () => window.clearTimeout(reset);
    }

    const skyProg = createProgram(gl, VERT_SRC, buildSkyFragmentShader(perf.hazeOctaves));
    const lightsProg = createProgram(gl, LIGHTS_VERT_SRC, LIGHTS_FRAG_SRC);
    if (!skyProg || !lightsProg) {
      if (skyProg) gl.deleteProgram(skyProg);
      if (lightsProg) gl.deleteProgram(lightsProg);
      const reset = window.setTimeout(() => setGlActive(false), 0);
      return () => window.clearTimeout(reset);
    }

    // Cache attribute & uniform locations once (zero lookups per frame)
    const skyLoc = {
      aPos: gl.getAttribLocation(skyProg, 'aPos'),
      uRes: gl.getUniformLocation(skyProg, 'uRes'),
      uSunX: gl.getUniformLocation(skyProg, 'uSunX'),
      uSunY: gl.getUniformLocation(skyProg, 'uSunY'),
      uAltitude: gl.getUniformLocation(skyProg, 'uAltitude'),
      uTime: gl.getUniformLocation(skyProg, 'uTime'),
    };
    const lightsLoc = {
      aLight: gl.getAttribLocation(lightsProg, 'aLight'),
      uRes: gl.getUniformLocation(lightsProg, 'uRes'),
      uSunX: gl.getUniformLocation(lightsProg, 'uSunX'),
      uSunY: gl.getUniformLocation(lightsProg, 'uSunY'),
      uAltitude: gl.getUniformLocation(lightsProg, 'uAltitude'),
      uTime: gl.getUniformLocation(lightsProg, 'uTime'),
      uDpr: gl.getUniformLocation(lightsProg, 'uDpr'),
    };

    const quadBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const lightData = buildJapanCityLights(perf.cityLightCount);
    const pointCount = lightData.length / 4;
    const lightsBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, lightsBuf);
    gl.bufferData(gl.ARRAY_BUFFER, lightData, gl.STATIC_DRAW);

    let disposed = false;
    let contextLost = false;
    let isVisible = true;
    let currentDpr = 1;
    let cssHeight = Math.max(1, canvas.clientHeight || window.innerHeight);
    let altitude = 1.0;

    const updateAltitude = () => {
      const ratio = Math.max(0, Math.min(1, window.scrollY / cssHeight));
      altitude = Math.max(0.12, 1.0 - ratio * 0.88);
    };
    updateAltitude();

    const resize = () => {
      if (disposed || contextLost) return;
      currentDpr = Math.min(window.devicePixelRatio || 1, perf.maxDpr);
      const cw = Math.max(1, canvas.clientWidth);
      const ch = Math.max(1, canvas.clientHeight);
      cssHeight = ch;
      const bw = Math.max(1, Math.floor(cw * currentDpr));
      const bh = Math.max(1, Math.floor(ch * currentDpr));
      if (canvas.width !== bw || canvas.height !== bh) {
        canvas.width = bw;
        canvas.height = bh;
      }
      gl.viewport(0, 0, bw, bh);
      updateAltitude();
    };
    resize();

    const frameIntervalMs = perf.targetFps > 0 ? 1000 / perf.targetFps : 1000;
    const startTime = globalThis.performance.now();
    let lastDraw = 0;
    let rafId = 0;

    const drawFrame = (now: number) => {
      if (disposed || contextLost || document.hidden || !isVisible) return;
      lastDraw = now;
      const ptr = getSunPointer();
      const elapsed = (now - startTime) * 0.001;

      gl.disable(gl.BLEND);
      gl.useProgram(skyProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
      gl.enableVertexAttribArray(skyLoc.aPos);
      gl.vertexAttribPointer(skyLoc.aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(skyLoc.uRes, canvas.width, canvas.height);
      gl.uniform1f(skyLoc.uSunX, ptr.x);
      gl.uniform1f(skyLoc.uSunY, ptr.y);
      gl.uniform1f(skyLoc.uAltitude, altitude);
      gl.uniform1f(skyLoc.uTime, elapsed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(lightsProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, lightsBuf);
      gl.enableVertexAttribArray(lightsLoc.aLight);
      gl.vertexAttribPointer(lightsLoc.aLight, 4, gl.FLOAT, false, 0, 0);
      gl.uniform2f(lightsLoc.uRes, canvas.width, canvas.height);
      gl.uniform1f(lightsLoc.uSunX, ptr.x);
      gl.uniform1f(lightsLoc.uSunY, ptr.y);
      gl.uniform1f(lightsLoc.uAltitude, altitude);
      gl.uniform1f(lightsLoc.uTime, elapsed);
      gl.uniform1f(lightsLoc.uDpr, currentDpr);
      gl.drawArrays(gl.POINTS, 0, pointCount);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (now: number) => {
      if (disposed || contextLost || document.hidden || !isVisible) {
        rafId = 0;
        return;
      }
      if (now - lastDraw >= frameIntervalMs * 0.92) {
        drawFrame(now);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (disposed || contextLost || document.hidden || !isVisible || rafId) return;
      rafId = window.requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
        if (isVisible) {
          drawFrame(globalThis.performance.now());
          startLoop();
        } else {
          stopLoop();
        }
      },
      { threshold: 0.01 }
    );
    io.observe(canvas);

    const ro = new ResizeObserver(() => {
      resize();
      drawFrame(globalThis.performance.now());
    });
    ro.observe(canvas);

    const onVisibility = () => {
      if (document.hidden) {
        stopLoop();
      } else if (isVisible) {
        drawFrame(globalThis.performance.now());
        startLoop();
      }
    };
    const onScroll = () => {
      updateAltitude();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setGlActive(false);
    };
    const onContextRestored = () => {
      contextLost = false;
      resize();
      drawFrame(globalThis.performance.now());
      startLoop();
      setGlActive(true);
    };

    const releasePointer = acquirePointerStore();
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('scroll', onScroll, { passive: true });
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    drawFrame(globalThis.performance.now());
    startLoop();
    const readyTimer = window.setTimeout(() => {
      if (!disposed && !contextLost) setGlActive(true);
    }, 0);

    return () => {
      disposed = true;
      window.clearTimeout(readyTimer);
      stopLoop();
      releasePointer();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('scroll', onScroll);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      gl.deleteBuffer(quadBuf);
      gl.deleteBuffer(lightsBuf);
      gl.deleteProgram(skyProg);
      gl.deleteProgram(lightsProg);
    };
  }, [perf.enableHeroWebGL, perf.cityLightCount, perf.hazeOctaves, perf.maxDpr, perf.targetFps]);

  return (
    <div
      data-testid="orbital-dawn-backdrop"
      data-quality-tier={perf.tier}
      data-render-mode={glActive ? 'webgl' : 'css'}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#030916]"
    >
      {/* Pure-CSS orbital dawn horizon (instant first paint + Lite / no-WebGL fallback) */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 88% 54% at var(--sun-x, 54%) 72%, rgba(42,107,255,0.28) 0%, rgba(13,42,107,0.34) 36%, rgba(7,20,48,0.62) 64%, #030916 100%)',
        }}
      />
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 68% 30% at var(--sun-x, 54%) 64%, rgba(38,154,217,0.48) 0%, rgba(127,166,255,0.20) 44%, transparent 78%)',
        }}
      />
      {/* Curved Earth limb arc with luminous cyan-to-white atmospheric rim */}
      <div
        className="absolute left-1/2 top-[65%] sm:top-[64%] w-[240vw] sm:w-[195vw] aspect-square -translate-x-1/2 rounded-full bg-[#030A1A]"
        style={{
          borderTop: '2px solid rgba(190, 224, 255, 0.92)',
          boxShadow:
            '0 -4px 18px rgba(245, 248, 253, 0.55), 0 -18px 64px rgba(38, 154, 217, 0.52), 0 -48px 140px rgba(42, 107, 255, 0.36), inset 0 22px 60px rgba(38, 154, 217, 0.22)',
        }}
      />
      {/* Subtle warm-cool nocturnal city-light sheen tucked under the CSS limb */}
      <div
        className="absolute inset-x-0 bottom-0 h-[32%] opacity-60"
        style={{
          backgroundImage:
            'radial-gradient(1.5px 1.5px at 56% 52%, rgba(255,226,174,0.9), transparent), radial-gradient(2px 2px at 58% 56%, rgba(255,226,174,0.95), transparent), radial-gradient(1.5px 1.5px at 53% 58%, rgba(127,166,255,0.85), transparent), radial-gradient(1.5px 1.5px at 46% 62%, rgba(255,226,174,0.85), transparent), radial-gradient(2px 2px at 41% 66%, rgba(255,226,174,0.9), transparent), radial-gradient(1.5px 1.5px at 36% 70%, rgba(127,166,255,0.8), transparent), radial-gradient(1.5px 1.5px at 62% 44%, rgba(255,226,174,0.75), transparent), radial-gradient(1.5px 1.5px at 66% 36%, rgba(127,166,255,0.75), transparent), radial-gradient(1.5px 1.5px at 30% 75%, rgba(255,226,174,0.75), transparent), radial-gradient(1px 1px at 57% 54%, rgba(245,248,253,0.95), transparent), radial-gradient(1px 1px at 43% 65%, rgba(245,248,253,0.85), transparent), radial-gradient(1px 1px at 49% 61%, rgba(255,226,174,0.8), transparent)',
        }}
      />

      {/* Upgraded zero-texture WebGL curved horizon canvas on High & Balanced tiers */}
      {perf.enableHeroWebGL && (
        <canvas
          ref={canvasRef}
          data-testid="orbital-dawn-canvas"
          className={`absolute inset-0 w-full h-full transition-opacity duration-500 ${
            glActive ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}
    </div>
  );
}
