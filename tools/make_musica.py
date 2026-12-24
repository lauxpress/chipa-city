"""Genera la música de la radio de los autos (game/musica/*.mp3).

Temas originales del proyecto: melodía, armonía y arreglo están escritos acá abajo, nota por nota, y los instrumentos
(acordeón de dos lengüetas, bandoneón, guitarra, contrabajo) se sintetizan con numpy. No usa grabaciones ni samples.

    python tools/make_musica.py                 # todos los temas
    python tools/make_musica.py chipa_caliente  # uno solo

Necesita numpy y ffmpeg.

Cómo se escribe un tema: cada sección es una lista de compases "ACORDE | notas". Las notas van como NOMBRE:duración, con
la duración en la unidad del compás (corchea en 6/8 y 3/4, semicorchea en 2/4); sin número vale 1, y "r" es silencio.
Los compases se controlan al arrancar: si uno no suma lo que tiene que sumar, el programa corta y dice cuál es.
"""
import re
import subprocess
import sys
import tempfile
import wave
from multiprocessing import Pool
from pathlib import Path

import numpy as np

SR = 44100
OUT = Path(__file__).resolve().parent.parent / 'game' / 'musica'
rng = np.random.default_rng(1588)  # cada tema la reinicia: el resultado no depende de cuáles se generen

# ------------------------------------------------------------------ temas
SONGS = {
    'chipa_caliente': dict(title='Chipá caliente', style='chamame', bpm=112, key='D', A="""
        D  | r A4 D5 F#5:2 E5
        D  | D5 F#5 A5 F#5:3
        A7 | r E5 F#5 G5:2 F#5
        A7 | E5 C#5 A4 E5:3
        A7 | r A4 C#5 E5:2 F#5
        A7 | G5 E5 C#5 A4:3
        D  | r F#5 G5 F#5:2 E5
        D  | D5 A4 F#4 D5:3
        D  | r A4 D5 F#5:2 G5
        D7 | A5 F#5 D5 C5:3
        G  | r B4 D5 G5:2 F#5
        G  | E5 D5 B4 G5:3
        D  | r F#5 A5 F#5:2 D5
        A7 | E5 G5 F#5 E5 C#5 A4
        D  | D5 E5 F#5 A5:2 F#5
        D  | D5:4 r:2""", B="""
        G  | B5:2 A5 G5 D5 B4
        G  | D5 G5 B5 A5:3
        D  | A5:2 G5 F#5 D5 A4
        D  | D5 F#5 A5 F#5:3
        A7 | G5 F#5 E5 C#5 E5 G5
        A7 | A5:2 G5 E5:3
        D  | F#5 G5 A5 F#5:2 D5
        D7 | C5 D5 F#5 A5:3
        G  | B5:2 A5 G5 D5 B4
        G  | D5 G5 B5 A5:3
        D  | A5 F#5 D5 A4 D5 F#5
        D  | A5:3 F#5:3
        A7 | E5:.5 F#5:.5 G5 E5 C#5 E5 A4
        A7 | E5:.5 F#5:.5 G5 A5 G5 E5 C#5
        D  | D5 A4 D5 F#5 D5 F#5
        D  | D5:4 r:2"""),
    'siesta_en_la_costanera': dict(title='Siesta en la Costanera', style='chamame', bpm=80, key='G', A="""
        G  | D5:2 B4 D5:3
        G  | E5 D5 B4 G4:3
        Am | A4:2 C5 E5:3
        D7 | D5 C5 A4 F#4:3
        D7 | r F#4 A4 C5:2 B4
        D7 | A4 C5 E5 D5:3
        G  | B4:2 D5 G5:3
        G  | F#5 E5 D5 B4:3
        G7 | B4:2 D5 F5:3
        C  | E5 F5 E5 C5:3
        C  | r E5 G5 E5:2 C5
        Cm | D#5:2 D5 C5:3
        G  | B4 D5 G5 D5:3
        D7 | C5 E5 D5 C5 A4 F#4
        G  | G4:3 B4:2 A4
        G  | G4:5 r""", B="""
        Em | G5:2 F#5 E5:3
        Em | B4 E5 G5 F#5 E5 B4
        B7 | D#5:2 E5 F#5:3
        B7 | A5 F#5 D#5 B4:3
        B7 | r B4 D#5 F#5:2 G5
        B7 | A5 G5 F#5 D#5:3
        Em | E5:2 F#5 G5:3
        E7 | G#5 F#5 E5 D5:3
        Am | C5:2 E5 A5:3
        Am | G5 E5 C5 A4:3
        G  | B4:2 D5 G5:3
        G  | A5 G5 D5 B4:3
        D7 | C5 D5 F#5 A5:2 G5
        D7 | F#5 E5 D5 C5 A4 F#4
        G  | G4 B4 D5 G5:3
        G  | G5:5 r"""),
    'puente_al_anochecer': dict(title='Puente al anochecer', style='rasguido', bpm=84, key='Am', A="""
        Am | r:2 E5:2 A5:2 G5 E5
        Am | C5:3 D5 E5:4
        Dm | F5:3 E5 D5:2 A4:2
        Dm | D5 E5 F5 A5 F5:4
        E7 | r:2 B4:2 E5:2 F5 E5
        E7 | D5:3 B4 G#4:4
        Am | A4:3 B4 C5:2 E5:2
        Am | A5 G5 E5 C5 A4:4
        A7 | r:2 A4:2 C#5:2 E5 G5
        Dm | F5:3 E5 D5:4
        G7 | r:2 G4:2 B4:2 D5 F5
        C  | E5:3 D5 C5:4
        Dm | F5:3 A5 F5:2 D5:2
        Am | E5:3 C5 A4:4
        E7 | B4 C5 D5 E5 D5:2 G#4:2
        Am | A4:6 r:2""", B="""
        A  | C#5:3 E5 A5:4
        A  | G#5 A5 G#5 E5 C#5:4
        E7 | B4:3 D5 G#5:4
        E7 | F#5 G#5 F#5 D5 B4:4
        E7 | D5:3 E5 F#5:2 G#5:2
        E7 | B5:3 G#5 E5:4
        A  | C#5 E5 A5 E5 C#5:2 E5:2
        A7 | G5:3 E5 C#5:4
        D  | F#5:3 A5 D5:4
        D  | F#5 G#5 A5 F#5 D5:4
        A  | E5:3 C#5 A4:4
        A  | C#5 D5 E5 A5 E5:4
        E7 | G#5:3 F#5 E5:2 D5:2
        E7 | B4 C#5 D5 E5 D5:2 G#4:2
        A  | A4:3 C#5 E5:2 C#5:2
        A  | A4:6 r:2"""),
    'vals_del_lapacho': dict(title='Vals del lapacho', style='vals', bpm=156, key='Em', A="""
        Em | B4:2 E5:2 F#5:2
        Em | G5:4 F#5:2
        Em | E5:2 G5:2 B5:2
        Em | B5:6
        Am | A5:3 G5 E5:2
        Am | C5:2 E5:2 A5:2
        B7 | F#5:4 G5:2
        B7 | F#5:2 D#5:2 B4:2
        B7 | A4:2 B4:2 D#5:2
        B7 | F#5:4 A5:2
        B7 | A5 G5 F#5:2 D#5:2
        B7 | B4:6
        Em | G4:2 B4:2 E5:2
        B7 | F#5:2 G5 F#5 D#5:2
        Em | E5:4 B4:2
        Em | E5:4 r:2""", B="""
        G  | D5:3 E5 D5:2
        G  | B4:2 D5:2 G5:2
        D7 | F#5:4 E5:2
        D7 | D5:2 C5:2 A4:2
        D7 | C5:3 D5 E5:2
        D7 | F#5:2 A5:2 C6:2
        G  | B5:4 A5:2
        G7 | G5:2 F5:2 D5:2
        C  | E5:3 F#5 G5:2
        C  | C6:4 G5:2
        G  | B5:2 G5:2 D5:2
        E7 | E5:2 G#5:2 B5:2
        Am | A5:4 C6:2
        B7 | B5 A5 F#5:2 D#5:2
        Em | E5 F#5 G5:2 F#5:2
        Em | E5:4 r:2"""),
}
STYLE = {  # unidades por compás, unidades por pulso (para el bpm)
    'chamame': (6, 3), 'vals': (6, 2), 'rasguido': (8, 4)}

PC = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}


def midi(name):
    m = re.fullmatch(r'([A-G])(#?)(\d)', name)
    return 12 * (int(m[3]) + 1) + PC[m[1]] + (1 if m[2] else 0)


def chord(name):
    """'Am' -> (raíz, [clases de nota])"""
    m = re.fullmatch(r'([A-G]#?)(m?)(7?)', name)
    r = PC[m[1][0]] + (1 if '#' in m[1] else 0)
    return r % 12, [(r + i) % 12 for i in ([0, 3, 7] if m[2] else [0, 4, 7]) + ([10] if m[3] else [])]


def parse(text, units, where):
    bars = []
    for n, line in enumerate(text.strip().splitlines(), 1):
        ch, notes = [s.strip() for s in line.split('|')]
        pos, out = 0.0, []
        for tok in notes.split():
            nm, _, d = tok.partition(':')
            d = float(d or 1)
            if nm != 'r':
                out.append((pos, d, midi(nm)))
            pos += d
        if abs(pos - units) > 1e-6:
            raise SystemExit(f'{where}, compás {n}: suma {pos}, tiene que sumar {units}')
        bars.append((ch, out))
    if len(bars) != 16:
        raise SystemExit(f'{where}: {len(bars)} compases, tienen que ser 16')
    return bars


def second_voice(m, ch, key):
    """La segunda del dúo: tercera o sexta por debajo, siempre dentro de la escala y, si se puede, del acorde."""
    pcs = chord(ch)[1]
    if m % 12 in pcs:
        for d in (3, 4, 5, 6, 8, 9):
            if (m - d) % 12 in pcs:
                return m - d
    kr, _ = chord(key)
    minor = key.endswith('m')
    scale = {(kr + i) % 12 for i in ((0, 2, 3, 5, 7, 8, 10) if minor else (0, 2, 4, 5, 7, 9, 11))}
    scale -= {(p + s) % 12 for p in pcs for s in (1, -1) if p not in scale}
    scale |= set(pcs)
    return next((m - d for d in (3, 4) if (m - d) % 12 in scale), m - 3)


# ------------------------------------------------------------------ instrumentos
def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def table(f, shape):
    """Un ciclo de onda sin aliasing: solo los armónicos que entran por debajo de 16 kHz."""
    n = 2048
    t = np.arange(n) / n
    w = np.zeros(n)
    for k in range(1, max(2, min(40, int(16000 / f)) + 1)):
        w += shape(k, k * f) * np.sin(2 * np.pi * k * t + 0.7 * k * k)
    return w / np.sqrt(np.mean(w ** 2))


def osc(tab, f, n, phase):
    p = (phase + np.cumsum(f) / SR) % 1.0 * len(tab)
    i = p.astype(np.int64)
    fr = p - i
    return tab[i % len(tab)] * (1 - fr) + tab[(i + 1) % len(tab)] * fr


def bump(f, c, w):
    return np.exp(-((np.log2(f / c)) / w) ** 2)


REED = lambda k, f: (1 / k ** 0.75) * (0.35 + 1.0 * bump(f, 1100, 1.0) + 0.55 * bump(f, 2900, 0.55)) / (1 + (f / 6500) ** 4)
DARK = lambda k, f: (1 / k ** 0.9) * (0.5 + 1.0 * bump(f, 650, 0.9)) / (1 + (f / 3200) ** 4)
PULSE = lambda k, f: np.sin(np.pi * k * 0.25) / k / (1 + (f / 7000) ** 4)  # el toque retro: onda de pulso al 25%
_tabs = {}


def tab_for(m, shape, name):
    if (m, name) not in _tabs:
        _tabs[m, name] = table(hz(m), shape)
    return _tabs[m, name]


def reed(m, dur, vel, kind='acordeon', slide=0.0):
    """Nota de fuelle: dos lengüetas apenas desafinadas (el batido del acordeón) y ataque blando."""
    rel = 0.07
    n = int((dur + rel) * SR)
    t = np.arange(n) / SR
    att = 0.018 if kind == 'acordeon' else 0.035
    env = np.minimum(1, t / att) ** 0.7 * np.clip((dur + rel - t) / rel, 0, 1) ** 1.5
    env *= 0.86 + 0.14 * np.exp(-t * 9) + 0.10 * np.sin(np.pi * np.clip(t / max(dur, 0.01), 0, 1)) * (dur > 0.45)
    vib = 1 + 0.0022 * np.sin(2 * np.pi * 5.3 * t) * np.clip((t - 0.28) * 4, 0, 1)
    f = hz(m) * vib * 2 ** (-slide * np.exp(-t * 45) / 12)
    if kind == 'acordeon':
        tb = tab_for(m, REED, 'r')
        a, b = osc(tb, f * 2 ** (5 / 1200), n, rng.random()), osc(tb, f * 2 ** (-6 / 1200), n, rng.random())
        p = osc(tab_for(m, PULSE, 'p'), f, n, 0)
        left, right = 0.62 * a + 0.38 * b + 0.34 * p, 0.38 * a + 0.62 * b + 0.34 * p
    else:
        tb = tab_for(m, DARK, 'd')
        a, b = osc(tb, f * 2 ** (3 / 1200), n, rng.random()), osc(tb, f * 2 ** (-3 / 1200), n, rng.random())
        left, right = 0.6 * a + 0.4 * b, 0.4 * a + 0.6 * b
    return np.stack([left, right]) * env * vel


_ks = {}


def string(m, dur, vel, bright=0.5, decay=0.996, body=True):
    """Cuerda pulsada (Karplus-Strong), afinada por interpolación."""
    key = (m, bright, decay)
    if key not in _ks:
        f, sec = hz(m), 2.6
        N = max(8, int(SR / f - 0.5))
        x = rng.uniform(-1, 1, N)
        for _ in range(int(1 + (1 - bright) * 7)):
            x = 0.5 * (x + np.roll(x, 1))
        x -= x.mean()
        x -= np.roll(x, max(1, int(N * 0.19)))  # dónde pega el dedo
        rows, last = [x], x[-1]
        for _ in range(int(sec * SR / N) + 2):
            prev = rows[-1]
            sh = np.concatenate([[last], prev[:-1]])
            last = prev[-1]
            rows.append(decay * 0.5 * (prev + sh))
        y = np.concatenate(rows)
        real = SR / (N + 0.5)
        pos = np.arange(int(sec * SR)) * f / real
        pos = pos[pos < len(y) - 1]
        y = np.interp(pos, np.arange(len(y)), y)
        if body:  # caja de la guitarra: dos resonancias suaves
            Y = np.fft.rfft(y)
            fr = np.fft.rfftfreq(len(y), 1 / SR) + 1
            y = np.fft.irfft(Y * (0.75 + 0.9 * bump(fr, 210, 0.5) + 0.5 * bump(fr, 2400, 0.8)) * (fr > 60), len(y))
        _ks[key] = y / np.max(np.abs(y))
    y = _ks[key]
    n = min(len(y), int((dur + 0.06) * SR))
    t = np.arange(n) / SR
    return y[:n] * np.clip((dur + 0.06 - t) / 0.06, 0, 1) * vel


# ------------------------------------------------------------------ mezcla
class Mix:
    def __init__(self, secs):
        n = int(secs * SR)
        self.dry, self.wet = np.zeros((2, n)), np.zeros((2, n))

    def add(self, sig, at, pan=0.0, gain=1.0, send=0.2):
        i = max(0, int(at * SR))
        if sig.ndim == 1:
            a = (pan + 1) * np.pi / 4
            sig = np.stack([sig * np.cos(a), sig * np.sin(a)]) * 1.2
        else:
            sig = sig * np.array([[1 - max(0, pan)], [1 + min(0, pan)]])
        n = min(sig.shape[1], self.dry.shape[1] - i)
        if n > 0:
            self.dry[:, i:i + n] += sig[:, :n] * gain
            self.wet[:, i:i + n] += sig[:, :n] * gain * send

    def out(self):
        n = self.dry.shape[1]
        L = int(1.3 * SR)
        t = np.arange(L) / SR
        size = 1 << int(np.ceil(np.log2(n + L)))
        fr = np.fft.rfftfreq(size, 1 / SR)
        y = np.empty_like(self.dry)
        for c in range(2):  # patio techado: reverberación corta y sin graves
            ir = rng.standard_normal(L) * np.exp(-t * 5.5) * np.clip((t - 0.012) * 200, 0, 1)
            ir /= np.sqrt(np.sum(ir ** 2))
            H = np.fft.rfft(ir, size) * (fr > 250) / (1 + (fr / 4500) ** 2)
            y[c] = self.dry[c] + np.fft.irfft(np.fft.rfft(self.wet[c], size) * H, size)[:n]
        y /= np.percentile(np.abs(y), 99.97)
        return np.tanh(y * 0.8) * 0.9


def voicing(pcs, lo=52, hi=69):
    """Acorde de guitarra: cuatro cuerdas entre lo y hi, sin repetir la misma nota."""
    return [m for m in range(lo, hi) if m % 12 in pcs][:4] or [lo]


def bass_note(pc, lo=33):
    return lo + (pc - lo) % 12


def render(slug, S):
    global rng
    rng = np.random.default_rng(1588)
    _ks.clear()
    units, beat = STYLE[S['style']]
    u = 60 / S['bpm'] / beat  # segundos por unidad
    A, B = parse(S['A'], units, slug + ' A'), parse(S['B'], units, slug + ' B')
    # forma: entrada de guitarra, A sola, A a dúo, B a dúo, B con punteo de guitarra, A final y cierre
    plan = [('intro', A[12:16]), ('solo', A), ('duo', A), ('duo', B), ('punteo', B), ('final', A)]
    total = sum(len(b) for _, b in plan)
    mix = Mix(total * units * u + 1.6)
    bar0 = 0
    hum = lambda s=0.005: float(rng.normal(0, s))
    for part, bars in plan:
        for i, (ch, notes) in enumerate(bars):
            t0 = 0.12 + (bar0 + i) * units * u
            root, pcs = chord(ch)
            last = part == 'final' and i == 15
            end_sec = i == 15 or (part == 'intro' and i == 3)
            fifth = pcs[2]
            third = pcs[1]
            V = voicing(pcs)

            # --- contrabajo: en el chamamé camina en tres contra el dos de la melodía
            if last:
                bl = [(0, root, 4)]
            elif S['style'] == 'rasguido':
                bl = [(0, root, 2.6), (3, fifth, .9), (4, root, 1.8), (6, fifth, 1.8)]
            elif S['style'] == 'vals':
                bl = [(0, root if i % 2 == 0 else fifth, 3.4)]
            else:
                bl = [(0, root, 1.8), (2, third if i % 2 else fifth, 1.7), (4, fifth if i % 2 else root, 1.7)]
            for p, pc, d in bl:
                m = bass_note(pc, 33)
                mix.add(string(m, d * u * 1.05, 0.95 if p == 0 else 0.75, bright=0.25, decay=0.9985, body=False), t0 + p * u + hum(.003), 0.0, 0.50, 0.04)

            # --- guitarra: rasguido
            def strum(p, up, vel, d):
                strings = V[::-1] if up else V
                for k, m in enumerate(strings):
                    mix.add(string(m, d * u, vel * (0.8 + 0.2 * rng.random()), bright=0.62, decay=0.993), t0 + p * u + k * 0.011 + hum(.003), 0.32, 0.30, 0.2)

            def chasqui(p, vel):  # golpe apagado sobre las cuerdas
                n = int(0.045 * SR)
                x = rng.uniform(-1, 1, n)
                x = x - np.convolve(x, np.ones(6) / 6, 'same')
                mix.add(x * np.exp(-np.arange(n) / SR * 95) * vel, t0 + p * u, 0.32, 0.55, 0.2)

            if last:
                strum(0, False, 1, 6)
            elif S['style'] == 'chamame':
                for p, up, v, d in ((1, False, .62, .9), (2, True, .5, .8), (4, False, .72, .9), (5, True, .5, .8)):
                    strum(p, up, v, d)
                chasqui(3, .9)
            elif S['style'] == 'vals':
                for p, up, v, d in ((2, False, .7, 1.4), (4, False, .6, 1.4)):
                    strum(p, up, v, d)
                if i % 4 == 3:
                    strum(5, True, .4, .8)
            else:
                for p, up, v, d in ((0, False, .7, 2), (3, True, .5, .9), (4, False, .65, 1.6), (6, False, .55, .9), (7, True, .45, .8)):
                    strum(p, up, v, d)
                chasqui(2, .7)

            # --- melodía
            for p, d, m in notes:
                accent = 1.0 if p % (units / 2) == 0 else 0.88
                at, dur = t0 + p * u + hum(), d * u * (0.93 if d > 1 else 0.86)
                if part == 'intro':  # la guitarra presenta el final del tema
                    for mm, g in ((m, 1), (second_voice(m, ch, S['key']), .6)):
                        mix.add(string(mm, max(dur, .5), accent * g, bright=0.8, decay=0.997), at, -0.15, 0.62, 0.25)
                    continue
                if part == 'punteo':
                    mix.add(string(m, max(dur, .45), accent, bright=0.85, decay=0.997), at, -0.18, 0.72, 0.25)
                    mix.add(string(second_voice(m, ch, S['key']), max(dur, .45), accent * .6, bright=0.8, decay=0.997), at + .006, -0.18, 0.62, 0.25)
                    continue
                slide = 0.6 if d >= 2 and p % (units / 2) == 0 and part != 'solo' else 0.0
                if d >= 2 and i % 4 == 1 and part != 'solo':  # mordente de acordeonista en las notas largas
                    mix.add(reed(m + 2 if (m + 2) % 12 in pcs or (m + 1) % 12 in pcs else m + 1, 0.045, 0.7), at - 0.05, -0.1, 0.10, 0.3)
                mix.add(reed(m, dur, accent, slide=slide), at, -0.1, 0.150 if part == 'solo' else 0.135, 0.3)
                if part != 'solo':
                    mix.add(reed(second_voice(m, ch, S['key']), dur, accent), at + .004, 0.18, 0.080, 0.3)

            # --- bandoneón: colchón en las partes de punteo y del final, y respuesta donde respira la melodía
            if part in ('punteo', 'final', 'duo') and not end_sec:
                pad = [m for m in range(55, 68) if m % 12 in pcs][:3]
                g = {'punteo': 0.055, 'final': 0.040, 'duo': 0.026}[part]
                for m in pad:
                    mix.add(reed(m, units * u * 0.97, 1, 'bandoneon'), t0, 0.3, g, 0.35)
            if end_sec and not last:  # empalme entre partes: arpegio de bandoneón hacia la próxima
                nxt = [m for m in range(55, 74) if m % 12 in pcs]
                for k in range(2):
                    mix.add(reed(nxt[k + 1], u * .9, .9, 'bandoneon'), t0 + (units - 2 + k) * u, 0.25, 0.13, 0.3)
            if last:
                for m in [x for x in range(57, 70) if x % 12 in pcs][:3]:
                    mix.add(reed(m, units * u * 0.66, 1, 'bandoneon'), t0, 0.3, 0.06, 0.35)
        bar0 += len(bars)
    y = mix.out()
    OUT.mkdir(parents=True, exist_ok=True)
    dst = OUT / f'{slug}.mp3'
    with tempfile.TemporaryDirectory() as td:
        raw = Path(td) / 'a.wav'
        with wave.open(str(raw), 'wb') as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(y, -1, 1).T * 32767).astype('<i2').tobytes())
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(raw), '-af', 'highpass=f=38,loudnorm=I=-16:TP=-1.5:LRA=9', '-ar', str(SR),
                        '-c:a', 'libmp3lame', '-b:a', '112k', '-metadata', f'title={S["title"]}', '-metadata', 'artist=Chipa City', str(dst)], check=True)
    print(f'{dst.name}: {y.shape[1] / SR:.0f} s, {dst.stat().st_size / 1e6:.2f} MB')


if __name__ == '__main__':
    want = sys.argv[1:] or list(SONGS)
    if set(want) - set(SONGS):
        raise SystemExit('No conozco: ' + ', '.join(sorted(set(want) - set(SONGS))))
    with Pool(min(4, len(want))) as pool:
        pool.starmap(render, [(s, SONGS[s]) for s in want])
