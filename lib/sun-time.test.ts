import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeTokyoSunriseHour,
  formatHourDecimal,
  getTokyoTimeInfo,
  getTeamSunStatus,
} from './sun-time';
import { TEAM_MEMBERS } from './config/team';

test('computeTokyoSunriseHour returns realistic Tokyo sunrise window across seasons', () => {
  const summerSolstice = computeTokyoSunriseHour(2026, 6, 21);
  const winterSolstice = computeTokyoSunriseHour(2026, 12, 21);
  assert.ok(summerSolstice > 4.2 && summerSolstice < 4.7, `summer=${summerSolstice}`);
  assert.ok(winterSolstice > 6.5 && winterSolstice < 7.0, `winter=${winterSolstice}`);
});

test('formatHourDecimal formats HH:MM cleanly', () => {
  assert.equal(formatHourDecimal(6.5), '06:30');
  assert.equal(formatHourDecimal(0), '00:00');
  assert.equal(formatHourDecimal(23.75), '23:45');
});

test('getTokyoTimeInfo computes future sunrise and phase correctly', () => {
  // 2026-12-10 14:00 UTC = 23:00 JST (night in Tokyo)
  const nightDate = new Date('2026-12-10T14:00:00Z');
  const nightInfo = getTokyoTimeInfo(nightDate);
  assert.equal(nightInfo.timeString, '23:00 JST');
  assert.equal(nightInfo.phase, 'night');
  assert.ok(nightInfo.minutesUntilSunrise > 400 && nightInfo.minutesUntilSunrise < 520);

  // 2026-12-11 03:00 UTC = 12:00 JST (day in Tokyo)
  const dayDate = new Date('2026-12-11T03:00:00Z');
  const dayInfo = getTokyoTimeInfo(dayDate);
  assert.equal(dayInfo.timeString, '12:00 JST');
  assert.equal(dayInfo.phase, 'day');
  assert.ok(dayInfo.minutesUntilSunrise > 1000);
});

test('getTeamSunStatus evaluates working hours across JST, CET, CST', () => {
  // 2026-12-11 09:30 UTC = 18:30 JST (Kenji active), 10:30 CET (Elena active), 03:30 CST (David after_hours)
  const moment = new Date('2026-12-11T09:30:00Z');
  const { memberStatuses, sunHorizonRatio } = getTeamSunStatus(moment, TEAM_MEMBERS);

  const byId = Object.fromEntries(memberStatuses.map((m) => [m.id, m]));
  assert.equal(byId.kenji.statusKey, 'active');
  assert.equal(byId.elena.statusKey, 'active');
  assert.equal(byId.david.statusKey, 'after_hours');
  assert.ok(sunHorizonRatio > 0 && sunHorizonRatio < 1);
});
