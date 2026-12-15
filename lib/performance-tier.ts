export type QualityTier = 'high' | 'balanced' | 'lite';

export interface DeviceSignals {
  prefersReducedMotion: boolean;
  saveData: boolean;
  coarsePointer: boolean;
  viewportWidth: number;
  hardwareConcurrency: number;
  deviceMemory: number;
  webglSupported: boolean;
  isSoftwareWebGL: boolean;
}

export interface PerformanceProfile {
  tier: QualityTier;
  enableHeroWebGL: boolean;
  enableAccentWebGL: boolean;
  enableHeadlineCipher: boolean;
  enableVeilWipe: boolean;
  maxDpr: number;
  targetFps: number;
  cityLightCount: number;
  hazeOctaves: 1 | 2 | 3;
}

export const LITE_PROFILE: PerformanceProfile = {
  tier: 'lite',
  enableHeroWebGL: false,
  enableAccentWebGL: false,
  enableHeadlineCipher: true,
  enableVeilWipe: false,
  maxDpr: 1,
  targetFps: 0,
  cityLightCount: 0,
  hazeOctaves: 1,
};

export const REDUCED_MOTION_PROFILE: PerformanceProfile = {
  ...LITE_PROFILE,
  enableHeadlineCipher: false,
  enableVeilWipe: false,
};

export const BALANCED_PROFILE: PerformanceProfile = {
  tier: 'balanced',
  enableHeroWebGL: false,
  enableAccentWebGL: false,
  enableHeadlineCipher: true,
  enableVeilWipe: false,
  maxDpr: 1.25,
  targetFps: 30,
  cityLightCount: 0,
  hazeOctaves: 1,
};

export const HIGH_PROFILE: PerformanceProfile = {
  tier: 'high',
  enableHeroWebGL: true,
  enableAccentWebGL: true,
  enableHeadlineCipher: true,
  enableVeilWipe: true,
  maxDpr: 1.5,
  targetFps: 60,
  cityLightCount: 1450,
  hazeOctaves: 3,
};

/**
 * Pure, deterministic quality-tier classifier based on device capabilities
 * and user motion/data preferences. Safe to execute in Node unit tests.
 */
export function classifyPerformanceTier(signals: DeviceSignals): PerformanceProfile {
  if (signals.prefersReducedMotion) {
    return REDUCED_MOTION_PROFILE;
  }

  if (
    signals.saveData ||
    !signals.webglSupported ||
    signals.isSoftwareWebGL ||
    (signals.hardwareConcurrency > 0 && signals.hardwareConcurrency <= 2) ||
    (signals.deviceMemory > 0 && signals.deviceMemory <= 2)
  ) {
    return LITE_PROFILE;
  }

  if (
    signals.coarsePointer ||
    signals.viewportWidth < 1024 ||
    (signals.hardwareConcurrency > 0 && signals.hardwareConcurrency <= 4) ||
    (signals.deviceMemory > 0 && signals.deviceMemory <= 4)
  ) {
    return BALANCED_PROFILE;
  }

  return HIGH_PROFILE;
}

let cachedGpuProbe: { webglSupported: boolean; isSoftwareWebGL: boolean } | null = null;

function probeWebGLCapability(): { webglSupported: boolean; isSoftwareWebGL: boolean } {
  if (cachedGpuProbe) return cachedGpuProbe;
  if (typeof document === 'undefined') {
    return { webglSupported: false, isSoftwareWebGL: false };
  }
  try {
    const probeCanvas = document.createElement('canvas');
    probeCanvas.width = 1;
    probeCanvas.height = 1;
    const gl = (probeCanvas.getContext('webgl', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
      failIfMajorPerformanceCaveat: false,
    }) || probeCanvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;

    if (!gl) {
      cachedGpuProbe = { webglSupported: false, isSoftwareWebGL: false };
      return cachedGpuProbe;
    }

    const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = debugExt
      ? String(gl.getParameter(debugExt.UNMASKED_RENDERER_WEBGL) || '')
      : '';
    const isSoftwareWebGL = /swiftshader|llvmpipe|softpipe|software|mesa offscreen|microsoft basic render/i.test(
      renderer
    );

    // Immediately release probe context to preserve Safari's strict WebGL context pool
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedGpuProbe = { webglSupported: true, isSoftwareWebGL };
    return cachedGpuProbe;
  } catch {
    cachedGpuProbe = { webglSupported: false, isSoftwareWebGL: false };
    return cachedGpuProbe;
  }
}

interface NavigatorWithHints extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

export function detectPerformanceProfile(): PerformanceProfile {
  if (typeof window === 'undefined') {
    return LITE_PROFILE;
  }
  const nav = navigator as NavigatorWithHints;
  const gpu = probeWebGLCapability();
  return classifyPerformanceTier({
    prefersReducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: Boolean(nav.connection?.saveData),
    coarsePointer: window.matchMedia('(pointer: coarse)').matches,
    viewportWidth: window.innerWidth || 1280,
    hardwareConcurrency: typeof nav.hardwareConcurrency === 'number' ? nav.hardwareConcurrency : 0,
    deviceMemory: typeof nav.deviceMemory === 'number' ? nav.deviceMemory : 0,
    webglSupported: gpu.webglSupported,
    isSoftwareWebGL: gpu.isSoftwareWebGL,
  });
}

export function subscribePerformanceProfile(
  listener: (profile: PerformanceProfile) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const emit = () => listener(detectPerformanceProfile());
  const w = window as Window & {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    cancelIdleCallback?: (id: number) => void;
  };
  let idleId: number | null = null;
  let initialTimer: number | null = null;
  if (typeof w.requestIdleCallback === 'function') {
    idleId = w.requestIdleCallback(emit, { timeout: 1200 });
  } else {
    initialTimer = window.setTimeout(emit, 600);
  }

  const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointerMq = window.matchMedia('(pointer: coarse)');

  let resizeTimer: number | null = null;
  const onResize = () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(emit, 180);
  };

  motionMq.addEventListener('change', emit);
  pointerMq.addEventListener('change', emit);
  window.addEventListener('resize', onResize, { passive: true });

  return () => {
    motionMq.removeEventListener('change', emit);
    pointerMq.removeEventListener('change', emit);
    window.removeEventListener('resize', onResize);
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    if (idleId !== null && typeof w.cancelIdleCallback === 'function') w.cancelIdleCallback(idleId);
    if (initialTimer !== null) window.clearTimeout(initialTimer);
  };
}
