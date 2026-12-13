'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePerformanceProfile } from '@/components/providers/LocaleProvider';
import { acquirePointerStore, getSunPointer } from '@/lib/pointer-store';

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const MASTHEAD_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uSunX;
uniform float uTime;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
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

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec2 uv = vUv;

  vec3 nightDeep = vec3(0.012, 0.035, 0.086);
  vec3 nightMid = vec3(0.027, 0.078, 0.188);
  vec3 horizonCyan = vec3(0.149, 0.604, 0.851);
  vec3 miraiBlue = vec3(0.165, 0.420, 1.000);
  vec3 firstLight = vec3(0.961, 0.973, 0.992);

  float horizonY = 0.01;
  float distAbove = max(0.0, uv.y - horizonY);
  float sunDx = (uv.x - uSunX) * aspect;
  float sunGlow = exp(-pow(sunDx * 1.45, 2.0));
  float sunCore = exp(-pow(sunDx * 6.5, 2.0));

  float wave = noise2(vec2(uv.x * 6.0 + uTime * 0.06, uv.y * 8.0 - uTime * 0.03));
  vec3 col = mix(nightMid, nightDeep, smoothstep(0.02, 0.88, uv.y));

  col += miraiBlue * exp(-distAbove * 5.2) * (0.14 + 0.34 * sunGlow);
  col += horizonCyan * exp(-distAbove * 19.0) * (0.20 + 0.62 * sunGlow) * (0.85 + 0.3 * wave);
  col += mix(horizonCyan, firstLight, 0.7) * exp(-abs(uv.y - horizonY) * 140.0) * sunCore * 0.85;

  gl_FragColor = vec4(col, 1.0);
}
`;

const DAWN_FRAG = `
precision mediump float;
varying vec2 vUv;
uniform vec2 uRes;
uniform float uSunX;
uniform float uTime;

float hash21(vec2 p) {
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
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

void main() {
  float aspect = uRes.x / max(1.0, uRes.y);
  vec3 paper = vec3(0.961, 0.973, 0.992);
  vec3 iceBlue = vec3(0.820, 0.890, 0.992);
  vec3 miraiBlue = vec3(0.165, 0.420, 1.000);
  vec3 horizonCyan = vec3(0.149, 0.604, 0.851);

  float n = noise2(vec2(vUv.x * 3.5 + uTime * 0.05, vUv.y * 2.5 - uTime * 0.04));
  float t = clamp(1.0 - vUv.y + (n - 0.5) * 0.08, 0.0, 1.0);

  vec3 col = mix(paper, iceBlue, smoothstep(0.0, 0.34, t));
  col = mix(col, miraiBlue, smoothstep(0.32, 0.88, t));

  float sunDx = (vUv.x - uSunX) * aspect;
  float caustic = exp(-pow(sunDx * 1.6, 2.0)) * exp(-pow((vUv.y - 0.14) * 5.0, 2.0));
  col += mix(horizonCyan, paper, 0.35) * caustic * 0.42;

  gl_FragColor = vec4(col, 1.0);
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

/**
 * Secondary straight-horizon atmospheric shader.
 * Only mounts a WebGL context on High-tier desktop devices; Balanced and Lite
 * tiers rely directly on the host section's matching CSS dawn gradient to
 * preserve mobile battery and Safari's WebGL context pool.
 */
export function HorizonShaderCanvas({
  variant,
}: {
  variant: 'masthead' | 'dawn';
}) {
  const perf = usePerformanceProfile();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !perf.enableAccentWebGL) return;

    const gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(
      gl,
      gl.FRAGMENT_SHADER,
      variant === 'masthead' ? MASTHEAD_FRAG : DAWN_FRAG
    );
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }

    const aPos = gl.getAttribLocation(prog, 'aPos');
    const uRes = gl.getUniformLocation(prog, 'uRes');
    const uSunX = gl.getUniformLocation(prog, 'uSunX');
    const uTime = gl.getUniformLocation(prog, 'uTime');

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    let disposed = false;
    let contextLost = false;
    let inView = false;
    let rafId = 0;
    let lastDraw = 0;
    const startTime = globalThis.performance.now();

    const resize = () => {
      if (disposed || contextLost) return;
      const dpr = Math.min(window.devicePixelRatio || 1, perf.maxDpr);
      const w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    resize();

    const drawFrame = (now: number) => {
      if (disposed || contextLost || document.hidden || !inView) return;
      lastDraw = now;
      const elapsed = (now - startTime) * 0.001;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(aPos);
      gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uSunX, getSunPointer().x);
      gl.uniform1f(uTime, elapsed);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const loop = (now: number) => {
      if (disposed || contextLost || document.hidden || !inView) {
        rafId = 0;
        return;
      }
      if (now - lastDraw >= 24) {
        drawFrame(now);
      }
      rafId = window.requestAnimationFrame(loop);
    };

    const startLoop = () => {
      if (!rafId && inView && !document.hidden && !contextLost && !disposed) {
        rafId = window.requestAnimationFrame(loop);
      }
    };

    const io = new IntersectionObserver(
      (entries) => {
        inView = entries[0]?.isIntersecting ?? false;
        if (inView) {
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
      if (document.hidden) stopLoop();
      else startLoop();
    };
    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      stopLoop();
      setVisible(false);
    };

    const releasePointer = acquirePointerStore();
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);

    const readyTimer = window.setTimeout(() => {
      if (!disposed) setVisible(true);
    }, 0);

    return () => {
      disposed = true;
      window.clearTimeout(readyTimer);
      stopLoop();
      releasePointer();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [variant, perf.enableAccentWebGL, perf.maxDpr]);

  if (!perf.enableAccentWebGL) {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 w-full h-full transition-opacity duration-500 ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
