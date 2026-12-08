"""Remove rows that failed for network reasons (not HTTP 400) from STT result files, so they are retried."""
import json, sys
from pathlib import Path
for p in Path(__file__).resolve().parents[2].joinpath('data/voice-eval/results').glob('*.jsonl'):
    rows = [json.loads(l) for l in p.read_text('utf8').splitlines()]
    keep = [r for r in rows if not r['error'] or 'HTTP Error 400' in r['error']]
    if len(keep) != len(rows):
        p.write_text(''.join(json.dumps(r, ensure_ascii=False) + '\n' for r in keep), 'utf8')
        print(p.name, 'dropped', len(rows) - len(keep))
