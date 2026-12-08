"""Jua Local speech server: speech-to-text and text-to-speech on a hub computer, no internet needed.

Speaks the same API shape as OpenAI's audio endpoints, so the live tutor's OpenAI plugin can use it by
pointing its baseURL here (Admin → Voice → "Hub speech server address").

    POST /v1/audio/transcriptions   multipart: file, model (ignored), language   -> {"text": "..."}
    POST /v1/audio/speech           json: {"input": "...", "response_format": "pcm"|"wav"} -> 24 kHz 16-bit mono
    GET  /health                    -> {"ok": true, ...}

Run (in the voice venv; see docs/voice-and-common-voice-plan.md):
    python scripts/voice/local_server.py --whisper small --voice C:/jua-voice-models/en_US-ljspeech-medium.onnx

Licences (docs/voice-licences.md): faster-whisper MIT, Whisper weights MIT, Piper voices: only those listed
as cleared for commercial use there. The server keeps no audio and no text: nothing is written to disk.
"""
import argparse, io, json, os, sys, threading, time, wave
from email.parser import BytesParser
from email.policy import default as email_policy
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import numpy as np

OUT_RATE = 24000  # what the LiveKit OpenAI TTS plugin expects


def load_whisper(size):
    from faster_whisper import WhisperModel
    return WhisperModel(size, device='cpu', compute_type='int8', cpu_threads=os.cpu_count())


def load_piper(path):
    if not path:
        return None
    from piper import PiperVoice
    return PiperVoice.load(path)


def piper_pcm(voice, text):
    """Synthesise with Piper and return 24 kHz 16-bit mono PCM bytes."""
    rate, parts = voice.config.sample_rate, []
    if hasattr(voice, 'synthesize_stream_raw'):  # piper-tts 1.2
        parts = [np.frombuffer(b, '<i2') for b in voice.synthesize_stream_raw(text)]
    else:  # piper-tts 1.3+
        for chunk in voice.synthesize(text):
            rate = chunk.sample_rate
            parts.append(np.frombuffer(chunk.audio_int16_bytes, '<i2'))
    pcm = np.concatenate(parts).astype('f4') if parts else np.zeros(0, 'f4')
    if rate != OUT_RATE and len(pcm):
        n = int(len(pcm) * OUT_RATE / rate)
        pcm = np.interp(np.linspace(0, len(pcm) - 1, n), np.arange(len(pcm)), pcm)
    return np.clip(pcm, -32768, 32767).astype('<i2').tobytes()


def wav_bytes(pcm, rate=OUT_RATE):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes(pcm)
    return buf.getvalue()


class Handler(BaseHTTPRequestHandler):
    whisper = None
    voice = None
    lock = threading.Lock()  # one transcription at a time per model keeps a small CPU responsive
    info = {}

    def log_message(self, fmt, *args):  # no request logging: nothing about learners is kept
        pass

    def send(self, code, body, ctype='application/json'):
        if isinstance(body, (dict, list)):
            body = json.dumps(body).encode()
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == '/health':
            return self.send(200, {'ok': True, **self.info})
        self.send(404, {'error': 'not found'})

    def do_POST(self):
        length = int(self.headers.get('Content-Length') or 0)
        if length > 25_000_000:
            return self.send(413, {'error': 'too large'})
        body = self.rfile.read(length)
        try:
            if self.path.rstrip('/') == '/v1/audio/transcriptions':
                return self.transcribe(body)
            if self.path.rstrip('/') == '/v1/audio/speech':
                return self.speech(body)
        except Exception as e:  # keep serving; the tutor falls back to the cloud in hybrid mode
            return self.send(500, {'error': str(e)[:200]})
        self.send(404, {'error': 'not found'})

    def transcribe(self, body):
        msg = BytesParser(policy=email_policy).parsebytes(
            f'Content-Type: {self.headers.get("Content-Type")}\r\n\r\n'.encode() + body)
        fields, audio = {}, None
        for part in msg.iter_parts():
            name = part.get_param('name', header='content-disposition')
            if name == 'file':
                audio = part.get_payload(decode=True)
            elif name:
                fields[name] = part.get_content().strip()
        if not audio:
            return self.send(400, {'error': 'file is required'})
        lang = fields.get('language') or None
        t = time.time()
        with self.lock:
            segs, _ = self.whisper.transcribe(io.BytesIO(audio), language=lang, beam_size=1, vad_filter=True)
            text = ' '.join(s.text.strip() for s in segs).strip()
        self.send(200, {'text': text, 'seconds': round(time.time() - t, 3)})

    def speech(self, body):
        if not self.voice:
            return self.send(503, {'error': 'no voice loaded'})
        j = json.loads(body or b'{}')
        text = str(j.get('input', ''))[:4000]
        if not text.strip():
            return self.send(400, {'error': 'input is required'})
        pcm = piper_pcm(self.voice, text)
        if j.get('response_format', 'pcm') == 'wav':
            return self.send(200, wav_bytes(pcm), 'audio/wav')
        self.send(200, pcm, 'audio/pcm')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--whisper', default='small', help='faster-whisper size: tiny, base, small, medium')
    ap.add_argument('--voice', default='', help='path to a Piper .onnx voice cleared in docs/voice-licences.md')
    ap.add_argument('--host', default='127.0.0.1', help='127.0.0.1 = this computer only; 0.0.0.0 = the hub network')
    ap.add_argument('--port', type=int, default=8765)
    a = ap.parse_args()
    Handler.whisper = load_whisper(a.whisper)
    Handler.voice = load_piper(a.voice)
    Handler.info = {'whisper': a.whisper, 'voice': os.path.basename(a.voice) if a.voice else None}
    print(f'Jua Local speech server on http://{a.host}:{a.port} (whisper {a.whisper}, voice {Handler.info["voice"]})', flush=True)
    ThreadingHTTPServer((a.host, a.port), Handler).serve_forever()


if __name__ == '__main__':
    sys.exit(main())
