// The day set to the songs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, DAY_STARTS, DAY_SECONDS, hourAt, positionOf } from '../src/core/musicday.js';

test('the songs fill one whole day, so the music loops the day round without a jump', () => {
  assert.equal(TRACKS.reduce((n, t) => n + t.hours, 0), 24);
  for (let i = 0; i < TRACKS.length; i++) {
    const end = hourAt(i, TRACKS[i].length); const next = hourAt((i + 1) % TRACKS.length, 0);
    assert.ok(Math.abs(end - next) < 1e-9 || Math.abs(Math.abs(end - next) - 24) < 1e-9, `${TRACKS[i].id}: ${end} then ${next}`);
  }
  assert.equal(hourAt(0, 0), DAY_STARTS); assert.ok(DAY_SECONDS > 500 && DAY_SECONDS < 600);
});

test('each part of the day has its own song: day, evening, night to dawn', () => {
  const at = (h) => TRACKS[positionOf(h).index].id;
  for (const h of [7.5, 10, 13, 16.9]) assert.equal(at(h), 'industrial-park', String(h));
  for (const h of [17.2, 18.75, 20.9]) assert.equal(at(h), 'remembering-an-oval', String(h));
  for (const h of [21.5, 23, 2, 5, 6.9]) assert.equal(at(h), 'black-sol', String(h));
});

test('an hour and its place in the music find each other again', () => {
  for (let h = 0; h < 24; h += 0.25) {
    const { index, share } = positionOf(h); const back = hourAt(index, share * TRACKS[index].length); const d = Math.abs(back - h);
    assert.ok(d < 1e-6 || Math.abs(d - 24) < 1e-6, `${h} came back as ${back}`);
  }
  // a song's real length, where the browser knows it, is used in place of the listed one
  assert.ok(Math.abs(hourAt(0, 121.5, 243) - hourAt(0, 120.75, 241.5)) < 1e-9);
});
