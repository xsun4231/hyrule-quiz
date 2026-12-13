#!/usr/bin/env python3
"""生成首页妖精的点击音效：铃声 + 合成人声 "Hey! Listen!"（全部程序合成，不含任何官方音频）。

用法：python3 scripts/gen-fairy-sound.py
依赖：numpy、ffmpeg、espeak-ng（开源语音合成器）。
产物：src/data/fairy-call.js —— 一小段 MP3 的 Base64 字符串，由 utils/sfx.js 用 Web Audio 解码播放。
      小红书小工具的 zip 不允许带音频文件，<audio> 也不能用 data: 源，所以不放在 static/ 里。
      抖音版只用 utils/sfx.js 里实时合成的铃声，不需要这个文件。
"""
import base64
import os
import subprocess
import tempfile
import wave

import numpy as np

SR = 24000
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
OUT = os.path.join(ROOT, 'src', 'data', 'fairy-call.js')


def bell(freq, dur, amp=1.0):
    """简单的加法合成铃音：基频 + 几个不成整数倍的泛音，各自指数衰减。"""
    t = np.arange(int(SR * dur)) / SR
    out = np.zeros_like(t)
    for ratio, a, decay in ((1.0, 1.0, 7.0), (2.76, 0.35, 11.0), (5.4, 0.18, 16.0)):
        out += a * np.sin(2 * np.pi * freq * ratio * t) * np.exp(-decay * t)
    out *= np.minimum(1.0, t / 0.004)  # 4ms 起音，避免爆音
    return amp * out


def chime(total):
    """三个上行的小铃音（E6 → A6 → C#7），像妖精扇了一下翅膀。"""
    out = np.zeros(int(SR * total))
    for start, freq, amp in ((0.0, 1318.5, 0.8), (0.07, 1760.0, 0.9), (0.14, 2217.5, 1.0)):
        b = bell(freq, min(0.6, total - start), amp)
        i = int(SR * start)
        out[i:i + len(b)] += b[:len(out) - i]
    return out


def word(text):
    """espeak-ng 合成一个词，再整体升调变成细小的妖精嗓音，并裁掉首尾静音。"""
    with tempfile.TemporaryDirectory() as d:
        raw, hi = os.path.join(d, 'raw.wav'), os.path.join(d, 'hi.wav')
        subprocess.run(['espeak-ng', '-v', 'en-us+f4', '-p', '75', '-s', '135', '-w', raw, text], check=True)
        # asetrate 升调 1.45 倍（同时变快），atempo 再把语速拉回一部分
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af',
                        f'asetrate=22050*1.45,aresample={SR},atempo=0.8,highpass=f=250', '-ac', '1', hi], check=True)
        with wave.open(hi) as w:
            x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    loud = np.nonzero(np.abs(x) > 0.01)[0]
    return x[loud[0]:loud[-1] + 1]


def voice():
    """"Hey!"、"Listen!" 分开合成再拼接，中间只留 90ms，喊得紧凑一点。"""
    return np.concatenate([word('Hey!'), np.zeros(int(SR * 0.09)), word('Listen!')])


def write_js(x):
    x = x / np.max(np.abs(x)) * 0.85
    fade = int(SR * 0.05)
    x[-fade:] *= np.linspace(1, 0, fade)
    with tempfile.TemporaryDirectory() as d:
        wav, mp3 = os.path.join(d, 'x.wav'), os.path.join(d, 'x.mp3')
        with wave.open(wav, 'wb') as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
            w.writeframes((x * 32767).astype(np.int16).tobytes())
        # 轻微回声增加一点「空灵」感；去掉 ID3 等元数据，文件尽量小
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-af', 'aecho=0.8:0.5:45:0.25',
                        '-ac', '1', '-ar', str(SR), '-b:a', '40k', '-map_metadata', '-1', '-write_xing', '0', '-id3v2_version', '0', mp3], check=True)
        data = open(mp3, 'rb').read()
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// 由 scripts/gen-fairy-sound.py 生成，请勿手改。铃声 + 合成人声 "Hey! Listen!"（MP3，Base64），非官方音频。\n')
        f.write(f"export const FAIRY_CALL = '{base64.b64encode(data).decode()}'\n")
    print(f'fairy-call.js: mp3 {len(data)} bytes, {len(x) / SR:.2f}s')


if __name__ == '__main__':
    v = voice()
    lead = int(SR * 0.16)  # 铃声先响，人声随后
    mix = np.zeros(lead + len(v) + int(SR * 0.15))
    c = chime(len(mix) / SR) * 0.3
    mix[:len(c)] += c[:len(mix)]
    mix[lead:lead + len(v)] += v / np.max(np.abs(v))
    write_js(mix)
