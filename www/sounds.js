// SPDX-License-Identifier: AGPL-3.0-or-later
// Sona Ballpark: every sound is made here, uncompressed, at 48,000 samples a second in
// 24-bit stereo. The Linux app saves them as WAV files; Windows and Android play them with
// Web Audio. Nothing is squeezed into MP3 or OGG.
// Copyright (C) 2026 Carol and Josh (jhdrummer3). The tunes are original, except "Take Me Out
// to the Ball Game" (Albert Von Tilzer, 1908), which is in the public domain.
"use strict";
function BallparkSounds() {
var RATE = 48000;
function buf(sec) { var n = Math.max(1, Math.ceil(sec * RATE)); return { l: new Float32Array(n), r: new Float32Array(n) }; }
var seed = 1;
function rnd() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
function noise() { return rnd() * 2 - 1; }
function put(b, i, v, pan) { if (i < 0 || i >= b.l.length) return; var p = pan || 0; b.l[i] += v * Math.min(1, 1 - p); b.r[i] += v * Math.min(1, 1 + p); }
// A two-pole band-pass filter.
function bandpass(f, q) {
  var w = 2 * Math.PI * f / RATE, a = Math.sin(w) / (2 * q), c = Math.cos(w), a0 = 1 + a;
  var b0 = a / a0, b2 = -a / a0, a1 = -2 * c / a0, a2 = (1 - a) / a0, x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return function (x) { var y = b0 * x + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}
function lowpass(f) { var k = 1 - Math.exp(-2 * Math.PI * f / RATE), y = 0; return function (x) { y += k * (x - y); return y; }; }
function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

// ---- The crowd ---------------------------------------------------------------------------------------------------
// Many people talking: band-passed noise with slow swells, a low rumble, and now and then a clap or a shout.
function crowd(sec, level, cheer) {
  var b = buf(sec), n = b.l.length;
  var voices = [];
  for (var v = 0; v < 14; v++) voices.push({ f: 350 + rnd() * 1900, q: 3 + rnd() * 4, pan: rnd() * 1.8 - 0.9, rate: 0.15 + rnd() * 0.6, ph: rnd() * 6.28, bp: null });
  voices.forEach(function (x) { x.bp = bandpass(x.f, x.q); x.bp2 = bandpass(x.f * 1.5, x.q); });
  var rumble = lowpass(180), air = lowpass(5000);
  for (var i = 0; i < n; i++) {
    var t = i / RATE, env = cheer ? Math.min(1, t / 0.25) * Math.exp(-Math.max(0, t - cheer) * 1.6) : 1;
    var lv = 0, rv = 0;
    for (var k = 0; k < voices.length; k++) {
      var x = voices[k], amp = 0.55 + 0.45 * Math.sin(x.ph + t * x.rate * 6.28) * Math.sin(x.ph * 2 + t * x.rate * 2.7);
      var s = (x.bp(noise()) + (cheer ? 0.6 * x.bp2(noise()) : 0)) * amp;
      lv += s * Math.min(1, 1 - x.pan); rv += s * Math.min(1, 1 + x.pan);
    }
    var low = rumble(noise()) * 1.6, top = (cheer ? air(noise()) * 0.25 : 0);
    var g = level * env * 0.11;
    b.l[i] += (lv * 0.35 + low + top) * g; b.r[i] += (rv * 0.35 + low + top) * g;
  }
  // Claps.
  var claps = Math.floor(sec * (cheer ? 60 : 3));
  for (var c = 0; c < claps; c++) {
    var at = Math.floor(rnd() * n), pan = rnd() * 1.8 - 0.9, hp = bandpass(1500 + rnd() * 1500, 1.2), cl = (cheer ? 0.12 : 0.05) * level * (cheer ? Math.exp(-Math.max(0, at / RATE - cheer) * 1.6) : 1);
    for (var j = 0; j < 400; j++) put(b, at + j, hp(noise()) * Math.exp(-j / 70) * cl, pan);
  }
  return b;
}
function loopify(b, fade) {
  var n = b.l.length, f = Math.floor(fade * RATE);
  for (var i = 0; i < f; i++) { var k = i / f; b.l[i] = b.l[i] * k + b.l[n - f + i] * (1 - k); b.r[i] = b.r[i] * k + b.r[n - f + i] * (1 - k); }
  return { l: b.l.subarray(0, n - f), r: b.r.subarray(0, n - f) };
}
function groan(sec) {
  var b = buf(sec), n = b.l.length, bp = bandpass(300, 2), bp2 = bandpass(520, 3);
  for (var i = 0; i < n; i++) { var t = i / RATE, e = Math.min(1, t / 0.15) * Math.exp(-t * 1.8), f = 1 - t * 0.2; var v = (bp(noise()) + bp2(noise()) * 0.6) * e * 0.5 * f; put(b, i, v, Math.sin(i * 0.0001) * 0.3); }
  return b;
}
function ooh(sec) {
  var b = buf(sec), n = b.l.length, bp = bandpass(420, 4), bp2 = bandpass(900, 5);
  for (var i = 0; i < n; i++) { var t = i / RATE, e = Math.sin(Math.PI * Math.min(1, t / sec)) * 0.55; put(b, i, (bp(noise()) + bp2(noise()) * 0.5) * e, 0); }
  return b;
}
// ---- Baseball ----------------------------------------------------------------------------------------------------
function crack(power, pan, dull) {
  var b = buf(0.9), body = bandpass(dull ? 600 : 1300 + power * 500, dull ? 2 : 6), ring = bandpass(dull ? 300 : 2800, 18);
  for (var i = 0; i < b.l.length; i++) {
    var t = i / RATE, click = i < 60 ? noise() * (1 - i / 60) : 0;
    var v = body(noise()) * Math.exp(-t * (dull ? 60 : 38)) * (0.9 + power) + ring(noise()) * Math.exp(-t * 22) * (dull ? 0.2 : 0.7) + click * 0.8;
    v += Math.sin(2 * Math.PI * (dull ? 140 : 210) * t) * Math.exp(-t * 30) * 0.5;
    put(b, i, v * 0.55, pan);
    if (!dull) put(b, i + Math.floor(0.09 * RATE), v * 0.12, -pan);   // the echo off the stands
  }
  return b;
}
function glove() {
  var b = buf(0.35), lp = lowpass(900), bp = bandpass(1800, 3);
  for (var i = 0; i < b.l.length; i++) { var t = i / RATE; put(b, i, (lp(noise()) * 2.2 * Math.exp(-t * 45) + bp(noise()) * Math.exp(-t * 90) * 0.6 + Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 40) * 0.6) * 0.7, 0); }
  return b;
}
function swish() {
  var b = buf(0.35), bp = bandpass(1200, 1.5);
  for (var i = 0; i < b.l.length; i++) { var t = i / RATE, e = Math.sin(Math.PI * t / 0.35); put(b, i, bp(noise()) * e * 0.45, -0.6 + 1.2 * t / 0.35); }
  return b;
}
function windup() {
  var b = buf(0.6), bp = bandpass(3500, 1);
  for (var i = 0; i < b.l.length; i++) { var t = i / RATE, e = Math.exp(-Math.pow((t - 0.2) / 0.08, 2)) * 0.25 + Math.exp(-Math.pow((t - 0.45) / 0.05, 2)) * 0.4; put(b, i, bp(noise()) * e, 0); }
  return b;
}
// The ball on its way: a whoosh that grows as it comes. pan: left (-1) to right (1); height: low (-1) to high (1).
function pitchSound(pan, height, dur, start) {
  start = start || 0;
  var b = buf(start + dur + 0.05), base = 520 * Math.pow(2, height * 0.75), bp = bandpass(base * 2, 4), s0 = Math.floor(start * RATE);
  for (var i = 0; i < b.l.length - s0; i++) {
    var t = i / RATE, k = Math.min(1, t / dur), e = Math.pow(k, 2.2) * (t <= dur ? 1 : Math.max(0, 1 - (t - dur) / 0.03));
    var tone = Math.sin(2 * Math.PI * base * t) * 0.35 + Math.sin(2 * Math.PI * base * 2 * t) * 0.08;
    put(b, s0 + i, (tone * 0.7 + bp(noise()) * 0.9) * e * 0.45, pan * (0.4 + 0.6 * k));
  }
  return normalize(b, 0.6);
}
function meterTone(pos) { var b = buf(0.07), f = 400 * Math.pow(2, pos * 1.5); for (var i = 0; i < b.l.length; i++) { var t = i / RATE; put(b, i, Math.sin(2 * Math.PI * f * t) * Math.min(1, (0.07 - t) * 60) * 0.25, 0); } return b; }
function click() { var b = buf(0.04); for (var i = 0; i < b.l.length; i++) put(b, i, Math.sin(i * 0.8) * Math.exp(-i / 80) * 0.3, 0); return b; }
// ---- The ballpark organ ------------------------------------------------------------------------------------------
function organ(b, t0, dur, midi, vol) {
  var f = mtof(midi), s0 = Math.floor(t0 * RATE), n = Math.floor(dur * RATE), vib = 5.5;
  for (var i = 0; i < n; i++) {
    var t = i / RATE, e = Math.min(1, t / 0.01) * Math.min(1, (dur - t) / 0.04), w = 2 * Math.PI * f * t * (1 + 0.003 * Math.sin(2 * Math.PI * vib * t));
    var v = Math.sin(w) + 0.6 * Math.sin(2 * w) + 0.35 * Math.sin(3 * w) + 0.25 * Math.sin(4 * w) + 0.12 * Math.sin(6 * w) + 0.08 * Math.sin(8 * w);
    var rot = 0.35 * Math.sin(2 * Math.PI * 6.7 * t);   // the spinning speaker
    put(b, s0 + i, v * e * vol * 0.12, rot);
  }
}
function tune(notes, tempo, vol, tail) {
  var beat = 60 / tempo, total = 0; notes.forEach(function (n) { total += n[1]; });
  var b = buf(total * beat + (tail || 0.6)), t = 0;
  notes.forEach(function (n) { if (n[0] !== null) { var chord = Array.isArray(n[0]) ? n[0] : [n[0]]; chord.forEach(function (m) { organ(b, t, n[1] * beat * 0.92, m, vol / Math.sqrt(chord.length)); }); } t += n[1] * beat; });
  return b;
}
// Take Me Out to the Ball Game (1908), public domain. In C, 3/4 time.
var STRETCH = [[72, 2], [84, 1], [81, 1], [79, 1], [76, 1], [79, 3], [74, 3], [72, 2], [84, 1], [81, 1], [79, 1], [76, 1], [79, 5], [null, 1],
  [81, 1], [80, 1], [81, 1], [76, 1], [77, 1], [79, 1], [81, 2], [77, 1], [74, 3], [81, 2], [81, 1], [81, 1], [83, 1], [84, 1], [86, 1], [83, 1], [81, 1], [79, 1], [76, 1], [74, 1],
  [72, 2], [84, 1], [81, 1], [79, 1], [76, 1], [79, 3], [74, 3], [74, 2], [72, 1], [74, 1], [76, 1], [77, 1], [79, 3], [81, 1], [82, 1], [83, 1],
  [84, 3], [84, 2], [84, 1], [84, 1], [83, 1], [81, 1], [79, 1], [78, 1], [79, 1], [81, 3], [83, 3], [84, 5]];
var MAKERS = {
  crowd: function () { seed = 7; return loopify(crowd(16, 1, 0), 1.5); },
  cheer_small: function () { seed = 11; return crowd(2.2, 1.3, 0.5); },
  cheer: function () { seed = 13; return crowd(3.5, 2.0, 1.0); },
  cheer_big: function () { seed = 17; return crowd(6, 3.0, 2.5); },
  groan: function () { seed = 19; return groan(1.6); },
  ooh: function () { seed = 23; return ooh(1.0); },
  bat_crack: function () { seed = 29; return crack(0.6, 0); },
  bat_crush: function () { seed = 31; return crack(1.0, 0); },
  bat_foul: function () { seed = 37; return crack(0.3, 0); },
  bat_ground: function () { seed = 41; return crack(0.4, 0); },
  bat_jam: function () { seed = 43; return crack(0.2, 0, true); },
  glove: function () { seed = 47; return glove(); },
  swish: function () { seed = 53; return swish(); },
  windup: function () { seed = 59; return windup(); },
  click: function () { return click(); },
  organ_short: function () { return tune([[[67, 72], 0.5], [[69, 74], 0.5], [[72, 76], 0.5], [[74, 79], 1]], 160, 1, 0.4); },
  charge: function () { return tune([[67, 0.5], [72, 0.5], [76, 0.5], [79, 1], [76, 0.5], [79, 2]], 150, 1.1, 0.3); },
  anthem: function () { return tune([[[60, 64, 67], 1], [[65, 69, 72], 1], [[67, 71, 74], 1], [[64, 67, 72], 2], [null, 0.5], [[62, 65, 69], 1], [[64, 67, 72], 3]], 96, 1, 1); },
  stretch: function () { return tune(STRETCH, 190, 1, 1); },
  homer: function () { return tune([[72, 0.25], [76, 0.25], [79, 0.25], [84, 0.75], [79, 0.25], [84, 1.5]], 140, 1.1, 0.5); },
  win: function () { return tune([[[60, 64, 67], 0.5], [[60, 64, 67], 0.5], [[65, 69, 72], 1], [[67, 71, 74], 1], [[72, 76, 79], 3]], 120, 1, 1); },
  fireworks: function () { seed = 61; var b = buf(4.5); for (var k = 0; k < 9; k++) { var at = 0.2 + rnd() * 3.4, pan = rnd() * 1.6 - 0.8, s0 = Math.floor(at * RATE), lp = lowpass(500 + rnd() * 500); for (var i = 0; i < RATE * 0.9; i++) { var t = i / RATE; put(b, s0 + i, (lp(noise()) * 3 * Math.exp(-t * 7) + noise() * 0.25 * Math.exp(-t * 3) * (rnd() < 0.02 ? 3 : 0.4)) * 0.5, pan); } } return b; },
  sizzle: function () { seed = 67; var b = buf(1.6), bp = bandpass(5000, 0.8); for (var i = 0; i < b.l.length; i++) { var t = i / RATE; put(b, i, bp(noise()) * (0.5 + 0.5 * Math.sin(t * 40) * (rnd() < 0.002 ? 2 : 1)) * Math.min(1, t * 10, (1.6 - t) * 4) * 0.35, 0); } return b; },
  crinkle: function () { seed = 71; var b = buf(0.9); for (var k = 0; k < 40; k++) { var at = Math.floor(rnd() * b.l.length * 0.85), bp = bandpass(2500 + rnd() * 4000, 2); for (var i = 0; i < 700; i++) put(b, at + i, bp(noise()) * Math.exp(-i / 120) * 0.5, rnd() * 0.6 - 0.3); } return b; },
  soda: function () { seed = 73; var b = buf(1.2), bp = bandpass(6000, 1); for (var i = 0; i < b.l.length; i++) { var t = i / RATE; var v = (t < 0.05 ? noise() * (1 - t / 0.05) * 0.9 : 0) + bp(noise()) * Math.exp(-t * 2.5) * 0.3 + (rnd() < 0.0015 ? 0.4 : 0); put(b, i, v * 0.6, 0); } return b; },
  register: function () { var b = buf(1.2); [[0, 2093], [0.12, 2637]].forEach(function (x) { for (var i = 0; i < RATE; i++) { var t = i / RATE; put(b, Math.floor(x[0] * RATE) + i, (Math.sin(2 * Math.PI * x[1] * t) + 0.3 * Math.sin(2 * Math.PI * x[1] * 2.76 * t)) * Math.exp(-t * 4) * 0.25, 0); } }); return b; }
};
var SOUND_NAMES = Object.keys(MAKERS);
var MUSIC = ["anthem", "stretch", "homer", "win", "charge"];
var GUIDE = { crowd: "the crowd at the ballpark", windup: "the pitcher winds up", swish: "a swing", glove: "the ball pops into a glove", bat_crack: "the crack of the bat", bat_crush: "a big hit: often a home run",
  bat_foul: "a thin crack: a foul ball", bat_ground: "a ground ball", cheer: "the crowd cheers", groan: "the crowd groans", ooh: "the crowd says ooh", organ_short: "the ballpark organ between plays",
  fireworks: "fireworks after a home team home run", sizzle: "the grill at the concession stand", crinkle: "a snack bag", soda: "a soda can opens", register: "the cash register" };
// How loud each sound is, at its loudest point (1 is the most a file can hold).
var LEVEL = { crowd: 0.32, cheer_small: 0.45, cheer: 0.7, cheer_big: 0.9, groan: 0.5, ooh: 0.45, click: 0.3, swish: 0.45, windup: 0.4, glove: 0.85,
  organ_short: 0.6, charge: 0.6, anthem: 0.6, stretch: 0.55, homer: 0.65, win: 0.65, fireworks: 0.85, sizzle: 0.45, crinkle: 0.5, soda: 0.6, register: 0.55 };
function normalize(b, peak) {
  var m = 0; for (var i = 0; i < b.l.length; i++) m = Math.max(m, Math.abs(b.l[i]), Math.abs(b.r[i]));
  if (m > 0) { var k = peak / m; for (var j = 0; j < b.l.length; j++) { b.l[j] *= k; b.r[j] *= k; } }
  return b;
}
function make(name) { return normalize((MAKERS[name] || MAKERS.click)(), LEVEL[name] || 0.8); }
// 24-bit stereo WAV file bytes: uncompressed.
function wavBytes(b) {
  var n = b.l.length, out = new Uint8Array(44 + n * 6), v = new DataView(out.buffer);
  var w = function (o, s) { for (var i = 0; i < s.length; i++) out[o + i] = s.charCodeAt(i); };
  w(0, "RIFF"); v.setUint32(4, 36 + n * 6, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 2, true);
  v.setUint32(24, RATE, true); v.setUint32(28, RATE * 6, true); v.setUint16(32, 6, true); v.setUint16(34, 24, true); w(36, "data"); v.setUint32(40, n * 6, true);
  for (var i = 0, o = 44; i < n; i++) {
    for (var c = 0; c < 2; c++) {
      var x = Math.max(-1, Math.min(1, (c ? b.r : b.l)[i])), s = Math.round(x * 8388607); if (s < 0) s += 16777216;
      out[o++] = s & 255; out[o++] = (s >> 8) & 255; out[o++] = (s >> 16) & 255;
    }
  }
  return out;
}
return { RATE: RATE, SOUND_NAMES: SOUND_NAMES, MUSIC: MUSIC, GUIDE: GUIDE, make: make, pitchSound: pitchSound, meterTone: meterTone, wavBytes: wavBytes };
}
var SK = BallparkSounds();
if (typeof module !== "undefined") module.exports = SK;
