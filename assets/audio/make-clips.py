"""Makes every clip in this folder from noise and sine waves. No recordings or samples are used.

    python3 make-clips.py              (needs numpy, and ffmpeg with libmp3lame on the PATH)
    python3 make-clips.py dove grass   (writes only these)

The game does not run this. It is here to show where the sounds come from and to change them.
"""
import os
import subprocess
import sys
import numpy as np

SR = 44100
TAU = 2 * np.pi
HERE = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(20)


# --- Tools ---
def seconds(s):
    return np.arange(int(s * SR)) / SR


def band(n, low, high, soft=1.3):
    """Noise between two frequencies, one RMS loud. Its end runs into its start without a join."""
    f = np.fft.rfftfreq(n, 1 / SR)
    x = np.log2(np.maximum(f, 1))
    shape = 1 / (1 + np.exp(-(x - np.log2(low)) / soft * 4)) / (1 + np.exp((x - np.log2(high)) / soft * 4))
    out = np.fft.irfft(shape * np.exp(1j * rng.uniform(0, TAU, len(f))) * np.sqrt(np.maximum(f, 1)) ** -0.6, n)
    return out / np.sqrt(np.mean(out ** 2))


def curve(points, t):
    return np.interp(t, *zip(*points))


def ease(t, attack, release):
    """0..1 envelope with soft ends, for a sound lasting all of t."""
    end = t[-1]
    return np.clip(t / attack, 0, 1) ** 1.2 * np.clip((end - t) / release, 0, 1) ** 1.5


def ring(freq, decay, length=None):
    t = seconds(length or decay * 6)
    return np.sin(TAU * freq * t) * np.exp(-t / decay) * np.clip(t / 0.0006, 0, 1)


def add(track, at, sound, gain=1.0, pan=0.0, wrap=False):
    """Mix a mono sound into a stereo track. wrap carries the tail over to the start of a loop."""
    i = int(at * SR)
    for side, level in enumerate((np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2))):
        if wrap:
            np.add.at(track[side], (i + np.arange(len(sound))) % track.shape[1], sound * gain * level)
        else:
            part = sound[:max(0, track.shape[1] - i)]
            track[side, i:i + len(part)] += part * gain * level


def room(track, amount, size=1.0):
    """A few soft echoes, so that distant sounds sit outdoors."""
    out = track.copy()
    for k, delay in enumerate((0.031, 0.047, 0.073, 0.109, 0.163)):
        d = int(delay * size * SR)
        out[:, d:] += amount * 0.72 ** k * track[::(-1) ** (k + 1), :-d]
    return out


# --- Ambience: loops ---
def rain(length=12):
    n = length * SR
    out = np.stack([band(n, 1300, 7000) for _ in 'LR']) * 0.03 + np.stack([band(n, 180, 700) for _ in 'LR']) * 0.014
    for _ in range(length * 170):  # Drops on leaves: tiny, bright taps
        f, size = rng.uniform(1300, 6200), rng.pareto(2.6) + 0.25
        tap = ring(f, rng.uniform(0.0012, 0.005))
        add(out, rng.uniform(0, length), tap, min(size, 3.2) * 0.12, rng.uniform(-0.9, 0.9), True)
    for _ in range(length * 60):  # Drops on soil: dull and short
        add(out, rng.uniform(0, length), ring(rng.uniform(190, 520), rng.uniform(0.006, 0.013)),
            min(rng.pareto(3) + 0.3, 2) * 0.11, rng.uniform(-0.8, 0.8), True)
    return out


def blizzard(length=16):
    n = length * SR
    t = seconds(length)
    w = TAU / length
    # Gusts repeat with the loop. The wind brightens as it strengthens.
    gust = 0.5 + 0.24 * np.sin(w * 2 * t + 0.6) + 0.17 * np.sin(w * 5 * t + 2.1) + 0.09 * np.sin(w * 11 * t)
    gust = np.clip(gust, 0.2, 1)
    out = []
    for side in range(2):
        late = np.roll(gust, int(side * 0.18 * SR))
        air = band(n, 70, 260) * 0.12 * (0.45 + 0.55 * late) + band(n, 240, 900) * 0.13 * late ** 1.3
        air += band(n, 900, 2600) * 0.055 * late ** 2 + band(n, 2600, 8000) * 0.035 * late ** 2.6  # Driven snow
        out.append(air)
    out = np.stack(out)
    for base, swing, level, phase in ((410, 90, 0.05, 0), (655, 150, 0.034, 1.7)):  # Howl round the fence and barn
        pitch = base + swing * (gust - 0.5) * 2 + 14 * np.sin(w * 7 * t + phase)
        turns = np.cumsum(pitch) / SR
        turns += (np.round(turns[-1]) - turns[-1]) * t / length  # A whole number of cycles, so the loop joins
        flutter = 1 + 0.5 * band(n, 2, 7)
        howl = np.sin(TAU * turns) * level * np.clip(gust - 0.35, 0, 1) ** 1.5 * flutter
        out += np.stack([howl, np.roll(howl, 900)])
    return out


def chirp(notes, level=1.0):
    parts = []
    for start, end, dur, rest in notes:
        t = seconds(dur)
        f = start + (end - start) * (t / dur) ** 0.8 + 60 * np.sin(TAU * 28 * t)
        parts += [np.sin(TAU * np.cumsum(f) / SR) * np.sin(np.pi * t / dur) ** 0.8 * level, np.zeros(int(rest * SR))]
    return np.concatenate(parts)


def field(length=20):
    n = length * SR
    t = seconds(length)
    w = TAU / length
    breeze = 0.55 + 0.25 * np.sin(w * 2 * t) + 0.2 * np.sin(w * 3 * t + 1.9)
    out = np.stack([(band(n, 140, 600) * 0.03 + band(n, 1200, 5200) * 0.016 * np.roll(breeze, k * 9000)) * breeze for k in range(2)])
    birds = np.zeros_like(out)
    sparrow = [(3900, 3300, 0.07, 0.05), (4200, 3500, 0.07, 0.05), (4000, 3300, 0.09, 0.05)]
    thrush = [(2300, 2900, 0.16, 0.05), (2900, 2400, 0.13, 0.08), (2600, 3500, 0.2, 0.05)]
    for at, call, pan, level in ((1.4, sparrow, -0.7, 0.05), (4.6, thrush, 0.5, 0.045), (7.9, sparrow * 2, 0.8, 0.03),
                                 (11.2, thrush[::-1], -0.4, 0.035), (14.8, sparrow, 0.2, 0.035), (17.3, thrush, -0.8, 0.028)):
        add(birds, at, chirp(call), level, pan, True)
    return out + room(birds, 0.35, 1.6)


def fan(length=8):
    """A slow ventilation fan in the wall: a low hum, and air that swells a little as each blade goes by."""
    n = length * SR
    t = seconds(length)
    turn = 1 + 0.12 * np.sin(TAU * 1.25 * t)  # Whole turns and whole hertz, so the ends meet
    hum = sum(level * np.sin(TAU * f * t + f) for f, level in ((58, 0.5), (116, 0.32), (174, 0.12), (232, 0.05)))
    return np.stack([hum * 0.05 * turn + band(n, 90, 420) * 0.03 * turn for _ in 'LR'])


# --- The barn cat and the mouse ---
def paws():
    """Four soft pads on wood."""
    out = np.zeros((2, int(1.1 * SR)))
    for k, at in enumerate((0.02, 0.25, 0.47, 0.71)):
        t = seconds(0.12)
        pad = band(len(t), 160, 700) * np.exp(-t / 0.018) * np.clip(t / 0.004, 0, 1) + 0.9 * ring(118 + 9 * (k % 2), 0.022, 0.12)
        add(out, at, pad, 0.5 - 0.07 * k, -0.2 + 0.15 * k)
    return soften(out, 1500)


def rustle():
    """Something small behind the drawers: quick scratches in a dry breath."""
    out = np.zeros((2, int(0.9 * SR)))
    for at in np.sort(rng.uniform(0.02, 0.6, 11)):
        t = seconds(rng.uniform(0.02, 0.05))
        add(out, at, band(len(t), 1800, 5200) * np.sin(np.pi * t / t[-1]) ** 2, rng.uniform(0.2, 0.6), rng.uniform(-0.3, 0.3))
    return room(soften(out, 4200), 0.2)


def chirp_cat():
    """The little rolled 'mrrp' of a cat that has noticed something."""
    t = seconds(0.42)
    f = curve([(0, 330), (0.16, 400), (0.34, 640), (0.42, 600)], t)
    phase = TAU * np.cumsum(f) / SR
    voice = sum(level * np.sin(k * phase) for k, level in ((1, 1), (2, 0.55), (3, 0.32), (4, 0.14), (5, 0.07)))
    roll = 1 - 0.55 * np.clip(1 - t / 0.24, 0, 1) * (0.5 + 0.5 * np.sin(TAU * 27 * t))
    out = np.zeros((2, int(0.6 * SR)))
    add(out, 0.01, voice * roll * ease(t, 0.05, 0.16) * 0.4)
    return room(soften(out, 2600), 0.18)


def purr():
    """Settling down: three breaths of purring, in and out, fading away."""
    t = seconds(3.6)
    beat = np.clip(np.sin(TAU * 25 * t), 0, 1) ** 2
    breath = 0.35 + 0.65 * np.sin(np.pi * (t / 0.9 % 1)) ** 1.2
    air = band(len(t), 110, 900) * 0.5 + 0.6 * np.sin(TAU * 100 * t)
    return np.stack([air * beat * breath * ease(t, 0.3, 1.4)] * 2)


# --- Events: one-shots ---
def rooster():
    """Cock-a-doodle-doo: four notes with a throat's harmonics, the last one long and falling."""
    out = np.zeros((2, int(2.75 * SR)))
    notes = (  # start, length, pitch over the note, loudness, roughness
        (0.02, 0.2, ((0, 430), (0.35, 560), (1, 520)), 0.55, 0.25),
        (0.27, 0.13, ((0, 560), (0.5, 660), (1, 610)), 0.6, 0.15),
        (0.45, 0.42, ((0, 640), (0.25, 850), (0.75, 900), (1, 800)), 0.95, 0.12),
        (0.92, 1.12, ((0, 720), (0.1, 835), (0.45, 790), (0.75, 640), (1, 430)), 1.0, 0.2))
    for at, dur, pitch, loud, rough in notes:
        t = seconds(dur)
        f = curve([(x * dur, y) for x, y in pitch], t) * (1 + 0.006 * np.sin(TAU * 31 * t) + 0.004 * band(len(t), 8, 60))
        phase = TAU * np.cumsum(f) / SR
        voice = np.zeros(len(t))
        for h in range(1, 13):
            hf = f * h
            # The throat: resonances near 1.1, 2.4 and 3.9 kHz
            gain = sum(a * np.exp(-((hf - c) / bw) ** 2) for c, bw, a in ((1100, 520, 1), (2400, 620, 0.8), (3900, 800, 0.32))) + 0.05 / h
            voice += gain * np.sin(phase * h + h * h * 0.7)
        rasp = 1 + rough * band(len(t), 40, 170) * curve(((0, 1), (dur * 0.2, 0.4), (dur * 0.7, 0.6), (dur, 1.5)), t)
        breath = band(len(t), 1500, 5000) * 0.05
        add(out, at, (voice * rasp + breath) * ease(t, 0.028, min(0.3, dur * 0.4)), loud)
    return room(out, 0.2, 2.2)  # Calling from the far side of the field


# --- Dawn: one of these, or nothing, as the sun rises ---
def soften(track, cutoff):
    """Distance takes the top off a sound."""
    f = np.fft.rfftfreq(track.shape[1], 1 / SR)
    return np.fft.irfft(np.fft.rfft(track) / (1 + (f / cutoff) ** 4), track.shape[1])


def songbirds():
    """Two small birds: a wren's run and trill, and a slower answer from further off."""
    out = np.zeros((2, int(3.1 * SR)))
    run = [(3300, 3900, 0.07, 0.05), (4100, 3600, 0.06, 0.05), (3500, 4300, 0.09, 0.07)]
    trill = [(4300 - 25 * k, 3700 - 25 * k, 0.042, 0.022) for k in range(9)]
    reply = [(2700, 3150, 0.15, 0.07), (3150, 2650, 0.13, 0.09), (2900, 3300, 0.19, 0.05)]
    add(out, 0.05, chirp(run + trill), 0.5, -0.45)
    add(out, 1.35, chirp(reply), 0.34, 0.6)
    add(out, 2.15, chirp(run[:2]), 0.2, -0.4)
    return room(soften(out, 6500), 0.4, 1.8)


def dove():
    """A mourning dove: a coo that lifts and falls, then two level ones."""
    out = np.zeros((2, int(4.3 * SR)))
    for at, dur, pitch, loud in ((0.05, 0.36, ((0, 455), (1, 500)), 0.55), (0.44, 0.85, ((0, 520), (0.22, 640), (0.5, 540), (1, 480)), 1),
                                 (1.62, 0.62, ((0, 470), (0.3, 492), (1, 462)), 0.8), (2.6, 0.7, ((0, 466), (0.3, 488), (1, 452)), 0.7)):
        t = seconds(dur)
        f = curve([(x * dur, y) for x, y in pitch], t) * (1 + 0.004 * np.sin(TAU * 5.5 * t))
        phase = TAU * np.cumsum(f) / SR
        voice = np.sin(phase) + 0.1 * np.sin(2 * phase + 0.4) + 0.035 * np.sin(3 * phase)
        add(out, at, (voice + band(len(t), 350, 900) * 0.035) * ease(t, 0.09, dur * 0.5), loud, 0.25)
    return room(out, 0.28, 2.0)


def grass():
    """One soft breath of wind crossing the field, with the blades brushing as it passes."""
    t = seconds(4.2)
    out = []
    for side in range(2):
        gust = np.exp(-((t - 1.75 - side * 0.35) / 0.85) ** 2) + 0.4 * np.exp(-((t - 3.0 - side * 0.2) / 0.5) ** 2)
        rustle = np.clip(1 + 0.35 * band(len(t), 4, 14), 0.2, 2)
        out.append(band(len(t), 220, 800) * 0.35 * gust + band(len(t), 1500, 5200) * 0.3 * gust ** 1.5 * rustle)
    return np.stack(out) * ease(t, 0.5, 0.9)


def far_rooster():
    """The same crow from a farm over the hill."""
    near = rooster()
    out = np.zeros((2, near.shape[1] + int(0.8 * SR)))
    out[:, :near.shape[1]] = near
    return room(soften(out, 1900), 0.45, 3.2)


def ice():
    out = np.zeros((2, int(1.7 * SR)))
    for _ in range(150):  # Crackle that gathers, then thins out
        at = rng.beta(1.6, 3.2) * 1.4
        f = rng.uniform(1900, 8800)
        snap = ring(f, rng.uniform(0.0015, 0.009))
        add(out, at, snap, min(rng.pareto(2) + 0.2, 2.5) * 0.3, rng.uniform(-0.8, 0.8))
    for at, f in ((0.1, 3120), (0.38, 4170), (0.62, 3710), (0.97, 5230)):  # Glassy notes as it sets
        add(out, at, ring(f, 0.09) + 0.4 * ring(f * 2.32, 0.04, 0.54), 0.16, rng.uniform(-0.5, 0.5))
    t = seconds(0.5)
    add(out, 0.02, band(len(t), 500, 1500) * np.abs(np.sin(TAU * 23 * t ** 1.3)) ** 6 * ease(t, 0.05, 0.3), 0.12)  # Creak
    return room(out, 0.16)


def bubbles(out, count, start, span, low, high, loud):
    """Water closing over air: each bubble rings, and rises as it shrinks."""
    for _ in range(count):
        b = seconds(rng.uniform(0.018, 0.06))
        f = np.exp(rng.uniform(np.log(low), np.log(high)))
        blip = np.sin(TAU * f * (b + rng.uniform(2, 6) * b ** 2)) * np.exp(-b / (b[-1] / 4)) * np.clip(b / 0.002, 0, 1)
        add(out, start + rng.beta(1.4, 1.8) * span, blip, rng.uniform(0.3, 1) * loud, rng.uniform(-0.5, 0.5))


def water():
    """A soft pour from the can, then a few last drops on soil."""
    out = np.zeros((2, int(1.05 * SR)))
    t = seconds(0.66)
    pour = ease(t, 0.09, 0.34)
    for side in range(2):
        out[side, :len(t)] += (band(len(t), 700, 3400) * 0.05 + band(len(t), 220, 800) * 0.06) * pour
    bubbles(out, 48, 0.03, 0.52, 320, 1100, 0.17)
    for at, f, loud in ((0.6, 250, 0.3), (0.73, 205, 0.24), (0.9, 228, 0.15)):  # Earth takes them: dull, with no ring
        t = seconds(0.09)
        add(out, at, ring(f, 0.016, 0.09) + 0.3 * band(len(t), 350, 1600) * np.exp(-t / 0.008) * np.clip(t / 0.001, 0, 1), loud, rng.uniform(-0.4, 0.4))
    return soften(out, 4200)


def handful(out, gain=1.0):
    """What the three feeds share: the scoop's edge on the tub, then soil taking what falls."""
    add(out, 0.002, ring(620, 0.009, 0.06) + 0.5 * ring(1480, 0.005, 0.06), 0.16 * gain, -0.1)
    t = seconds(0.14)
    add(out, 0.34, band(len(t), 180, 800) * np.exp(-t / 0.03) * np.clip(t / 0.006, 0, 1), 0.13 * gain, 0.1)


def scoop():
    """Nitrogen: one soft scoop of something light and powdery."""
    out = np.zeros((2, int(0.56 * SR)))
    handful(out)
    t = seconds(0.3)
    add(out, 0.03, (band(len(t), 420, 1900) + 0.25 * band(len(t), 1900, 4200)) * np.sin(np.pi * (t / t[-1]) ** 0.65) ** 2, 0.3, -0.15)
    return soften(out, 3600)


def granules():
    """Phosphorus: dry granules shaken out, each with a tick of its own."""
    out = np.zeros((2, int(0.6 * SR)))
    handful(out, 0.8)
    for _ in range(64):
        at = 0.04 + rng.beta(1.5, 2.3) * 0.44
        loud, pan = rng.uniform(0.12, 0.42), rng.uniform(-0.5, 0.5)
        add(out, at, ring(rng.uniform(2100, 5200), rng.uniform(0.0016, 0.004)), loud, pan)
        add(out, at, ring(rng.uniform(500, 900), 0.004), loud * 0.5, pan)
    t = seconds(0.4)
    add(out, 0.04, band(len(t), 2400, 6500) * np.sin(np.pi * (t / t[-1]) ** 0.6) ** 2, 0.045)
    return soften(out, 6000)


def mix():
    """Potassium: poured into water, and two quick turns of the stick."""
    out = np.zeros((2, int(0.68 * SR)))
    handful(out, 0.7)
    for at, dur, loud, pan in ((0.06, 0.24, 0.2, -0.2), (0.29, 0.28, 0.17, 0.2)):
        t = seconds(dur)
        add(out, at, (band(len(t), 260, 1100) + 0.3 * band(len(t), 1100, 2800)) * np.sin(np.pi * t / dur) ** 2, loud, pan)
    bubbles(out, 20, 0.05, 0.5, 380, 1050, 0.3)
    return soften(out, 3800)


def spray():
    """One crisp pull of the trigger, then a fine mist that hangs and settles."""
    out = np.zeros((2, int(0.72 * SR)))
    add(out, 0.002, ring(1250, 0.004, 0.05) + 0.7 * ring(430, 0.008, 0.05) + 0.4 * ring(2900, 0.002, 0.05), 0.42)
    t = seconds(0.66)
    mist = np.clip(t / 0.014, 0, 1) * (0.6 * np.exp(-t / 0.07) + 0.4 * np.exp(-t / 0.28)) * np.clip((0.66 - t) / 0.2, 0, 1)
    add(out, 0.026, band(len(t), 3400, 10500) * mist + 0.18 * band(len(t), 1100, 3000) * np.exp(-t / 0.05), 0.3, 0.1)
    return out


def fill():
    """Water into the reservoir: a hollow tank whose note climbs as it fills, and one last glug."""
    out = np.zeros((2, int(1.75 * SR)))
    t = seconds(1.35)
    pour = ease(t, 0.12, 0.4)
    note = curve(((0, 150), (1.35, 330)), t)
    hollow = sum(level * np.sin(k * TAU * np.cumsum(note) / SR + k) for k, level in ((1, 1), (2.6, 0.35)))
    hollow *= np.clip(1 + 0.5 * band(len(t), 5, 22), 0.1, 2)  # The water breaks it up
    for side in range(2):
        out[side, :len(t)] += (hollow * 0.06 + band(len(t), 180, 900) * 0.075 + band(len(t), 1000, 3000) * 0.022) * pour
    bubbles(out, 60, 0.05, 1.2, 170, 620, 0.2)
    for at, f in ((1.33, 210), (1.45, 290)):
        b = seconds(0.13)
        add(out, at, np.sin(TAU * f * (b + 2.2 * b ** 2)) * np.exp(-b / 0.035) * np.clip(b / 0.004, 0, 1), 0.3)
    return room(soften(out, 2800), 0.22, 0.8)


def snip():
    out = np.zeros((2, int(0.62 * SR)))
    for at, pan in ((0.0, -0.15), (0.23, 0.15)):
        t = seconds(0.075)  # The blades slide...
        add(out, at, band(len(t), 3200, 9500) * (t / t[-1]) ** 1.6, 0.16, pan)
        for f, d, g in ((2850, 0.016, 0.5), (4730, 0.012, 0.45), (7210, 0.008, 0.3), (640, 0.007, 0.5)):  # ...and close
            add(out, at + 0.074, ring(f, d), g, pan)
        c = seconds(0.03)
        add(out, at + 0.078, band(len(c), 500, 2600) * np.exp(-c / 0.007), 0.3, pan)  # The stem gives
    return out


def sale():
    """Cha-ching: the key goes down, the drawer runs out to its stop, the bell rings and the coins settle."""
    out = np.zeros((2, int(1.05 * SR)))
    t = seconds(0.05)
    for at, f, loud in ((0.0, 420, 0.34), (0.085, 250, 0.5)):  # "Cha": the key, then the drawer
        add(out, at, band(len(t), 800, 4600) * np.exp(-t / 0.009) + 0.9 * ring(f, 0.014, 0.05), loud)
    for at, f, g in ((0.135, 2349.3, 0.5), (0.175, 2960, 0.42)):  # "Ching": a brass bell, struck once with two partials
        for ratio, d, a in ((1, 0.2, 1), (2.01, 0.12, 0.34), (2.76, 0.08, 0.3), (5.4, 0.03, 0.14)):
            add(out, at, ring(f * ratio, d, 0.85), g * a, 0.1)
    for k in range(7):  # Coins, each falling a little sooner after the last
        at, f = 0.27 + 0.34 * (1 - (1 - k / 7) ** 1.5), rng.uniform(3900, 6400)
        coin = ring(f, 0.03) + 0.6 * ring(f * 1.47, 0.02, 0.18)
        add(out, at, coin, 0.2 - 0.018 * k, rng.uniform(-0.5, 0.5))
        add(out, at + 0.021, coin, 0.07, rng.uniform(-0.5, 0.5))
    return out


def contract():
    """A phone on a wooden table: two soft buzzes, the second a little lower."""
    out = np.zeros((2, int(0.62 * SR)))
    for at, f, loud in ((0.01, 196.0, 0.5), (0.27, 174.6, 0.42)):
        t = seconds(0.2)
        beat = 0.55 + 0.45 * np.sin(TAU * 27 * t)  # The weight going round
        hum = sum(level * np.sin(TAU * f * k * t + k) for k, level in ((1, 1), (2, 0.6), (3, 0.38), (4, 0.16), (5, 0.1)))
        add(out, at, (hum * beat + 0.1 * band(len(t), 300, 1500) * beat) * ease(t, 0.018, 0.07), loud)
    return soften(out, 1700)


def wood(f, d=0.22):
    """A mallet on wood."""
    return ring(f, d) + 0.32 * ring(f * 3.93, d * 0.3, d * 6) + 0.1 * ring(f * 9.2, d * 0.1, d * 6)


def achievement():
    """A warm chime: G, C and E rolled upwards and left to glow, an octave and more under the till's bell."""
    out = np.zeros((2, int(1.9 * SR)))
    for at, f, g, pan in ((0.0, 196.0, 0.3, 0), (0.0, 392.0, 0.5, -0.3), (0.14, 523.25, 0.5, 0), (0.28, 659.25, 0.55, 0.3), (0.28, 261.63, 0.28, 0)):
        t = seconds(1.55)
        tone = np.zeros(len(t))
        for ratio, d, a in ((1, 0.5, 1), (2, 0.3, 0.3), (3, 0.16, 0.1), (4.02, 0.07, 0.07)):  # Like a felt mallet on a bar
            for off in (0.9985, 1.0015):  # Two a hair apart, so that it shimmers
                tone += 0.5 * a * np.sin(TAU * f * ratio * off * t) * np.exp(-t / d)
        add(out, at, tone * np.clip(t / 0.012, 0, 1) ** 1.5, g, pan)
    return room(soften(out, 2800), 0.22, 1.3)


def reject():
    out = np.zeros((2, int(0.42 * SR)))
    for at, f in ((0, 208), (0.13, 156)):  # Two dull knocks, going down
        add(out, at, ring(f, 0.05) + 0.4 * ring(f * 2.4, 0.022, 0.3) + 0.25 * ring(f * 5.1, 0.01, 0.3), 0.7)
    return out


def notice():
    out = np.zeros((2, int(0.6 * SR)))
    add(out, 0, wood(659.25, 0.1), 0.5)
    return out


# --- The story's scenes ---
def carton():
    """A light cardboard box pushed across a wooden counter, and let go."""
    out = np.zeros((2, int(0.85 * SR)))
    t = seconds(0.55)
    drag = curve([(0, 0), (0.07, 0.7), (0.3, 1), (0.48, 0.6), (0.55, 0)], t)
    grip = 0.7 + 0.3 * np.sin(TAU * np.cumsum(curve([(0, 24), (0.3, 41), (0.55, 20)], t)) / SR)  # It sticks and slips
    add(out, 0.01, (band(len(t), 450, 2600) + 0.5 * band(len(t), 160, 420)) * drag * grip, 0.3, -0.15)
    t = seconds(0.12)
    add(out, 0.55, band(len(t), 250, 1500) * np.exp(-t / 0.014) + 0.8 * ring(172, 0.03, 0.12), 0.34, 0.1)
    return soften(out, 3400)


def vent(length=6):
    """A big fan high in a warehouse wall: motor hum, blades chopping the air, and a guard that ticks."""
    n = length * SR
    t = seconds(length)
    chop = (0.5 + 0.5 * np.sin(TAU * 6 * t)) ** 2  # Whole turns and whole hertz, so the ends meet
    hum = sum(level * np.sin(TAU * f * t + f) for f, level in ((60, 0.4), (120, 0.5), (180, 0.2), (240, 0.16), (360, 0.06)))
    out = np.stack([hum * 0.07 * (0.8 + 0.2 * chop) + band(n, 140, 1100) * 0.05 * (0.45 + 0.55 * chop) for _ in 'LR'])
    for k in range(length * 3 // 2):
        add(out, 0.1 + k * 2 / 3, ring(1240, 0.006, 0.04) + 0.6 * ring(2110, 0.004, 0.04), 0.035, 0.3, True)
    return out


def crickets(length=8):
    """A summer night by a pasture: a few near crickets, each at its own pace, over the many far away."""
    out = np.zeros((2, length * SR))
    for f, chirps, pulses, level, pan in ((4350, 13, 3, 0.2, -0.6), (4620, 11, 4, 0.13, 0.55), (4130, 9, 3, 0.1, 0.1), (4870, 15, 3, 0.06, -0.2)):
        t = seconds(0.019)
        pulse = np.sin(TAU * f * t) * np.sin(np.pi * t / t[-1]) ** 2
        for k in range(chirps):
            at = k * length / chirps + rng.uniform(-0.03, 0.03)
            for j in range(pulses):
                add(out, at + j * 0.034, pulse, level * (0.75 + 0.25 * j / pulses), pan, True)
    t = seconds(length)
    for side in range(2):
        out[side] += band(length * SR, 3300, 4300, 0.3) * 0.012 * (0.7 + 0.3 * np.sin(TAU * 17 * t + side))
    return out


def impact():
    """Something heavy comes down a field away: a blow through the ground, its roll off the trees, then falling dirt."""
    out = np.zeros((2, int(2.4 * SR)))
    t = seconds(1.9)
    blow = np.sin(TAU * np.cumsum(curve([(0, 92), (0.12, 52), (0.6, 38), (1.9, 34)], t)) / SR) * np.exp(-t / 0.3)
    blow += 0.5 * np.sin(TAU * np.cumsum(curve([(0, 210), (0.1, 128), (1.9, 96)], t)) / SR) * np.exp(-t / 0.13)  # For small speakers
    add(out, 0.01, blow * np.clip(t / 0.008, 0, 1), 0.8)
    for pan in (-0.6, 0.6):
        add(out, 0.02, band(len(t), 50, 330) * np.clip(t / 0.05, 0, 1) * np.exp(-t / 0.5), 0.2, pan)
    for at in 0.6 + rng.exponential(0.32, 26):
        add(out, min(at, 2.1), ring(rng.uniform(260, 760), rng.uniform(0.006, 0.014)), rng.uniform(0.02, 0.07), rng.uniform(-0.7, 0.7))
    return room(soften(out, 1300), 0.4, 2)


def gravel():
    """Tyres on a gravel lane, slowing, and the last stones settling as they stop."""
    out = np.zeros((2, int(1.5 * SR)))
    for x in rng.uniform(0, 1, 420):
        at = 1.2 * x ** 1.35
        t = seconds(rng.uniform(0.006, 0.02))
        stone = band(len(t), rng.uniform(500, 1100), rng.uniform(2400, 4600)) * np.exp(-t / 0.005)
        add(out, at, stone, rng.uniform(0.05, 0.3) * curve([(0, 0.25), (0.35, 1), (0.9, 0.7), (1.2, 0.5)], at), rng.uniform(-0.5, 0.5))
    t = seconds(1.25)
    add(out, 0, band(len(t), 80, 340) * curve([(0, 0), (0.3, 1), (1.0, 0.6), (1.25, 0)], t), 0.1)
    return room(soften(out, 3600), 0.18)


def cardoor():
    """A heavy old car door: the handle, then the door swung to and its latch going home."""
    out = np.zeros((2, int(0.95 * SR)))
    t = seconds(0.06)
    add(out, 0.01, band(len(t), 900, 3200) * np.exp(-t / 0.006) + 0.5 * ring(1180, 0.008, 0.06), 0.14, 0.2)
    t = seconds(0.3)
    add(out, 0.34, ring(88, 0.07, 0.3) + 0.6 * ring(151, 0.045, 0.3) + 0.5 * band(len(t), 130, 900) * np.exp(-t / 0.03), 0.6, 0.15)
    for at, f in ((0.332, 760), (0.368, 1020)):
        add(out, at, ring(f, 0.011) + 0.5 * ring(f * 2.3, 0.006, 0.066), 0.15, 0.15)
    return room(soften(out, 2600), 0.25, 1.4)


def dossier():
    """A full folder dropped flat on a table, and its papers following."""
    out = np.zeros((2, int(0.5 * SR)))
    t = seconds(0.2)
    add(out, 0.01, band(len(t), 350, 3800) * np.exp(-t / 0.016) + 0.9 * ring(146, 0.04, 0.2) + 0.4 * ring(237, 0.025, 0.2), 0.5)
    t = seconds(0.17)
    add(out, 0.05, band(len(t), 1500, 5200) * ease(t, 0.02, 0.13) * (0.6 + 0.4 * np.sin(TAU * 33 * t)), 0.07, 0.2)
    return soften(out, 4200)


# --- Buttons: short and soft, as they are heard all the time ---
def soft_end(sound):
    """Rounds off the start, which is what tires the ear."""
    n = int(0.0025 * SR)
    sound[:n] *= np.sin(np.linspace(0, np.pi / 2, n)) ** 2
    return sound


def click():
    """A dry tap on a plank: all edge and no ring."""
    out = np.zeros((2, int(0.075 * SR)))
    t = seconds(0.065)
    tap = 0.9 * ring(520, 0.0075, 0.065) + 0.5 * ring(1240, 0.004, 0.065) + 0.35 * ring(262, 0.011, 0.065)
    add(out, 0.001, soft_end(tap + 0.1 * band(len(t), 900, 3200) * np.exp(-t / 0.003)), 0.6)
    return soften(out, 3600)


def tab():
    """The same wood, small and light: a peg turned by one place."""
    out = np.zeros((2, int(0.06 * SR)))
    add(out, 0.001, soft_end(ring(1175, 0.007, 0.05) + 0.35 * ring(1175 * 2.4, 0.003, 0.05) + 0.25 * ring(587, 0.008, 0.05)), 0.6)
    return out


def close():
    """A wooden lid set down on cloth: lower, falling and without an edge."""
    out = np.zeros((2, int(0.16 * SR)))
    t = seconds(0.15)
    f = curve(((0, 262), (0.05, 196), (0.15, 185)), t)
    thud = np.sin(TAU * np.cumsum(f) / SR) * np.exp(-t / 0.03) + 0.08 * band(len(t), 150, 700) * np.exp(-t / 0.018)
    add(out, 0.001, soft_end(thud), 0.6)
    return soften(out, 900)


def confirm():
    """A barn door's latch: the bar lifts, then drops home into its bracket."""
    out = np.zeros((2, int(0.3 * SR)))
    t = seconds(0.05)
    lift = 0.5 * ring(940, 0.006, 0.05) + 0.35 * ring(1660, 0.004, 0.05) + 0.12 * band(len(t), 900, 3000) * np.exp(-t / 0.005)
    add(out, 0.001, soft_end(lift), 0.45)
    t = seconds(0.2)
    home = ring(233, 0.03, 0.2) + 0.7 * ring(466, 0.018, 0.2) + 0.34 * ring(1120, 0.011, 0.2) + 0.16 * ring(2210, 0.008, 0.2)
    add(out, 0.085, soft_end(home + 0.16 * band(len(t), 500, 2400) * np.exp(-t / 0.006)), 0.8)
    return room(soften(out, 3200), 0.08, 0.4)


def lab():
    """Two soft synthesizer blips, C and E as in the lab's own music, with a filter closing over them."""
    out = np.zeros((2, int(0.32 * SR)))
    for at, f, g in ((0.001, 523.25, 0.5), (0.06, 659.25, 0.4)):
        t = seconds(0.24)
        tone = np.zeros(len(t))
        for k in range(1, 9):  # Two detuned saws; high partials die away first, as a low-pass filter does
            for off in (0.997, 1.003):
                tone += np.sin(TAU * f * k * off * t) / k * np.exp(-t / (0.075 / k ** 0.9))
        add(out, at, soft_end(tone * np.clip(t / 0.006, 0, 1)), g)
    return room(soften(out, 2400), 0.18, 0.7)


# --- Output ---
LEAD = 0.25  # Loops repeat this much at either end, so MP3 padding never reaches the loop points


def loudness(path):
    text = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'ebur128', '-f', 'null', '-'],
                          capture_output=True, text=True).stderr
    return float(text.rsplit('I:', 1)[1].split('LUFS')[0])


def save(name, audio, rate, loop=False, mono=False, peak=0.8):
    if sys.argv[1:] and name not in sys.argv[1:]:
        return
    if loop:
        lead = int(LEAD * SR)
        audio = np.concatenate([audio[:, -lead:], audio, audio[:, :lead]], axis=1)
    else:  # No click where it stops
        tail = min(int(0.03 * SR), audio.shape[1] // 3)
        audio[:, -tail:] *= np.linspace(1, 0, tail)
    audio = audio * (peak / np.abs(audio).max())
    path = os.path.join(HERE, name + '.mp3')

    def encode(data):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-ac', '1' if mono else '2',
                        '-c:a', 'libmp3lame', '-b:a', rate, '-map_metadata', '-1', path],
                       input=data.T.astype('<f4').tobytes(), check=True)
    encode(audio)
    if loop:  # All loops equally loud; the game sets the balance
        gain = 10 ** ((-22 - loudness(path)) / 20)
        audio = np.tanh(audio * gain / 0.9) * 0.9
        encode(audio)
    print(f'{name:12} {audio.shape[1] / SR:5.2f}s {os.path.getsize(path) / 1024:6.1f} KB  peak {np.abs(audio).max():.2f}'
          + (f'  {loudness(path):.1f} LUFS' if audio.shape[1] > SR / 2 else ''))


if __name__ == '__main__':
    save('rain', rain(), '80k', loop=True)
    save('blizzard', blizzard(), '64k', loop=True)
    save('field', field(), '64k', loop=True)
    rooster()  # Kept in this place so that the clips after it come out as they were
    save('ice', ice(), '64k')
    rng.bit_generator.advance(110378)  # So do these: what the first water and spray drew
    save('snip', snip(), '64k', mono=True)
    for make in (reject, notice):
        save(make.__name__, make(), '48k', mono=True)
    for make in (sale, contract, achievement):
        rng = np.random.default_rng(5)
        save(make.__name__, make(), '64k', mono=make is contract)
    for name, make in (('songbirds', songbirds), ('dove', dove), ('grass', grass), ('rooster', far_rooster)):
        rng = np.random.default_rng(len(name) * 7)  # Each on its own, so adding one changes no other
        save(name, make(), '64k', mono=name in ('dove', 'rooster'))
    rng = np.random.default_rng(11)
    save('fan', fan(), '48k', loop=True, mono=True)
    for name, make in (('paws', paws), ('rustle', rustle), ('chirp', chirp_cat), ('purr', purr)):
        rng = np.random.default_rng(len(name) * 5)
        save(name, make(), '48k', mono=True)
    for name, make in (('water', water), ('spray', spray), ('fill', fill), ('scoop', scoop), ('granules', granules), ('mix', mix)):
        rng = np.random.default_rng(len(name) * 13)
        save(name, make(), '64k', mono=True)
    for make in (carton, impact, gravel, cardoor, dossier):
        rng = np.random.default_rng(17)
        save(make.__name__, make(), '64k', mono=make in (carton, dossier))
    for make in (vent, crickets):
        rng = np.random.default_rng(17)
        save(make.__name__, make(), '64k', loop=True, mono=make is vent)
    for make in (click, tab, close, confirm, lab):
        rng = np.random.default_rng(3)
        save(make.__name__, make(), '48k', mono=True, peak=0.6)  # Joining the channels makes them louder
