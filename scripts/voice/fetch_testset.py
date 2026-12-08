"""Build the public part of Jua's speech test set from Google FLEURS (CC-BY-4.0).

Streams each language's test archive and stops once it has enough clips, so a slow
connection only downloads what it needs. Clips go to data/voice-eval/audio/ (not in git);
the list of clips and their correct transcripts goes to data/voice-eval/manifest.jsonl.

    python -I scripts/voice/fetch_testset.py            # sw_ke 60, luo_ke 40, en_us 30
"""
import csv, io, json, sys, tarfile, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'data' / 'voice-eval'
AUDIO = OUT / 'audio'
BASE = 'https://huggingface.co/datasets/google/fleurs/resolve/main/data'
WANT = {'sw_ke': ('sw', 60), 'luo_ke': ('luo', 40), 'en_us': ('en', 30)}


def transcripts(cfg):
    raw = urllib.request.urlopen(f'{BASE}/{cfg}/test.tsv', timeout=120).read().decode('utf8')
    rows = {}
    for r in csv.reader(io.StringIO(raw), delimiter='\t', quoting=csv.QUOTE_NONE):
        # id, file name, raw transcription, normalised transcription, ...
        rows[r[1]] = {'raw': r[2], 'text': r[3]}
    return rows


def main():
    AUDIO.mkdir(parents=True, exist_ok=True)
    manifest = OUT / 'manifest.jsonl'
    have = {}
    if manifest.exists():
        for line in manifest.read_text('utf8').splitlines():
            m = json.loads(line)
            have[m['id']] = m
    for cfg, (lang, n) in WANT.items():
        if sum(1 for m in have.values() if m['source'] == f'fleurs/{cfg}') >= n:
            continue
        text = transcripts(cfg)
        got = 0
        with urllib.request.urlopen(f'{BASE}/{cfg}/audio/test.tar.gz', timeout=120) as res:
            with tarfile.open(fileobj=res, mode='r|gz') as tar:
                for member in tar:
                    if not member.isfile() or not member.name.endswith('.wav'):
                        continue
                    name = Path(member.name).name
                    if name not in text:
                        continue
                    cid = f'{cfg}-{name[:-4]}'
                    dest = AUDIO / f'{cid}.wav'
                    dest.write_bytes(tar.extractfile(member).read())
                    have[cid] = {'id': cid, 'lang': lang, 'file': f'audio/{cid}.wav', 'text': text[name]['text'],
                                 'raw': text[name]['raw'], 'source': f'fleurs/{cfg}', 'licence': 'CC-BY-4.0',
                                 'consent': 'public dataset (Google FLEURS, CC-BY-4.0)'}
                    got += 1
                    print(cfg, got, flush=True)
                    if got >= n:
                        break
    manifest.write_text(''.join(json.dumps(m, ensure_ascii=False) + '\n' for m in have.values()), 'utf8')
    print('clips', len(have))


if __name__ == '__main__':
    sys.exit(main())
