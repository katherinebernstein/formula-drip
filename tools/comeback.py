"""Edit the 36-second studio take into a 16-bar, 120 BPM stereo loop."""

import numpy as np


def _room(signal, rate):
    """Short stereo hall across the handoff, with a soft attack and no bass rumble."""
    rng = np.random.default_rng(75)
    n = 1 << (len(signal) + 3*rate - 1).bit_length()
    hz = np.fft.rfftfreq(n, 1/rate)
    t = np.arange(n) / rate
    band = ((hz/180)**2 / (1 + (hz/180)**2)) / (1 + (hz/6200)**2)
    impulse = np.fft.irfft(np.fft.rfft(rng.normal(size=(n, 2)), axis=0) * band[:, None], axis=0)
    impulse *= ((1 - np.exp(-np.maximum(0, t-.024)*44))*np.exp(-t*2.2))[:, None]
    impulse /= np.linalg.norm(impulse, axis=0)
    return np.fft.irfft(np.fft.rfft(impulse, axis=0)*np.fft.rfft(signal, n=n, axis=0), axis=0)


def arrange(take, rate):
    def samples(seconds):
        return round(seconds * rate)

    def ease(length, start, end):
        phase = np.clip((np.arange(length)/rate - start) / (end - start), 0, 1)[:, None]
        return phase**2 * (3 - 2*phase)

    def blend(left, right, amount):
        return left*np.cos(amount*np.pi/2) + right*np.sin(amount*np.pi/2)

    if take.shape != (samples(36), 2):
        raise ValueError('The Comeback needs the full 36-second stereo take')

    # Work in recording order, then move the start point into the unedited
    # passage so the file's end and start are adjacent samples from the take.
    loop = take[:samples(32)].copy()
    loop *= np.interp(np.arange(len(loop))/rate,
                      [0, 6, 9, 12, 16, 30, 32],
                      [1.28, 1.34, 1.31, 1.24, .885, .885, .901])[:, None]

    # The last two bars of the recording continue the high strings. Answer
    # them with the opening chord over the existing drums, easing back over
    # two bars. Both phrases land on the same downbeat in the recording.
    answer = take[samples(15.5):samples(21.5)]
    amount = .65 * ease(len(answer), .20, .475) * (1 - ease(len(answer), 1.64, 4.65))
    section = loop[samples(3.5):samples(9.5)]
    section[:] = blend(section, answer*.87, amount)
    strings = take[samples(32):]
    loop[:len(strings)] = blend(strings*.901, loop[:len(strings)], ease(len(strings), 2.85, 3.985))

    send = loop[:samples(8)].copy()
    send *= ease(len(send), .2, 2.1) * (1 - ease(len(send), 5.1, 6.2))
    loop[:samples(10)] += .265 * _room(send, rate)[:samples(10)]
    return np.roll(loop, -samples(15.945), axis=0)
