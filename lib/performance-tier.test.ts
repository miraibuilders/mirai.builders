import test from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyPerformanceTier,
  HIGH_PROFILE,
  BALANCED_PROFILE,
  LITE_PROFILE,
  REDUCED_MOTION_PROFILE,
  type DeviceSignals,
} from './performance-tier.ts';

const baseDesktop: DeviceSignals = {
  prefersReducedMotion: false,
  saveData: false,
  coarsePointer: false,
  viewportWidth: 1440,
  hardwareConcurrency: 8,
  deviceMemory: 16,
  webglSupported: true,
  isSoftwareWebGL: false,
};

test('returns high profile for capable desktop GPU', () => {
  assert.deepEqual(classifyPerformanceTier(baseDesktop), HIGH_PROFILE);
});

test('returns reduced-motion profile when prefersReducedMotion is enabled', () => {
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, prefersReducedMotion: true }),
    REDUCED_MOTION_PROFILE
  );
});

test('returns lite profile on saveData, missing WebGL, software WebGL, or low specs', () => {
  assert.deepEqual(classifyPerformanceTier({ ...baseDesktop, saveData: true }), LITE_PROFILE);
  assert.deepEqual(classifyPerformanceTier({ ...baseDesktop, webglSupported: false }), LITE_PROFILE);
  assert.deepEqual(classifyPerformanceTier({ ...baseDesktop, isSoftwareWebGL: true }), LITE_PROFILE);
  assert.deepEqual(classifyPerformanceTier({ ...baseDesktop, hardwareConcurrency: 2 }), LITE_PROFILE);
  assert.deepEqual(classifyPerformanceTier({ ...baseDesktop, deviceMemory: 2 }), LITE_PROFILE);
});

test('returns balanced profile on capable touch phones, narrow viewports, or mid-range laptops', () => {
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, coarsePointer: true, viewportWidth: 390 }),
    BALANCED_PROFILE
  );
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, viewportWidth: 768 }),
    BALANCED_PROFILE
  );
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, hardwareConcurrency: 4 }),
    BALANCED_PROFILE
  );
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, deviceMemory: 4 }),
    BALANCED_PROFILE
  );
});

test('treats unknown browser hardware hints (0) gracefully without falsely downgrading', () => {
  assert.deepEqual(
    classifyPerformanceTier({ ...baseDesktop, hardwareConcurrency: 0, deviceMemory: 0 }),
    HIGH_PROFILE
  );
});
