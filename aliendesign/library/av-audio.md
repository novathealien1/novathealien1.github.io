# av-audio.js · Web Audio engine

**Version 1.1.0** · `assets/av-audio.js`

## What it provides

Reusable runtime for any page that needs 16-step drum sequencing. Decoupled
from the Code Composer Studio page so the same engine can drive a sampler
view, a beat-looper, or a teaching surface later.

- 24-pad grid (4 banks × 6 rows) feeding 16-step sequencer
- HSL knobs → carrier / filter cutoff / FM depth in real time
- Master volume slider with scheduling look-ahead
- Transport: play / pause / reset
- Emitter pattern: `AvAudio.on('tick', cb)` so multiple listeners can react

## Public API

```js
AvAudio.attach(tileCanvas)
AvAudio.play() / .pause() / .reset()
AvAudio.setVolume(0..1)
AvAudio.togglePad(idx) / .setPads([24bool]) / .getPads()
AvAudio.seek(sec)        // new: jump to time
AvAudio.rewind()         // new: jump to 0
AvAudio.fastForward()    // new: jump to end
AvAudio.on(event, cb)    // 'play' | 'pause' | 'tick' | 'end' | 'seek' | 'pads'
```

## 2026 standard checklist

- [x] ESM-friendly IIFE, no globals leak
- [x] AudioContext created lazily on first user gesture
- [x] Schedules look-ahead 0.1s, never blocks on rAF
- [x] All knobs emit so DOM and audio stay in sync
- [x] No `eval`, no innerHTML writes from callbacks
- [ ] Reverb / filter node graph (planned for v1.2)
- [ ] MIDI input via Web MIDI API (planned, gated by permission UX)
