"""Measure speech-to-text options on Jua's test set: word error rate (WER) and speed.

    python scripts/eval_stt.py local:small local:medium groq:whisper-large-v3-turbo deepgram:nova-2
    python scripts/eval_stt.py --summary          # rewrite the results table only

Options:
  local:<size>        faster-whisper on this computer's CPU (int8), e.g. local:small, local:medium
  groq:<model>        Groq's hosted Whisper (needs GROQ_API_KEY, read from apps/web/.env.local)
  deepgram:<model>    Deepgram pre-recorded API (needs DEEPGRAM_API_KEY, from apps/agent/.env.local);
                      deepgram:nova-3@multi uses one language setting (here: multi) for every clip

Test set: data/voice-eval/manifest.jsonl (see scripts/voice/fetch_testset.py). Only public clips and
clips from volunteers with a written consent record are ever in it. Learners' tutoring audio is never used.
Results: data/voice-eval/results/<option>.jsonl and docs/voice-stt-results.md.
Needs: pip install faster-whisper jiwer   (in its own venv; see docs/voice-and-common-voice-plan.md)
"""
import json, os, re, sys, time, unicodedata, urllib.request, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'data' / 'voice-eval'
RESULTS = DATA / 'results'
# Whisper has no Dholuo. Left to guess, it picks some other language and translates; Swahili is
# the closest language it knows that writes the same Latin letters, so Dholuo clips are run as Swahili.
WHISPER_LANG = {'en': 'en', 'sw': 'sw', 'luo': 'sw'}
DEEPGRAM_LANG = {'en': 'en', 'sw': 'sw', 'luo': 'sw'}


def env(name):
    if os.environ.get(name):
        return os.environ[name]
    for f in ('apps/web/.env.local', 'apps/agent/.env.local'):
        p = ROOT / f
        if p.exists():
            for line in p.read_text('utf8').splitlines():
                if line.startswith(name + '='):
                    return line.split('=', 1)[1].strip().strip('"')
    sys.exit(f'{name} is not set')


def norm(s):
    s = unicodedata.normalize('NFKC', s).lower().replace('’', "'")
    s = re.sub(r"[^\w\s']", ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def seconds(path):
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def multipart(fields, file_field, path):
    b = '----jua' + str(time.time_ns())
    body = b''
    for k, v in fields.items():
        body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
    body += f'--{b}\r\nContent-Disposition: form-data; name="{file_field}"; filename="clip.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode()
    body += Path(path).read_bytes() + f'\r\n--{b}--\r\n'.encode()
    return body, f'multipart/form-data; boundary={b}'


def runner(option):
    kind, _, model = option.partition(':')
    if kind == 'local':
        from faster_whisper import WhisperModel
        m = WhisperModel(model, device='cpu', compute_type='int8', cpu_threads=os.cpu_count())

        def go(path, lang):
            segs, _ = m.transcribe(str(path), language=WHISPER_LANG[lang], beam_size=1, vad_filter=True)
            return ' '.join(s.text for s in segs)
        return go
    if kind == 'groq':
        key = env('GROQ_API_KEY')

        def go(path, lang):
            body, ctype = multipart({'model': model, 'language': WHISPER_LANG[lang], 'temperature': '0'}, 'file', path)
            req = urllib.request.Request('https://api.groq.com/openai/v1/audio/transcriptions', body,
                                         {'Authorization': f'Bearer {key}', 'Content-Type': ctype, 'User-Agent': 'jua-eval'})
            for i in range(4):
                try:
                    return json.load(urllib.request.urlopen(req, timeout=120))['text']
                except urllib.error.HTTPError as e:
                    if e.code != 429 or i == 3:
                        raise
                    time.sleep(20)
        return go
    if kind == 'deepgram':
        key = env('DEEPGRAM_API_KEY')
        model, _, fixed = model.partition('@')  # deepgram:nova-3@multi forces one language setting for every clip

        def go(path, lang):
            url = f'https://api.deepgram.com/v1/listen?model={model}&language={fixed or DEEPGRAM_LANG[lang]}&smart_format=false'
            req = urllib.request.Request(url, Path(path).read_bytes(),
                                         {'Authorization': f'Token {key}', 'Content-Type': 'audio/wav'})
            j = json.load(urllib.request.urlopen(req, timeout=120))
            return j['results']['channels'][0]['alternatives'][0]['transcript']
        return go
    sys.exit(f'unknown option {option}')


def evaluate(option):
    import jiwer
    clips = [json.loads(l) for l in (DATA / 'manifest.jsonl').read_text('utf8').splitlines()]
    RESULTS.mkdir(parents=True, exist_ok=True)
    out = RESULTS / (option.replace(':', '__').replace('/', '_') + '.jsonl')
    done = {}
    if out.exists():
        done = {r['id']: r for r in map(json.loads, out.read_text('utf8').splitlines())}
    t0 = time.time()
    go = runner(option)
    load = time.time() - t0
    with out.open('a', encoding='utf8') as f:
        for c in clips:
            if c['id'] in done:
                continue
            path = DATA / c['file']
            t = time.time()
            try:
                hyp = go(path, c['lang'])
                err = None
            except Exception as e:  # an option that can't do a language still gets a row
                hyp, err = '', str(e)[:200]
            took = time.time() - t
            if err and 'HTTP Error 400' not in err:
                # A network problem on our side (timeout, DNS), not the option's mistake: not scored,
                # so running the script again retries the clip. A 400 (language not supported) is scored.
                print(option, c['id'], 'network error, will retry next run:', err, flush=True)
                continue
            ref, h = norm(c['text']), norm(hyp)
            r = {'id': c['id'], 'lang': c['lang'], 'ref': ref, 'hyp': h, 'error': err, 'secs': round(took, 3),
                 'audio_secs': round(seconds(path), 2), 'wer': jiwer.wer(ref, h) if ref else None}
            f.write(json.dumps(r, ensure_ascii=False) + '\n')
            f.flush()
            print(option, c['id'], f"wer={r['wer']:.2f}" if r['wer'] is not None else '', f'{took:.1f}s', err or '', flush=True)
    print(option, 'model load', round(load, 1), 's')


def summary():
    import jiwer
    rows = []
    for p in sorted(RESULTS.glob('*.jsonl')):
        res = [json.loads(l) for l in p.read_text('utf8').splitlines()]
        option = p.stem.replace('__', ':')
        for lang in ('en', 'sw', 'luo'):
            rs = [r for r in res if r['lang'] == lang]
            if not rs:
                continue
            ok = [r for r in rs if not r['error']]
            # Corpus WER: all words together, so long clips count for more than short ones.
            wer = jiwer.wer([r['ref'] for r in rs], [r['hyp'] or '-' for r in rs]) if rs else None
            audio = sum(r['audio_secs'] for r in ok) or 1
            rows.append((option, lang, len(rs), len(rs) - len(ok), wer, sum(r['secs'] for r in ok) / max(len(ok), 1),
                         sum(r['secs'] for r in ok) / audio))
    names = {'en': 'English', 'sw': 'Kiswahili', 'luo': 'Dholuo'}
    lines = ['# Speech-to-text results on the Jua test set', '',
             'Written by `scripts/eval_stt.py --summary`. WER = word error rate: 0.10 means 1 word in 10 is wrong '
             '(lower is better). Speed = seconds of processing per second of speech (below 1.0 is faster than real time).', '',
             '| Option | Language | Clips | Failed | WER | Avg seconds per clip | Speed |', '|---|---|---|---|---|---|---|']
    for o, lang, n, bad, wer, avg, rtf in sorted(rows, key=lambda r: (r[1], r[4])):
        lines.append(f'| {o} | {names[lang]} | {n} | {bad} | {wer:.2f} | {avg:.1f} | {rtf:.2f} |')
    (ROOT / 'docs' / 'voice-stt-results.md').write_text('\n'.join(lines) + '\n', 'utf8')
    print('\n'.join(lines))


if __name__ == '__main__':
    args = sys.argv[1:]
    for a in args:
        if a != '--summary':
            evaluate(a)
    summary()
