// Narration for one scene: Deepgram text-to-speech, then Deepgram speech-to-text on that
// audio to get the time of every word (for word-by-word captions). Cached by a hash of
// voice + text, so re-running a lesson only pays for scenes whose words changed.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const VOICE = process.env.JUA_VIDEO_VOICE || 'aura-2-thalia-en';

async function withRetry(label, fn, tries = 4) {
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      return await fn();
    } catch (err) {
      last = err;
      await new Promise((r) => setTimeout(r, 1500 * (i + 1)));
    }
  }
  throw new Error(`${label} failed after ${tries} tries: ${last?.message ?? last}`);
}

export async function narrate(text, cacheDir, apiKey) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const hash = crypto.createHash('sha1').update(`${VOICE}\n${text}`).digest('hex').slice(0, 16);
  const mp3 = path.join(cacheDir, `${hash}.mp3`);
  const json = path.join(cacheDir, `${hash}.json`);
  if (fs.existsSync(mp3) && fs.existsSync(json)) return { file: `${hash}.mp3`, ...JSON.parse(fs.readFileSync(json, 'utf8')) };

  const audio = await withRetry('Text-to-speech', async () => {
    const res = await fetch(`https://api.deepgram.com/v1/speak?model=${VOICE}&encoding=mp3`, {
      method: 'POST',
      headers: { Authorization: `Token ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return Buffer.from(await res.arrayBuffer());
  });
  fs.writeFileSync(mp3, audio);

  const timing = await withRetry('Word timing', async () => {
    const res = await fetch('https://api.deepgram.com/v1/listen?model=nova-3&smart_format=true&punctuate=true', {
      method: 'POST',
      headers: { Authorization: `Token ${apiKey}`, 'Content-Type': 'audio/mpeg' },
      body: audio,
      signal: AbortSignal.timeout(90_000),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    const j = await res.json();
    const words = (j.results?.channels?.[0]?.alternatives?.[0]?.words ?? []).map((w) => ({
      w: w.punctuated_word ?? w.word,
      s: w.start,
      e: w.end,
    }));
    return { duration: j.metadata?.duration ?? (words.at(-1)?.e ?? 3) + 0.3, words };
  });
  fs.writeFileSync(json, JSON.stringify(timing));
  return { file: `${hash}.mp3`, ...timing };
}
