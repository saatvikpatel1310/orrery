"""ORRERY films: the score and every sound effect, synthesised from scratch (pulse, triangle, noise: the sound of the hardware era).
usage: py audio.py <teaser|launch> <cues.json> <out.wav> [from] [to]
The film exports its cue list (scene markers, key presses, letters, planets...), so every sound lands on its frame."""
import sys, json, wave
import numpy as np

SR = 48000
NOTE = {'C': 0, 'C#': 1, 'Db': 1, 'D': 2, 'D#': 3, 'Eb': 3, 'E': 4, 'F': 5, 'F#': 6, 'Gb': 6, 'G': 7, 'G#': 8, 'Ab': 8, 'A': 9, 'A#': 10, 'Bb': 10, 'B': 11}


def hz(n):
    if isinstance(n, (int, float)):
        return float(n)
    return 440.0 * 2 ** ((NOTE[n[:-1]] + 12 * (int(n[-1]) + 1) - 69) / 12)


def S(sec):
    return int(round(sec * SR))


# ----------------------------------------------------------------------------------------------- oscillators
def phase(f, n):
    f = np.broadcast_to(np.asarray(f, dtype=np.float64), (n,))
    return np.cumsum(f) / SR


def sq(f, n, duty=.5):
    return np.where(phase(f, n) % 1 < duty, 1.0, -1.0)


def tri(f, n):                        # 4-bit stepped triangle, like the old sound chips
    v = 4 * np.abs(phase(f, n) % 1 - .5) - 1
    return np.round(v * 7.5) / 7.5


def sine(f, n):
    return np.sin(2 * np.pi * phase(f, n))


def noise(n, seed=1, period=1):
    r = np.random.default_rng(seed).uniform(-1, 1, (n + period - 1) // period)
    return np.repeat(r, period)[:n]


def env(n, a=.005, d=.08, s=.6, r=.06, hold=None):
    """ADSR over n samples; release happens in the last r seconds"""
    t = np.arange(n) / SR
    L = n / SR
    e = np.ones(n) * s
    if a > 0:
        e = np.where(t < a, t / a, e)
    dm = (t >= a) & (t < a + d)
    e[dm] = 1 - (1 - s) * (t[dm] - a) / d
    if r > 0:
        rm = t > L - r
        e[rm] *= np.clip((L - t[rm]) / r, 0, 1)
    return e


def expdec(n, tau):
    return np.exp(-np.arange(n) / SR / tau)


# ----------------------------------------------------------------------------------------------- filters (FFT)
def _shape(x, fn):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X * fn(np.maximum(f, 1e-3)), len(x))


def lp(x, fc, order=2):
    return _shape(x, lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * order)))


def hp(x, fc, order=2):
    return _shape(x, lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * order)))


def bp(x, fc, q=1.5):
    return _shape(x, lambda f: 1 / np.sqrt(1 + (q * (f / fc - fc / f)) ** 2))


def sweep(x, fc0, fc1, kind='lp', chunk=.02):
    """time-varying filter by overlap-add of short windows"""
    n, hop = len(x), S(chunk)
    out = np.zeros(n + 2 * hop)
    win = np.hanning(2 * hop)
    for i in range(0, n, hop):
        seg = np.zeros(2 * hop)
        part = x[i:i + 2 * hop]
        seg[:len(part)] = part
        q = i / max(1, n - 1)
        fc = fc0 * (fc1 / fc0) ** q
        y = (lp if kind == 'lp' else bp if kind == 'bp' else hp)(seg * win, fc)
        out[i:i + 2 * hop] += y
    return out[:n] * .75


def reverb_ir(sec=2.4, seed=3, damp=5000):
    n = S(sec)
    ir = noise(n, seed) * np.exp(-np.arange(n) / SR / (sec / 6.5))
    ir = lp(ir, damp)
    ir[:S(.012)] *= np.linspace(0, 1, S(.012))
    return ir / np.sqrt(np.sum(ir ** 2))


def convolve(x, ir):
    n = len(x) + len(ir) - 1
    N = 1 << (n - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(ir, N), N)[:len(x)]


def tapestop(x, i0, dur):
    """from sample i0, playback slows to a stop over dur seconds (the 'record stops' moment)"""
    n = S(dur)
    rate = np.linspace(1, 0, n) ** 1.6
    pos = i0 + np.cumsum(rate)
    seg = np.interp(pos, np.arange(len(x)), x)
    y = x.copy()
    y[i0:i0 + n] = seg[:len(y) - i0] if i0 + n > len(y) else seg
    y[i0 + n:] = 0
    return y


# ----------------------------------------------------------------------------------------------- the mix
class Mix:
    def __init__(self, dur):
        self.n = S(dur) + SR * 3
        self.bus = {k: np.zeros((2, self.n)) for k in ('music', 'drums', 'sfx', 'voice', 'verb')}

    def add(self, sig, t0, g=1.0, pan=0.0, bus='music', verb=0.0):
        i = S(t0)
        if i >= self.n or len(sig) == 0:
            return
        if i < 0:
            sig = sig[-i:]
            i = 0
        m = min(len(sig), self.n - i)
        l, r = np.sqrt((1 - pan) / 2) * 1.414, np.sqrt((1 + pan) / 2) * 1.414
        self.bus[bus][0, i:i + m] += sig[:m] * g * l
        self.bus[bus][1, i:i + m] += sig[:m] * g * r
        if verb:
            self.bus['verb'][0, i:i + m] += sig[:m] * g * verb * l
            self.bus['verb'][1, i:i + m] += sig[:m] * g * verb * r


def voice(kind, f, dur, a=.004, d=.08, s=.55, r=.05, duty=.25, vib=0.0, slide=None, gain=1.0):
    n = S(dur + r)
    ff = np.full(n, hz(f))
    if slide is not None:
        ff = hz(f) * (hz(slide) / hz(f)) ** np.clip(np.arange(n) / S(dur), 0, 1)
    if vib:
        t = np.arange(n) / SR
        ff = ff * (1 + vib * np.sin(2 * np.pi * 5.5 * t) * np.clip(t / .25 - .6, 0, 1))
    w = {'sq': lambda: sq(ff, n, duty), 'tri': lambda: tri(ff, n), 'sine': lambda: sine(ff, n),
         'saw': lambda: 2 * (phase(ff, n) % 1) - 1}[kind]()
    return w * env(n, a, d, s, r) * gain


def play(mix, kind, notes, t0, step, g=1.0, pan=0.0, bus='music', verb=0.0, **kw):
    """notes: list of None | 'C5' | ('C5', steps) | (['C4','E4'], steps)"""
    t = t0
    for it in notes:
        if it is None:
            t += step
            continue
        nn, ln = (it, 1) if not isinstance(it, tuple) else it
        for x in (nn if isinstance(nn, list) else [nn]):
            mix.add(voice(kind, x, ln * step * .92, **kw), t, g, pan, bus, verb)
        t += ln * step


# ----------------------------------------------------------------------------------------------- drums
def kick(g=1.0):
    n = S(.42)
    f = 52 + 140 * np.exp(-np.arange(n) / SR / .035)
    return (sine(f, n) * expdec(n, .16) + .25 * noise(n, 5) * expdec(n, .008)) * g


def snare(g=1.0, seed=2):
    n = S(.25)
    return (.8 * hp(noise(n, seed), 1200) * expdec(n, .07) + .35 * tri(np.full(n, 190.0), n) * expdec(n, .05)) * g


def hat(g=1.0, open_=False, seed=9):
    n = S(.3 if open_ else .05)
    return hp(noise(n, seed, 1), 7000) * expdec(n, .09 if open_ else .012) * g


def crash(g=1.0, seed=4, dur=2.2):
    n = S(dur)
    return hp(noise(n, seed) + .5 * noise(n, seed + 1, 3), 4500) * expdec(n, dur / 6) * g * .5


# ----------------------------------------------------------------------------------------------- sound effects
def sfx_tick(fast=False, alt=0):
    n = S(.05)
    f = 2400 if alt % 2 == 0 else 1900
    return (.6 * sine(np.full(n, f * (1.3 if fast else 1)), n) * expdec(n, .006) + .5 * hp(noise(n, 11 + alt), 3000) * expdec(n, .003))


def sfx_type(i):
    n = S(.04)
    return (bp(noise(n, 30 + i % 9), 2600 + (i % 5) * 300, 2) * expdec(n, .006) * 1.6 + .3 * sq(np.full(n, 1100.0 + (i % 3) * 90), n, .5) * expdec(n, .004))


def sfx_blip(ch, i, p=1):
    """Sark's voice: a short pulse per letter, pitch from the letter"""
    base = 392.0 if p == 1 else 523.0
    k = (ord(ch) * 7 + i * 3) % 9
    f = base * 2 ** ([0, 2, 4, 7, 9, 12, 4, 7, 2][k] / 12)
    n = S(.055)
    ff = f * (1 + .06 * np.exp(-np.arange(n) / SR / .01))
    return sq(ff, n, .25) * env(n, .002, .02, .5, .02) * .55


def sfx_whoosh(dur=1.0, up=True):
    n = S(dur)
    x = noise(n, 21)
    y = sweep(x, 300 if up else 6000, 6000 if up else 250, 'bp')
    e = np.sin(np.linspace(0, np.pi, n)) ** 1.5 if not up else np.linspace(0, 1, n) ** 2.2
    return y * e * 3


def sfx_fall(dur=.34):
    n = S(dur)
    f = 1800 * (120 / 1800) ** (np.arange(n) / n)
    return sq(f, n, .5) * np.linspace(.2, .8, n) * .35 + sfx_whoosh(dur, True)[:n] * .6


def sfx_slam():
    n = S(2.4)
    f = 70 * (28 / 70) ** np.clip(np.arange(n) / S(1.2), 0, 1)
    sub = sine(f, n) * expdec(n, .55) * 1.4
    body = lp(noise(n, 40), 900) * expdec(n, .18) * 2.2
    clank = (sq(np.full(n, 311.0), n, .3) + sq(np.full(n, 466.0 * 1.01), n, .5) + sq(np.full(n, 740.0), n, .4)) * expdec(n, .09) * .25
    return sub + body + clank


def sfx_crumble(dur=2.2):
    n = S(dur)
    out = np.zeros(n)
    rng = np.random.default_rng(8)
    for k in range(260):
        t = (rng.random() ** 1.6) * (dur - .1)
        g = (1 - t / dur) * (.3 + .7 * rng.random())
        m = S(.012 + rng.random() * .02)
        c = bp(noise(m, 100 + k), 1500 + rng.random() * 4000, 2) * expdec(m, .005) * g
        i = S(t)
        out[i:i + m] += c[:max(0, min(m, n - i))]
    return out * 1.4 + lp(noise(n, 77), 500) * np.linspace(.4, 0, n) * .5


def sfx_flick():
    n = S(.08)
    return (sq(np.full(n, 880.0) * (1 + 2 * np.exp(-np.arange(n) / SR / .01)), n, .125) * .4 + hp(noise(n, 61), 4000) * .6) * expdec(n, .02)


def sfx_ignite():
    n = S(2.6)
    sh = hp(noise(n, 70), 5000) * expdec(n, .7) * .7
    sw = sfx_whoosh(.5, True)
    tone = sum(sq(np.full(n, hz(x)), n, .125) * expdec(n, 1.1) for x in ('A4', 'E5', 'A5', 'C#6')) * .12
    sub = sine(np.full(n, 55.0), n) * expdec(n, .8) * .9
    out = sh + tone + sub
    out[:len(sw)] += 0  # the riser is placed before ignite by the caller
    return out


def sfx_pluck(f, dur=.9, duty=.25, g=1.0):
    n = S(dur)
    return (sq(np.full(n, hz(f)), n, duty) * .6 + sq(np.full(n, hz(f) * 2.003), n, .5) * .15) * expdec(n, dur / 3.5) * g


def sfx_sparkle(seed=1, dur=.5):
    n = S(dur)
    out = np.zeros(n)
    rng = np.random.default_rng(seed)
    for k in range(7):
        t = k * .045 + rng.random() * .02
        f = 2000 + rng.random() * 3000
        m = S(.06)
        i = S(t)
        if i + m < n:
            out[i:i + m] += sq(np.full(m, f), m, .5) * expdec(m, .015) * (1 - k / 8) * .25
    return out


def sfx_rumble(dur):
    n = S(dur)
    x = lp(noise(n, 90), 160) * 6 * np.linspace(.2, 1.0, n) ** 1.3
    x += sine(np.full(n, 41.0) * (1 + .03 * np.sin(np.arange(n) / SR * 30)), n) * np.linspace(.1, .7, n)
    return x


def sfx_crack(i):
    n = S(.5)
    return (hp(noise(n, 120 + i), 1500) * expdec(n, .03) * 1.6 + lp(noise(n, 140 + i), 400) * expdec(n, .12) * 1.4
            + sq(np.full(n, 1700.0 + 200 * i), n, .5) * expdec(n, .01) * .3)


def sfx_boom():
    n = S(4.5)
    f = 90 * (30 / 90) ** np.clip(np.arange(n) / S(1.0), 0, 1)
    return sine(f, n) * expdec(n, 1.0) * 1.6 + lp(noise(n, 150), 1200) * expdec(n, .35) * 1.8 + crash(1.0, 151, 4.5)[:n] * .9


def sfx_off():
    n = S(.5)
    f = 1400 * (60 / 1400) ** (np.arange(n) / n)
    return sine(f, n) * expdec(n, .2) * .7 + hp(noise(n, 160), 2000) * expdec(n, .01) * .6


def sfx_key():
    """a calculator key press: plastic click + thump"""
    n = S(.12)
    return bp(noise(n, 170), 3200, 2.5) * expdec(n, .006) * 2.2 + lp(noise(n, 171), 500) * expdec(n, .02) * 1.5 + sine(np.full(n, 160.0), n) * expdec(n, .03) * .5


def sfx_step(i):
    n = S(.35)
    return lp(noise(n, 180 + i % 2), 260) * expdec(n, .06) * 3.2 + sine(np.full(n, 70.0 - (i % 2) * 6), n) * expdec(n, .07) * 1.2


def sfx_glitch(seed=1, dur=.25):
    n = S(dur)
    rng = np.random.default_rng(seed)
    out = np.zeros(n)
    for k in range(10):
        i = S(rng.random() * dur * .9)
        m = S(.01 + rng.random() * .03)
        f = 100 + rng.random() * 2000
        seg = sq(np.full(m, f), m, rng.choice([.125, .25, .5])) * .5
        out[i:i + m] += seg[:max(0, min(m, n - i))]
    return out + hp(noise(n, seed), 2000) * .3 * expdec(n, .1)


def sfx_coin(g=1.0):
    n1, n2 = S(.06), S(.35)
    return np.concatenate([sq(np.full(n1, hz('B5')), n1, .5) * .5, sq(np.full(n2, hz('E6')), n2, .5) * expdec(n2, .1) * .5]) * g


MOTIF = ['C5', 'E5', 'G5', 'A5', 'G5', 'C6']   # six planets, six notes


# ----------------------------------------------------------------------------------------------- FILM 1: LOCKED
def teaser(mix, cues, dur):
    sec = {c[2]['name']: c[0] for c in cues if c[1] == 'sec'}
    b = 60 / 140
    # --- PERIOD 4: a quiet pad and the room
    t0, t1 = 0, sec['before']
    for ch, g in ((['A3', 'C4', 'E4', 'B4'], .05),):
        for x in ch:
            v = voice('tri', x, t1 - t0 + .2, a=1.5, d=.1, s=1, r=.4) + voice('sq', x, t1 - t0 + .2, a=2, d=.1, s=1, r=.4, duty=.125) * .25
            mix.add(v, t0, g, 0, 'music', .6)
    mix.add(lp(noise(S(t1), 3), 900) * .025, 0, 1, 0, 'music')
    # --- BEFORE: the bright old-days tune (filtered later as a memory)
    mem = Mix(dur)
    tb = sec['before']
    prog = [['C4', 'E4', 'G4'], ['B3', 'D4', 'G4'], ['A3', 'C4', 'E4'], ['A3', 'C4', 'F4']]
    roots = ['C2', 'G2', 'A2', 'F2']
    for bar in range(7):
        tt = tb + bar * 4 * b
        k = bar % 4
        r = roots[k]
        hi = r[:-1] + str(int(r[-1]) + 1)
        play(mem, 'tri', [r, hi] * 4, tt, b / 2, g=.55)
        arp = (prog[k] + [prog[k][1]]) * 4
        play(mem, 'sq', [x[:-1] + str(int(x[-1]) + 1) for x in arp], tt, b / 4, g=.07, duty=.125, d=.03, s=.3, r=.02)
        for q in range(4):
            mem.add(kick(.8), tt + q * b, 1, 0, 'drums') if q % 2 == 0 else mem.add(snare(.45), tt + q * b, 1, 0, 'drums')
            mem.add(hat(.18), tt + q * b + b / 2, 1, .2, 'drums')
    b1 = [('E5', 2), 'G5', 'C6', 'B5', 'C6', ('G5', 2)]
    b2 = [('D5', 2), 'G5', 'B5', 'A5', 'B5', ('D6', 2)]
    b3 = [('C6', 2), 'B5', 'A5', ('E5', 2), ('A5', 2)]
    b4 = ['F5', 'A5', 'C6', 'A5', ('G5', 4)]
    b6 = [('D6', 2), 'C6', 'B5', ('G5', 2), ('B5', 2)]
    mel = b1 + b2 + b3 + b4 + b1 + b6 + b1
    play(mem, 'sq', mel, tb, b / 2, g=.16, duty=.25, vib=.004, d=.06, s=.6, r=.04)
    m = mem.bus['music'] + mem.bus['drums']
    i0 = S(sec['tape'])
    for c in range(2):
        m[c] = lp(m[c], 5200) * np.clip((np.arange(mix.n) - S(tb)) / S(.35), 0, 1)
        m[c] = tapestop(m[c], i0, .62)
    mix.bus['music'] += m * .9
    # the "GAMES." hit
    for c in cues:
        if c[1] == 'hit':
            mix.add(crash(.5, 7, 1.6), c[0], 1, 0, 'drums')
            for x in ['C4', 'G4', 'C5', 'E5']:
                mix.add(sfx_pluck(x, 1.2, .5, .25), c[0], 1, 0, 'music', .3)
    # the lock's hum: a low, cold note from the slam until the silence
    tl = sec['lock']
    hum = voice('tri', 'A1', sec['silence'] - tl + .5, a=.4, s=1, r=.8) + voice('sq', 'A2', sec['silence'] - tl + .5, a=1.2, s=1, r=.8, duty=.125) * .2
    mix.add(hum * (1 + .25 * np.sin(np.arange(len(hum)) / SR * 2.1)), tl + .3, .28, 0, 'music', .3)
    # --- SILENCE: drone and a lonely line
    ts, ta = sec['silence'], sec['archive']
    for x, g in (('A1', .35), ('E2', .14)):
        v = voice('tri', x, ta - ts + 1, a=1.0, d=.1, s=1, r=1)
        mix.add(v * (1 + .3 * np.sin(np.arange(len(v)) / SR * 1.3)), ts - .6, g, 0, 'music', .3)
    lonely = [('E5', 1.0), ('D5', .6), ('C5', .9), None, ('A4', 1.2), ('B4', .5), ('C5', .5), ('A4', 1.4)]
    t = ts + .5
    for it in lonely:
        if it is None:
            t += .4
            continue
        mix.add(voice('tri', it[0], it[1], a=.02, d=.2, s=.6, r=.4), t, .32, -.2, 'music', .9)
        t += it[1]
    # --- ARCHIVE: dark shimmer
    tg = sec['spark']
    rng = np.random.default_rng(4)
    for k in range(26):
        tt = ta + .2 + k * (tg - ta - .2) / 26
        f = ['A5', 'E6', 'C6', 'B5', 'A6', 'E5'][rng.integers(6)]
        mix.add(voice('sq', f, .08, duty=.125, d=.03, s=.2, r=.15), tt, .05 + .05 * k / 26, rng.uniform(-.7, .7), 'music', 1.2)
    mix.add(voice('tri', 'A1', tg - ta + .5, a=.8, s=1, r=.3), ta, .3, 0, 'music', .2)
    mix.add(sfx_whoosh(1.2, True), tg - 1.2, .35, 0, 'sfx', .4)
    # --- SPARK: hope builds, 140 BPM
    pops = sorted(c[0] for c in cues if c[1] == 'pop')
    tc = sec['crack']
    bars = [(['A3', 'C4', 'E4'], 'A1'), (['F3', 'A3', 'C4'], 'F1'), (['C4', 'E4', 'G4'], 'C2'), (['G3', 'B3', 'D4'], 'G1')]
    t = tg + .25
    bi = 0
    while t < pops[0] - .01:
        ch, root = bars[bi % 4]
        L = min(4 * b, pops[0] - t)
        for x in ch:
            mix.add(voice('sq', x, L, a=.3, d=.1, s=1, r=.2, duty=.125), t, .045, 0, 'music', .6)
        mix.add(voice('tri', root, L, a=.05, s=1, r=.1), t, .3, 0, 'music')
        arp = [ch[0], ch[1], ch[2], ch[1]]
        nst = int(L / (b / 4))
        prog_g = .03 + .05 * min(1, (t - tg) / (pops[0] - tg))
        play(mix, 'sq', [(arp[i % 4][:-1] + str(int(arp[i % 4][-1]) + 1)) for i in range(nst)], t, b / 4, g=prog_g, pan=.3, duty=.25, d=.03, s=.25, r=.03, verb=.4)
        t += 4 * b
        bi += 1
    # planets: the motif, and the turn to C major
    for i, tp in enumerate(pops):
        mix.add(sfx_pluck(MOTIF[i], 1.4, .25, .42), tp, 1, (i - 2.5) / 4, 'music', .6)
        mix.add(sfx_sparkle(i + 1), tp, .5, (i - 2.5) / 3, 'sfx')
        mix.add(kick(.75), tp, 1, 0, 'drums')
        if i % 2 == 1:
            mix.add(snare(.3), tp, 1, 0, 'drums')
    for x in ['C3', 'E3', 'G3', 'C4', 'E4']:
        mix.add(voice('sq', x, tc - pops[0] + .4, a=.4, s=1, r=.3, duty=.125), pops[0], .05, 0, 'music', .6)
    mix.add(voice('tri', 'C2', tc - pops[0], a=.02, s=1, r=.2), pops[0], .4, 0, 'music')
    # --- CRACK: rumble, roll and riser into the boom
    tboom = sec['title']
    n = int((tboom - tc) / (b / 4))
    for k in range(n):
        q = k / n
        tt = tc + (tboom - tc) * (1 - (1 - q) ** 1.35)
        mix.add(snare(.12 + .45 * q, 3 + k % 3), tt, 1, 0, 'drums')
    rn = S(tboom - tc)
    riser = sq(220 * 4 ** (np.arange(rn) / rn), rn, .25) * np.linspace(0, 1, rn) ** 2 * .12
    mix.add(riser, tc, 1, 0, 'music', .3)
    mix.add(sfx_whoosh(tboom - tc, True), tc, .6, 0, 'sfx')
    for x in ['G2', 'D3', 'G3', 'C4', 'D4']:
        mix.add(voice('sq', x, tboom - tc, a=1.2, s=1, r=.02, duty=.125), tc, .06, 0, 'music', .5)
    # --- TITLE: boom, the motif as the letters land, then a shimmering C major
    toff = sec['off']
    for x in ['C2', 'C3']:
        mix.add(voice('tri', x, toff - tboom, a=.01, d=1.5, s=.5, r=1.0), tboom, .5, 0, 'music')
    for x in ['C4', 'E4', 'G4', 'C5', 'E5', 'G5']:
        mix.add(voice('sq', x, toff - tboom, a=.01, d=2.5, s=.35, r=1.0, duty=.25), tboom, .05, 0, 'music', .7)
    letters = sorted(c[0] for c in cues if c[1] == 'letter')
    for i, tl in enumerate(letters):
        mix.add(sfx_pluck(MOTIF[i], 1.6, .25, .5), tl, 1, (i - 2.5) / 4, 'music', .7)
        mix.add(sfx_pluck(MOTIF[i], 1.2, .5, .2), tl + b * .75, 1, -(i - 2.5) / 4, 'music', .9)    # echo
    t = letters[-1] + .9
    padc = [(['C4', 'E4', 'G4', 'D5'], 'C2'), (['A3', 'C4', 'E4', 'B4'], 'A1'), (['F3', 'A3', 'C4', 'G4'], 'F1'), (['G3', 'B3', 'D4', 'A4'], 'G1')]
    k = 0
    while t < toff - .2:
        ch, root = padc[k % 4]
        L = min(1.5, toff - t)
        for x in ch:
            mix.add(voice('sq', x, L, a=.25, d=.2, s=.8, r=.4, duty=.125), t, .045, 0, 'music', .8)
        mix.add(voice('tri', root, L, a=.05, s=1, r=.3), t, .3, 0, 'music')
        play(mix, 'sq', [(ch[i % 4][:-1] + str(int(ch[i % 4][-1]) + 1)) for i in range(int(L / (b / 2)))], t, b / 2, g=.05, pan=-.3, duty=.25, d=.04, s=.3, r=.1, verb=.8)
        t += 1.5
        k += 1


# ----------------------------------------------------------------------------------------------- FILM 2: PRESS ANY KEY
CH = {'C': (['C4', 'E4', 'G4'], 'C2'), 'G': (['B3', 'D4', 'G4'], 'G1'), 'Am': (['A3', 'C4', 'E4'], 'A1'), 'F': (['A3', 'C4', 'F4'], 'F1'),
      'Em': (['G3', 'B3', 'E4'], 'E2'), 'Dm': (['A3', 'D4', 'F4'], 'D2')}
HOOK = [[('C5', 1), ('E5', 1), ('G5', 1), ('A5', 3), ('G5', 1), ('C6', 1)],
        [('B5', 2), ('A5', 1), ('G5', 1), ('D5', 2), ('G5', 2)],
        [('C6', 1), ('B5', 1), ('A5', 1), ('E5', 3), ('A5', 1), ('C6', 1)],
        [('C6', 2), ('A5', 2), ('G5', 4)]]


def up(n, k=1):
    return n[:-1] + str(int(n[-1]) + k)


def groove(mix, t, b, chord, lead=None, g=1.0, snare_=True, kick_='four', stabs=True, arp=True, hats=8, leadg=.15):
    """one bar of the band: kick, snare, hats, bass, offbeat stabs, an arpeggio and (optionally) the lead"""
    ch, root = CH[chord]
    for q in range(4):
        tt = t + q * b
        if kick_ == 'four' or (kick_ == 'half' and q == 0):
            mix.add(kick(.95 * g), tt, 1, 0, 'drums')
        if snare_ and ((kick_ != 'half' and q in (1, 3)) or (kick_ == 'half' and q == 2)):
            mix.add(snare(.55 * g, 2 + q), tt, 1, 0, 'drums', .15)
        per = hats // 4
        for h in range(per):
            mix.add(hat(.16 * g * (1.3 if h % 2 else .8), seed=9 + h), tt + h * b / per, 1, .25, 'drums')
    play(mix, 'tri', [root, up(root)] * 4, t, b / 2, g=.62 * g)
    mix.add(voice('sq', root, 4 * b * .95, duty=.125, a=.005, d=.2, s=.4, r=.05), t, .07 * g, 0, 'music')
    if stabs:
        for q in range(4):
            for x in ch:
                mix.add(voice('sq', x, b * .35, duty=.5, d=.05, s=.5, r=.03), t + q * b + b / 2, .05 * g, (-.3, .3)[q % 2], 'music', .2)
    if arp:
        a4 = [up(ch[0]), up(ch[1]), up(ch[2]), up(ch[1])]
        play(mix, 'sq', a4 * 4, t, b / 4, g=.035 * g, pan=-.35, duty=.125, d=.03, s=.25, r=.02, verb=.3)
    if lead:
        play(mix, 'sq', lead, t, b / 2, g=leadg * g, duty=.25, vib=.006, d=.08, s=.6, r=.05, verb=.35)
        play(mix, 'sq', lead, t + b * .75, b / 2, g=leadg * .3 * g, pan=.5, duty=.25, d=.08, s=.5, r=.05)      # echo


def launch(mix, cues, dur):
    sec = {c[2]['name']: c[0] for c in cues if c[1] == 'sec'}
    b = 60 / 128
    BAR = 4 * b
    prog = ['C', 'G', 'Am', 'F']
    # hook: ticking, a held graph tone, a riser; then silence before the drop
    drop = sec['drop']
    for k in range(int((drop - .2) / (b / 4))):
        mix.add(hat(.05 + .12 * k / 14, seed=9), k * b / 4, 1, .2, 'drums')
    mix.add(voice('sine', 'C6', drop - .3, a=.05, s=1, r=.1) * .6 + voice('sine', 'G6', drop - .3, a=.05, s=1, r=.1) * .25, 0, .08, 0, 'music', .5)
    n = S(drop - .16)
    mix.add(sweep(noise(n, 5), 400, 9000, 'bp') * np.linspace(0, 1, n) ** 2 * 2.2, 0, .5, 0, 'music')
    mix.add(sq(110 * 8 ** (np.arange(n) / n), n, .125) * np.linspace(0, 1, n) ** 3 * .1, 0, 1, 0, 'music')
    # drop + words: full groove, the hook
    mix.add(crash(1.0, 4, 2.4), drop, 1, 0, 'drums')
    mix.add(sfx_boom()[:S(1.5)] * np.linspace(1, 0, S(1.5)), drop, .6, 0, 'sfx')
    nb = int(round((sec['splash'] - drop) / BAR))
    for i in range(nb):
        groove(mix, drop + i * BAR, b, prog[i % 4], HOOK[i % 4])
    # splash: breakdown, pads and arp; the motif comes from the planets and the letters
    ts = sec['splash']
    for i in range(2):
        ch, root = CH[prog[(3 + i) % 4]]
        t = ts + i * BAR
        for x in ch + [up(ch[0])]:
            mix.add(voice('sq', x, BAR, a=.3, s=1, r=.2, duty=.125), t, .045, 0, 'music', .6)
        mix.add(voice('tri', root, BAR, a=.02, s=1, r=.1), t, .45, 0, 'music')
        play(mix, 'sq', [up(ch[k % 3]) for k in range(16)], t, b / 4, g=.04, pan=.3, duty=.25, d=.03, s=.3, r=.02, verb=.4)
        for q in range(4):
            mix.add(kick(.6 if i == 0 else .8), t + q * b, 1, 0, 'drums')
            mix.add(hat(.14), t + q * b + b / 2, 1, .2, 'drums')
    for k in range(8):
        mix.add(snare(.2 + .5 * k / 8, 3 + k % 3), ts + 2 * BAR - 2 * b + k * b / 4, 1, 0, 'drums')
    for c in cues:
        if c[1] == 'pop':
            mix.add(sfx_pluck(MOTIF[c[2]['i']], 1.3, .25, .5), c[0], 1, (c[2]['i'] - 2.5) / 4, 'music', .6)
            mix.add(sfx_sparkle(c[2]['i'] + 3), c[0], .4, 0, 'sfx')
        if c[1] == 'letter':
            mix.add(sfx_pluck(MOTIF[c[2]['i']], 1.0, .5, .45 if c[2].get('soft') else .6), c[0], 1, (c[2]['i'] - 2.5) / 5, 'music', .5)
    # the six games: full groove, the hook a little quieter so the game sounds read
    tg = sec['games']
    for i in range(12):
        t = tg + i * BAR
        if i % 2 == 0:
            mix.add(crash(.6, 4 + i, 1.6), t, 1, 0, 'drums')
        groove(mix, t, b, prog[i % 4], HOOK[i % 4] if i % 2 == 0 else None, leadg=.1)
    # Sark: half-time, sly minor
    tk = sec['sark']
    for i, chn in enumerate(['Am', 'F', 'G', 'Em']):
        t = tk + i * BAR
        groove(mix, t, b, chn, None, g=.85, kick_='half', stabs=False, arp=True, hats=8)
        ch, root = CH[chn]
        for x in ch:
            mix.add(voice('sq', x, BAR, a=.1, s=.8, r=.2, duty=.125), t, .04, 0, 'music', .5)
    mix.add(crash(.7, 12, 2), tk, 1, 0, 'drums')
    # the hide key: tense bass and footsteps; at Y= it all stops but an innocent little tune; then the build
    th, ty, tb = sec['hide'], sec['hideY'], sec['back']
    k = 0
    t = th
    while t < ty - .01:
        mix.add(voice('tri', 'A1' if k % 4 < 3 else 'C2', b * .4, d=.05, s=.6, r=.03), t, .7, 0, 'music')
        mix.add(hat(.1, seed=9), t + b / 2, 1, .2, 'drums')
        t += b / 2
        k += 1
    inn = [('E5', 1), ('G5', 1), ('E5', 1), ('C5', 1), ('D5', 2), None, ('G4', 1), ('C5', 1), ('E5', 1), ('D5', 2), ('C5', 2)]
    t = ty + .25
    for it in inn:
        if it is None:
            t += b / 2
            continue
        if t > tb - .1:
            break
        mix.add(voice('sine', it[0], it[1] * b / 2 * .9, a=.01, d=.05, s=.7, r=.04, vib=.01), t, .22, .1, 'music', .5)
        t += it[1] * b / 2
    n = int(BAR / (b / 4))
    for k in range(n):
        q = k / n
        mix.add(snare(.15 + .5 * q, 3 + k % 3), tb + k * b / 4, 1, 0, 'drums')
    nn = S(BAR)
    mix.add(sq(110 * 8 ** (np.arange(nn) / nn), nn, .25) * np.linspace(0, 1, nn) ** 2 * .1, tb, 1, 0, 'music', .3)
    mix.add(sweep(noise(nn, 6), 400, 9000, 'bp') * np.linspace(0, 1, nn) ** 2 * 1.6, tb, .6, 0, 'music')
    play(mix, 'tri', ['G1', 'G2'] * 8, tb, b / 2, g=.6)
    # rapid fire: a stab and a kick on every beat, FREE lands, then a breath
    tr = sec['rapid']
    seq_ = ['C', 'G', 'Am', 'F', 'G', 'C']
    for i in range(6):
        t = tr + i * 2 * b
        mix.add(kick(.8), t + b, 1, 0, 'drums')
        mix.add(hat(.15), t + b + b / 2, 1, .2, 'drums')
        ch, root = CH[seq_[i]]
        mix.add(kick(1.0), t, 1, 0, 'drums')
        if i % 2:
            mix.add(snare(.6), t, 1, 0, 'drums')
        mix.add(hat(.15), t + b / 2, 1, .2, 'drums')
        for x in ch + [up(ch[0])]:
            mix.add(voice('sq', x, b * .6, duty=.5, d=.1, s=.5, r=.05), t, .06, 0, 'music', .3)
        mix.add(voice('tri', root, b * .9, s=.8, r=.03), t, .6, 0, 'music')
    for x in ['C4', 'E4', 'G4', 'C5', 'E5', 'G5']:
        mix.add(voice('sq', x, .5, duty=.5, d=.1, s=.6, r=.05), tr + 10 * b, .07, 0, 'music', .6)
    # finale: the anthem, the motif on the name, IS LIVE, and a last held chord
    tf, tt_, tl, te = sec['finale'], sec['title'], sec['live'], sec['end']
    groove(mix, tf, b, 'C', HOOK[0], leadg=.17)
    mix.add(crash(.9, 20, 2), tf, 1, 0, 'drums')
    groove(mix, tt_, b, 'G', None, g=.9, stabs=False)
    for x in ['B3', 'D4', 'G4']:
        mix.add(voice('sq', x, BAR, a=.05, s=.8, r=.1, duty=.125), tt_, .05, 0, 'music', .5)
    groove(mix, tl, b, 'Am', HOOK[2], leadg=.15)
    groove(mix, tl + BAR, b, 'F', HOOK[3], leadg=.15)
    end_t = tl + 2 * BAR
    mix.add(crash(.9, 30, 3), end_t, 1, 0, 'drums')
    mix.add(kick(1.0), end_t, 1, 0, 'drums')
    L = te - end_t + 1.5
    for x in ['C2', 'C3']:
        mix.add(voice('tri', x, L, d=1.2, s=.4, r=.8), end_t, .5, 0, 'music')
    for x in ['C4', 'E4', 'G4', 'C5', 'E5']:
        mix.add(voice('sq', x, L, d=1.5, s=.3, r=.8, duty=.25), end_t, .05, 0, 'music', .8)
    mix.add(sfx_pluck('C6', 1.8, .25, .5), end_t, 1, 0, 'music', .8)


# ----------------------------------------------------------------------------------------------- shared sound effects from cues
def place_sfx(mix, cues):
    alt = 0
    for t, kind, p in cues:
        if kind == 'tick':
            mix.add(sfx_tick(p.get('fast'), alt), t, .5 if p.get('fast') else .65, .25, 'sfx', .2)
            alt += 1
        elif kind == 'type':
            mix.add(sfx_type(p.get('i', 0)), t, .32, -.1 + .2 * ((p.get('i', 0) % 3) - 1), 'sfx', .1)
        elif kind == 'blip':
            mix.add(sfx_blip(p.get('ch', 'A'), p.get('i', 0), p.get('p', 1)), t, .55, 0, 'voice', .25)
        elif kind == 'tape':
            pass
        elif kind == 'fall':
            mix.add(sfx_fall(), t, .6, 0, 'sfx')
        elif kind == 'slam':
            mix.add(sfx_slam(), t, 1.0, 0, 'sfx', .35)
        elif kind == 'crumble':
            mix.add(sfx_crumble(), t, .7, 0, 'sfx', .3)
        elif kind == 'whoosh':
            mix.add(sfx_whoosh(p.get('dur', 1.0), p.get('up', True)), t, .6, 0, 'sfx', .3)
        elif kind == 'flick':
            mix.add(sfx_flick(), t, .5, 0, 'sfx', .5)
        elif kind == 'ignite':
            mix.add(sfx_ignite(), t, .9, 0, 'sfx', .6)
        elif kind == 'rumble':
            mix.add(sfx_rumble(p.get('dur', 2)), t, .7, 0, 'sfx')
        elif kind == 'crack':
            mix.add(sfx_crack(p.get('i', 0)), t, .9, (p.get('i', 0) % 3 - 1) * .4, 'sfx', .4)
        elif kind == 'boom':
            mix.add(sfx_boom(), t, 1.0, 0, 'sfx', .5)
        elif kind == 'off':
            mix.add(sfx_off(), t, .7, 0, 'sfx')
        elif kind == 'key':
            mix.add(sfx_key(), t, 1.0 * p.get('g', 1), 0, 'sfx', .2)
        elif kind == 'step':
            mix.add(sfx_step(p.get('i', 0)), t, .9 * p.get('g', 1), (-.3 if p.get('i', 0) % 2 else .3) * p.get('pan', 1), 'sfx', .4)
        elif kind == 'glitch':
            mix.add(sfx_glitch(int(t * 100), p.get('dur', .25)), t, .55, 0, 'sfx')
        elif kind == 'eat':
            mix.add(sfx_coin(.35), t, 1, .2, 'sfx')
        elif kind == 'merge':
            mix.add(voice('sq', p.get('n', 'G5'), .06, duty=.5, d=.02, s=.4, r=.03), t, .25, -.2, 'sfx')
        elif kind == 'brick':
            mix.add(voice('sq', p.get('n', 'E6'), .04, duty=.5, d=.02, s=.3, r=.02), t, .22, .3, 'sfx')
        elif kind == 'drop':
            mix.add(voice('tri', 'C4', .1, slide='C3', d=.05, s=.3, r=.03), t, .5, 0, 'sfx')
            mix.add(voice('sq', 'G5', .03, duty=.5, r=.01), t, .2, 0, 'sfx')
        elif kind == 'mark':
            mix.add(voice('sq', p.get('n', 'A5'), .08, duty=.25, d=.04, s=.3, r=.04), t, .3, 0, 'sfx')
        elif kind == 'shard':
            mix.add(sfx_sparkle(int(t * 10), .25), t, .6, 0, 'sfx')
        elif kind == 'swoosh':
            mix.add(sfx_whoosh(p.get('dur', .4), False), t, .45, 0, 'sfx')
        elif kind == 'hitfx':
            mix.add(crash(.45, 31, 1.4), t, 1, 0, 'drums')


def master(mix, t_from, t_to):
    ir = [reverb_ir(2.6, 3), reverb_ir(2.6, 5)]
    verb = np.stack([convolve(mix.bus['verb'][c], ir[c]) for c in range(2)]) * .35
    music = mix.bus['music']
    out = music * .9 + mix.bus['drums'] * .9 + mix.bus['sfx'] * .85 + mix.bus['voice'] * .8 + verb
    out = np.stack([lp(out[c], 15000) for c in range(2)])
    out = out[:, S(t_from):S(t_to) + S(.05)]
    # level by loudness, not by the single loudest peak, then a soft limiter (Reels play loud)
    mono = out.mean(0)
    w = S(.4)
    rms = np.sqrt(np.convolve(mono ** 2, np.ones(w) / w, 'same'))
    ref = np.percentile(rms[rms > 1e-4], 90) if np.any(rms > 1e-4) else 1
    out = out * (.24 / ref)
    out = np.tanh(out * 1.1) * .95
    fade = S(.03)
    out[:, -fade:] *= np.linspace(1, 0, fade)
    return out


def write_wav(path, x):
    y = (np.clip(x, -1, 1) * 32767).astype(np.int16).T.copy()
    with wave.open(path, 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(y.tobytes())


if __name__ == '__main__':
    film, cuesp, out = sys.argv[1], sys.argv[2], sys.argv[3]
    data = json.load(open(cuesp))
    dur = data['duration']
    t_from = float(sys.argv[4]) if len(sys.argv) > 4 else 0
    t_to = float(sys.argv[5]) if len(sys.argv) > 5 else dur
    mix = Mix(dur)
    cues = data['cues']
    {'teaser': teaser, 'launch': launch}[film](mix, cues, dur)
    place_sfx(mix, cues)
    write_wav(out, master(mix, t_from, t_to))
    print('audio ->', out)
