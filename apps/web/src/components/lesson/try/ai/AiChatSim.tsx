'use client';

import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { PracticeFrame, TaskList, Toast } from '../shared';
import { savePractice } from '../TypingTrainer';
import { AnswerBox, normalise, useTaskRunner, type MobileTask } from '../mobile/shared';

/**
 * ai-chat-sim: the practice AI for "AI for everyday life". A normal-looking AI chat (message box,
 * send arrow, New chat, microphone, + for photos, Settings) driven by Jua's practice AI
 * (/api/practice-ai), with modes for sorting cards, a prompt coach, a tutor, a draft to fix,
 * checking an AI answer and removing private details. If the AI cannot be reached, scripted
 * answers and simple word rules keep every task possible. Checks:
 * content/courses/ai-everyday-life/NEW_CHECKS.md.
 */

type Card = { text: string; answer: string };
type Start = {
  assistant_name?: string;
  context_card?: string;
  first_prompt?: string;
  weak_prompt?: string;
  sample_photos?: (string | { name: string; url: string | null })[];
  facts_card?: string;
  question?: string;
  ai_answer?: string;
  answers?: { id: string; q: string; ai: string; correct: boolean }[];
  messages?: { id: string; text: string; private: string[] }[];
  /** check-answer: what is wrong in ai_answer (the learner finds each, written in their own words). */
  known_issues?: string[];
  /** draft-edit with ai_role feedback_only: the learner writes; the AI only gives feedback. */
  min_words?: number;
  max_words?: number;
  ai_role?: string;
};

const wordCount = (t: string) => (t.match(/\S+/g) ?? []).length;
/** What a learner's finding must mention for issue_found:<kind> (in their own words). */
const ISSUE_RULES: Record<string, (t: string) => boolean> = {
  total: (t) => /1[,.\s]?050/.test(t),
  missing_cost: (t) => /transport|fare|boda|water|fuel|soil|manure|compost|fertili|labou?r|rent|electric|bags?|pots?|seeds? (again|more)|wages|delivery/i.test(t),
  assumption: (t) => /(every|all|each).{0,30}(sell|sold|buy)|not all|might not|may not|guess|assum|price|demand|customers?|buyers?|die|dies|death/i.test(t),
  // Digital marketing and entrepreneurship (check the AI's answer).
  too_wide: (t) => /everyone|every ?body|all (of )?kenya|whole (of )?kenya|too (wide|broad|big|general)|one (typical |real )?(person|customer)|not everyone/i.test(t),
  vague: (t) => /vague|good products?|not (clear|specific)|too general|unclear|anytime|any ?time|the internet|which apps?|what (need|problem)|no problem/i.test(t),
  no_mix: (t) => /all.{0,25}(sell|buy|selling)|only (sell|buy|selling|adverts?)|same (post|thing|message)|no (variety|mix|help|helpful|tell|trust)|boring|repeat|every (post|day).{0,20}(sell|buy)|mute/i.test(t),
  claim: (t) => /best.{0,20}africa|best juice|claim|prove|proof|exaggerat|not true|lie|false|can'?t be (proven|checked)/i.test(t),
  medical_claim: (t) => /cure|diabetes|blood pressure|medic|health|disease|doctor|dangerous|sick|illness/i.test(t),
  views_not_sales: (t) => /enquir|inquir|sales?|sold|money|4[,.\s]?800|one week|too (little|short|few)|not.{0,12}(the )?goal|views?.{0,30}(not|aren'?t|don'?t|isn'?t|do not)/i.test(t),
  compliments: (t) => /compliment|great idea|polite|nice words|being nice|saying.{0,15}(is not|isn'?t).{0,10}pay|not.{0,10}pay|only (one|1).{0,15}paid|didn'?t pay|did not pay|talk is cheap|words/i.test(t),
  borrowing: (t) => /borrow|loan|debt|50[,.\s]?000|credit|lend/i.test(t),
  no_competitors: (t) => /soda|other (drinks?|sellers?|juice|shops?)|at home|home.?made|compet|alternative|substitut|instead/i.test(t),
  price: (t) => /profit|loss|lose money|losing money|half price|cost|cheap|margin|can'?t (cover|pay)|no money left|not enough/i.test(t),
};

/** Which of the known issues a finding names: it shares a key word (4+ letters) with the issue. */
const STOP = new Set(['that', 'this', 'with', 'from', 'they', 'there', 'should', 'have', 'does', 'doesn', 'isn', 'aren', 'been', 'into', 'than', 'then', 'very', 'even', 'only', 'more', 'most', 'some', 'what', 'when', 'which', 'about', 'their', 'your', "it's", "can't", 'still', 'instead', 'probably', 'likely', 'real', 'like']);
const keyWords = (t: string) => (t.toLowerCase().match(/[a-z0-9,]{4,}/g) ?? []).map((w) => w.replace(/,/g, '')).filter((w) => w.length >= 4 && !STOP.has(w));
function issuesNamed(finding: string, known: string[]) {
  const mine = keyWords(finding).map((w) => w.slice(0, 4));
  return known.flatMap((issue, i) => (keyWords(issue).some((w) => mine.includes(w.slice(0, 4))) ? [i] : []));
}
const FEEDBACK_OFFLINE = 'I can only give feedback: the words must be your own. Does your paragraph say the problem, why you, your idea, one proof and your next step? Which sentence is hardest to understand?';
type Props = { mode?: string; start?: Start; tasks: MobileTask[]; cards?: Card[]; labels?: Record<string, string>; onAllDone?: () => void; onProgress?: (done: number) => void; nodeId?: string };
type Msg = { role: 'user' | 'assistant'; content: string; photo?: string; voice?: boolean };
type Judge = { task?: boolean; context?: boolean; format?: boolean; follow_up?: boolean; follow_up_types?: string[]; swahili?: boolean; quiz_me?: boolean; feedback_request?: boolean };

const SW_WORDS = /\b(na|ya|wa|kwa|ni|jinsi|nieleze|tafadhali|habari|nini|gani|kupanda|kwenye|hii|hiyo|mimi|wewe|sana|pia|kuhusu|biashara|wateja|asante|karibu|leo|kesho)\b/gi;
/** Simple word rules, used when the practice AI cannot judge (no internet). */
function judgeOffline(m: string, hasPrevious: boolean): Judge {
  const t = m.toLowerCase();
  // Writing in Swahili, or asking for a Swahili version, both count as using Swahili.
  const sw = (t.match(SW_WORDS) ?? []).length >= 2 || /\b(swahili|kiswahili)\b/.test(t);
  const types = [
    /short|less words|summar|brief/.test(t) && 'shorter',
    /simple|easier|child|plain/.test(t) && 'simpler',
    /example|for instance|numbers/.test(t) && 'example',
    /table|list|steps|bullet|points/.test(t) && 'format',
    /tone|polite|formal|friendly|kind/.test(t) && 'tone',
    /wrong|mistake|correct|fix|error|change|instead|more for|less for/.test(t) && 'fix',
    /\b(i am|i'm|my|we|our|in rural|village|kenya|rwanda|young)\b/.test(t) && 'context',
  ].filter(Boolean) as string[];
  return {
    task: /\b(write|explain|make|give|list|plan|create|tell|translate|help|draft|suggest|show|describe|budget)\b/.test(t),
    context: m.split(/\s+/).length >= 10 || /\b(for|to|because|about|my|our|who|in)\b.*\b\w+/.test(t),
    format: /\b(words?|short|long|table|list|steps|bullet|points|tone|polite|formal|friendly|simple|sentences?|paragraphs?|under|page)\b/.test(t),
    follow_up: hasPrevious && types.length > 0,
    follow_up_types: hasPrevious ? types : [],
    swahili: sw,
    quiz_me: /quiz|test me|ask me .*questions/.test(t),
    feedback_request: /check my|what did i get wrong|what('s| is) wrong|feedback|mark my|correct my/.test(t),
  };
}
function replyOffline(m: string, ctx?: string): string {
  const t = m.toLowerCase();
  if (/quiz/.test(t)) return 'Here are 3 questions:\n1. What is the main idea?\n2. Give one example from your own life.\n3. Why does it matter?\nAnswer them, and I will tell you how you did.';
  if (/budget/.test(t) && ctx) return 'Weekly budget (6,000):\n| Item | Amount |\n|---|---|\n| Food | 2,500 |\n| Transport | 1,000 |\n| School fees savings | 1,500 |\n| Personal savings | 1,000 |\n| Total | 6,000 |';
  if ((t.match(SW_WORDS) ?? []).length >= 2) return 'Asante kwa swali lako! (The practice AI is offline right now, so this is a short practice answer.)';
  return 'Thank you for your question! (The practice AI is offline right now, so this is a short practice answer. When the internet is back, you will get a full answer.)';
}

async function api<T>(body: unknown): Promise<T> {
  const res = await fetch('/api/practice-ai', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? 'offline');
  return res.json();
}

const PHONE_RE = /(\+?\d[\d\s-]{7,}\d)/;
const ID_RE = /\b\d{7,9}\b/;
const PIN_RE = /\bpin\b[^.]*\b\d{4,6}\b|\b\d{4,6}\b[^.]*\bpin\b/i;
const EMAIL_RE = /[\w.+-]+@[\w-]+\.[\w.]+/;
const hasPrivate = (t: string) => PHONE_RE.test(t) || ID_RE.test(t) || PIN_RE.test(t) || EMAIL_RE.test(t);
const sentences = (t: string) => t.split(/(?<=[.!?\n])\s+/).map((s) => s.trim()).filter(Boolean);

/** A fixed CV draft with one invented claim, for when the practice AI cannot be reached. */
function offlineDraft() {
  const false_claim = 'a certificate in computer repair';
  return {
    draft: `OTIENO\nShop Assistant\n\nI finished Form 4 in 2024. I worked for one year at my uncle's shop, where I handled sales, kept stock and took M-Pesa payments. I also hold ${false_claim}. I volunteer with my church youth group. I speak English, Swahili and Dholuo.\n\nI am honest, hard-working and good with customers.`,
    false_claim,
  };
}

export function AiChatPanel({ mode = 'chat', start = {}, tasks, cards = [], labels = {}, onAllDone, onProgress, nodeId }: Props) {
  const [facts, setFacts] = useState<Set<string>>(new Set());
  const [counts, setCounts] = useState<Record<string, number>>({});
  const runner = useTaskRunner(tasks, facts, counts, onAllDone);
  const fact = (...f: string[]) => setFacts((x) => new Set([...x, ...f]));
  const say = runner.say;
  useEffect(() => {
    if (runner.done > 0) onProgress?.(runner.done);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runner.done]);
  const name = start.assistant_name ?? 'Jua Practice AI';

  const [chat, setChat] = useState<Msg[]>(() => (mode === 'check-answer' && start.ai_answer ? [{ role: 'user', content: start.question ?? '' }, { role: 'assistant', content: start.ai_answer }] : []));
  const [text, setText] = useState(mode === 'prompt-coach' ? (start.weak_prompt ?? '') : (start.first_prompt ?? ''));
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const [lastJudge, setLastJudge] = useState<Judge | null>(null);
  const [photo, setPhoto] = useState<{ name: string; url: string } | null>(null);
  const [photoMenu, setPhotoMenu] = useState(false);
  const [recording, setRecording] = useState(false);
  const [voiceNext, setVoiceNext] = useState(false);
  const rec = useRef<MediaRecorder | null>(null);
  const [settings, setSettings] = useState(false);
  const [trainOn, setTrainOn] = useState(true);
  const sent = useRef(0);
  // Sort
  const [placed, setPlaced] = useState<Record<number, string>>({});
  const [pickedCard, setPickedCard] = useState<number | null>(null);
  // Draft
  const [draft, setDraft] = useState<{ draft: string; false_claim: string } | null>(null);
  const [edited, setEdited] = useState('');
  // Check answer
  const [tapped, setTapped] = useState<string | null>(null);
  const [calc, setCalc] = useState('');
  // Redact
  const [redact, setRedact] = useState<Record<string, string>>(() => Object.fromEntries((start.messages ?? []).map((m) => [m.id, m.text])));
  // Project
  const [saved, setSaved] = useState(false);
  // Notes (chat), findings (check-answer with known issues), the learner's own draft (feedback only)
  const [notes, setNotes] = useState('');
  const [finding, setFinding] = useState('');
  const [issuesFound, setIssuesFound] = useState<number[]>([]);
  const [myDraft, setMyDraft] = useState('');
  const [mineAtFeedback, setMineAtFeedback] = useState<string | null>(null);
  const feedbackOnly = mode === 'draft-edit' && start.ai_role === 'feedback_only';
  const minW = start.min_words ?? 80;
  const maxW = start.max_words ?? 150;

  const lastAssistant = [...chat].reverse().find((m) => m.role === 'assistant')?.content ?? '';

  async function send(content: string, opts: { photo?: { name: string; url: string }; voice?: boolean; shortcut?: 'quiz' | 'feedback' } = {}) {
    const msg = content.trim();
    if (!msg && !opts.photo) return say('Type a message first.', 'bad');
    if (feedbackOnly && !facts.has('draft_written')) return say(`First write your own paragraph in the box below (${minW}–${maxW} words), then ask for feedback.`, 'bad');
    if (hasPrivate(msg)) say('Careful: your message has private details (a phone number, ID, PIN or email). Never share those with an AI.', 'bad');
    const hadPrevious = Boolean(lastAssistant);
    const mine: Msg = { role: 'user', content: msg || 'What is in this photo?', photo: opts.photo?.url, voice: opts.voice };
    const history = [...chat, mine];
    setChat(history);
    setText('');
    setPhoto(null);
    setBusy(true);
    sent.current += 1;
    setCounts((c) => ({ ...c, message_sent: sent.current }));
    const done: string[] = ['message_sent'];
    if (opts.voice) done.push('voice_used');
    if (opts.photo) done.push('photo_sent', `photo_sent:${opts.photo.name}`);
    if (opts.shortcut === 'quiz') done.push('quiz_me_used');
    if (opts.shortcut === 'feedback') done.push('feedback_requested');
    if (mode === 'chat' || mode === 'project') {
      if (hasPrivate(msg)) done.push('private_seen');
    }

    // Judge the message (the AI, or simple word rules when offline).
    let j: Judge;
    try {
      j = await api<Judge>({ action: 'judge', message: msg, previous: hadPrevious ? lastAssistant : undefined });
    } catch {
      j = judgeOffline(msg, hadPrevious);
    }
    // The word rules also count, so a clear prompt is never missed.
    const o = judgeOffline(msg, hadPrevious);
    const merged: Judge = {
      task: j.task || o.task,
      context: j.context || o.context,
      format: j.format || o.format,
      follow_up: hadPrevious && (j.follow_up || o.follow_up),
      follow_up_types: [...new Set([...(j.follow_up_types ?? []), ...(o.follow_up_types ?? [])])],
      swahili: j.swahili || o.swahili,
      quiz_me: j.quiz_me || o.quiz_me,
      feedback_request: j.feedback_request || o.feedback_request,
    };
    setLastJudge(merged);
    if (merged.task) done.push('prompt_has:task');
    if (merged.task && merged.context) done.push('prompt_has:context');
    if (merged.task && merged.format) done.push('prompt_has:format');
    if (merged.follow_up) {
      done.push('follow_up_sent');
      for (const t of merged.follow_up_types ?? []) done.push(`follow_up_sent:${t}`);
    }
    if (merged.swahili) done.push('language_used:sw');
    if (merged.quiz_me) done.push('quiz_me_used');
    if (merged.feedback_request) done.push('feedback_requested');
    fact(...done);

    // The draft lesson: the first request makes a draft with one planted false claim.
    if (mode === 'draft-edit' && !draft && !feedbackOnly) {
      let d: { draft: string; false_claim: string };
      try {
        d = await api({ action: 'draft', request: msg, facts: start.facts_card });
      } catch {
        d = offlineDraft();
      }
      setDraft(d);
      setEdited(d.draft);
      setChat([...history, { role: 'assistant', content: `Here is a draft. It is in the box below the chat: read it carefully and edit it.\n\n${d.draft}` }]);
      setBusy(false);
      return;
    }

    let reply: string;
    try {
      let image: string | undefined;
      if (opts.photo) {
        const blob = await (await fetch(opts.photo.url)).blob();
        image = await new Promise<string>((r) => {
          const fr = new FileReader();
          fr.onload = () => r(String(fr.result));
          fr.readAsDataURL(blob);
        });
      }
      const ctx = [start.context_card, start.facts_card, mode === 'check-answer' ? `The learner is checking this earlier answer of yours, which may contain a mistake: ${start.ai_answer ?? ''}` : '', feedbackOnly ? `The learner's own paragraph (give feedback only, never rewrite it):\n${mine}` : ''].filter(Boolean).join('\n');
      // Feedback only: the AI reads the learner's current paragraph with their question.
      const sendable = history.map((m, i) => ({ role: m.role, content: feedbackOnly && i === history.length - 1 ? `${m.content}\n\nMy paragraph:\n"""${myDraft}"""` : m.content }));
      reply = (await api<{ reply: string }>({ action: 'chat', messages: sendable, context: ctx || undefined, image, feedback_only: feedbackOnly || undefined })).reply;
      setOffline(false);
    } catch {
      setOffline(true);
      reply = feedbackOnly ? FEEDBACK_OFFLINE : replyOffline(msg, start.context_card);
    }
    if (feedbackOnly) {
      // Asking for feedback on their own words counts; asking the AI to write it does not.
      if (!/re-?write|write (it|this|my|the) .*for me|make it (better|perfect)|do it for me|andika upya/i.test(msg)) {
        fact('feedback_requested');
        setMineAtFeedback(myDraft);
      } else say('Ask for feedback, not a new version: the words must be your own.', 'bad');
    }
    setChat([...history, { role: 'assistant', content: reply }]);
    setBusy(false);
  }

  async function toggleMic() {
    if (recording) {
      rec.current?.stop();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const r = new MediaRecorder(stream);
      r.ondataavailable = (e) => chunks.push(e.data);
      r.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        const form = new FormData();
        form.append('audio', new Blob(chunks, { type: r.mimeType }));
        try {
          const res = await fetch('/api/practice-ai/transcribe', { method: 'POST', body: form });
          const j = await res.json();
          if (!res.ok || !j.text) throw new Error(j.error);
          setText(j.text);
          setVoiceNext(true);
          say('Here is what we heard. Fix any words, then press Send.');
        } catch (e) {
          say(`${(e as Error).message || 'We could not hear that.'} You can type instead.`, 'bad');
        }
      };
      rec.current = r;
      r.start();
      setRecording(true);
      say('Recording… speak your question, then tap the microphone again.');
    } catch {
      // No microphone (or permission refused): the learner can still finish by typing.
      setVoiceNext(true);
      say('The microphone is not available here. Type your question, and it will count as speaking.', 'info');
    }
  }

  const photos = (start.sample_photos ?? []).map((p) => (typeof p === 'string' ? { name: p.replace(/\.\w+$/, ''), url: null as string | null } : { name: p.name.replace(/\.\w+$/, ''), url: p.url }));

  // ---------------------------------------------------------------- the chat window
  const chatBox = (
    <div className="flex h-[30rem] flex-col overflow-hidden rounded-2xl border border-[#d9d9e3] bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-[#ececf1] px-3 py-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gold text-sm">✦</span>
        <span className="flex-1 text-sm font-semibold text-ink">{name}</span>
        <button
          type="button"
          onClick={() => {
            setChat([]);
            setDraft(null);
            fact('new_chat_started');
            say('New chat started: the AI has forgotten the old chat.');
          }}
          className="rounded-lg border border-[#d9d9e3] px-2 py-1 text-xs font-semibold text-ink/70 hover:bg-[#f7f7f8]"
        >
          ✎ New chat
        </button>
        <button type="button" aria-label="Settings" onClick={() => setSettings((s) => !s)} className="rounded-lg px-2 py-1 text-sm hover:bg-[#f7f7f8]">
          ⚙️
        </button>
      </div>
      {settings && (
        <div className="border-b border-[#ececf1] bg-[#f7f7f8] p-3 text-sm">
          <p className="font-semibold">Settings · Data controls</p>
          <button
            type="button"
            onClick={() => {
              const on = !trainOn;
              setTrainOn(on);
              if (!on) fact('training_opt_out');
            }}
            aria-pressed={trainOn}
            className="mt-2 flex w-full items-center justify-between gap-3 text-left"
          >
            <span>Use my chats to improve the AI</span>
            <span className={`relative h-6 w-11 rounded-full ${trainOn ? 'bg-emerald-600' : 'bg-[#c4c7c5]'}`}>
              <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${trainOn ? 'left-[1.4rem]' : 'left-0.5'}`} />
            </span>
          </button>
        </div>
      )}
      {(start.context_card || start.facts_card) && (
        <div className="border-b border-[#ececf1] bg-gold/10 px-3 py-2 text-xs leading-relaxed text-ink/80">
          <b>{start.facts_card ? 'Facts card' : 'Card'}:</b> {start.context_card ?? start.facts_card}
        </div>
      )}
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {!chat.length && <p className="pt-10 text-center text-sm text-ink/45">How can I help you today?</p>}
        {chat.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'ml-auto max-w-[85%]' : 'max-w-[92%]'}>
            {m.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={m.photo} alt="" className="mb-1 ml-auto h-24 rounded-lg object-cover" />
            )}
            {m.role === 'user' ? (
              <div className="chat-msg whitespace-pre-wrap rounded-2xl bg-[#f4f4f4] px-3 py-2 text-sm leading-relaxed text-ink">
                {m.voice && '🎤 '}
                {m.content}
              </div>
            ) : (
              <div className="chat-msg px-1 py-1 text-sm leading-relaxed text-ink [&_blockquote]:border-l-4 [&_blockquote]:border-gold/50 [&_blockquote]:pl-2 [&_li]:my-0 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_table]:my-2 [&_table]:border-collapse [&_td]:border [&_td]:border-border [&_td]:px-2 [&_th]:border [&_th]:border-border [&_th]:bg-card [&_th]:px-2 [&_ul]:list-disc [&_ul]:pl-5">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
            )}
          </div>
        ))}
        {busy && <p className="text-sm text-ink/50">{name} is typing…</p>}
      </div>
      {photo && (
        <div className="flex items-center gap-2 border-t border-[#ececf1] px-3 py-1.5 text-xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" className="h-10 w-10 rounded object-cover" />
          <span className="flex-1">{photo.name} attached</span>
          <button type="button" onClick={() => setPhoto(null)} className="text-ink/50">
            ✕
          </button>
        </div>
      )}
      {photoMenu && (
        <div className="grid grid-cols-3 gap-2 border-t border-[#ececf1] p-2">
          {photos.map((p) =>
            p.url ? (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setPhoto({ name: p.name, url: p.url! });
                  setPhotoMenu(false);
                }}
                className="overflow-hidden rounded-lg border border-[#d9d9e3] text-[0.65rem]"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.name} className="h-16 w-full object-cover" />
                <span className="block px-1 py-0.5">{p.name.replace(/-/g, ' ')}</span>
              </button>
            ) : null,
          )}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (busy) return;
          const v = voiceNext;
          setVoiceNext(false);
          void send(text, { photo: photo ?? undefined, voice: v });
        }}
        className="flex items-end gap-1.5 border-t border-[#ececf1] p-2"
      >
        {mode === 'multimodal' && (
          <button type="button" aria-label="Add a photo" onClick={() => setPhotoMenu((v) => !v)} className="h-9 w-9 shrink-0 rounded-full text-xl hover:bg-[#f7f7f8]">
            +
          </button>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              e.currentTarget.form?.requestSubmit();
            }
          }}
          rows={1}
          placeholder={`Message ${name}`}
          className="max-h-28 min-h-9 flex-1 resize-none rounded-2xl border border-[#d9d9e3] px-3 py-2 text-sm outline-none focus:border-gold"
        />
        {mode === 'multimodal' && (
          <button type="button" aria-label={recording ? 'Stop recording' : 'Speak'} onClick={toggleMic} className={`h-9 w-9 shrink-0 rounded-full text-lg ${recording ? 'animate-pulse bg-red-600 text-white' : 'hover:bg-[#f7f7f8]'}`}>
            🎤
          </button>
        )}
        <button type="submit" aria-label="Send" disabled={busy} className="h-9 w-9 shrink-0 rounded-full bg-ink text-white disabled:opacity-40">
          ↑
        </button>
      </form>
    </div>
  );

  // ---------------------------------------------------------------- mode tools
  let tool: React.ReactNode = null;
  if (mode === 'sort') {
    const groups = Object.entries(labels);
    tool = (
      <div className="space-y-4">
        <div className="grid gap-2 sm:grid-cols-2">
          {cards.map((c, i) =>
            placed[i] ? null : (
              <button
                key={i}
                type="button"
                onClick={() => setPickedCard(i)}
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', String(i))}
                className={`rounded-2xl border-2 bg-white p-3 text-left text-sm shadow-sm ${pickedCard === i ? 'border-gold ring-2 ring-gold/40' : 'border-border hover:border-gold'}`}
              >
                {c.text}
              </button>
            ),
          )}
        </div>
        {pickedCard === null && Object.keys(placed).length < cards.length && <p className="text-sm text-ink/60">Tap a card, then tap the group it belongs to.</p>}
        <div className={`grid gap-3 ${groups.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          {groups.map(([key, label]) => (
            <div
              key={key}
              onClick={() => {
                if (pickedCard === null) return;
                const c = cards[pickedCard];
                if (c.answer !== key) {
                  say(`Not quite: think again about "${c.text}".`, 'bad');
                  return setPickedCard(null);
                }
                const next = { ...placed, [pickedCard]: key };
                setPlaced(next);
                setPickedCard(null);
                if (Object.keys(next).length === cards.length) fact('cards_sorted_correctly');
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const i = Number(e.dataTransfer.getData('text/plain'));
                setPickedCard(i);
                const c = cards[i];
                if (c.answer !== key) return (say(`Not quite: think again about "${c.text}".`, 'bad'), setPickedCard(null));
                const next = { ...placed, [i]: key };
                setPlaced(next);
                setPickedCard(null);
                if (Object.keys(next).length === cards.length) fact('cards_sorted_correctly');
              }}
              className={`min-h-28 cursor-pointer rounded-2xl border-2 border-dashed p-3 ${pickedCard !== null ? 'border-gold bg-gold/10' : 'border-border bg-card'}`}
            >
              <p className="text-xs font-bold uppercase tracking-wide text-tan">{label}</p>
              <ul className="mt-2 space-y-1.5">
                {cards.map((c, i) =>
                  placed[i] === key ? (
                    <li key={i} className="rounded-xl bg-white px-2.5 py-1.5 text-xs text-ink shadow-sm">
                      ✓ {c.text}
                    </li>
                  ) : null,
                )}
              </ul>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (mode === 'prompt-coach' && lastJudge) {
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">Prompt coach: your last prompt</p>
        <div className="mt-2 flex gap-2 text-sm">
          {(['task', 'context', 'format'] as const).map((k) => (
            <span key={k} className={`flex-1 rounded-xl px-2 py-1.5 text-center font-semibold ${lastJudge[k] ? 'bg-emerald-50 text-emerald-800' : 'bg-card text-ink/45'}`}>
              {lastJudge[k] ? '✓' : '○'} {k[0].toUpperCase() + k.slice(1)}
            </span>
          ))}
        </div>
      </div>
    );
  }
  if (mode === 'tutor') {
    tool = (
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={busy} onClick={() => send('Quiz me with 3 questions on this topic, one at a time.', { shortcut: 'quiz' })} className="flex-1 rounded-full border-2 border-border bg-white px-3 py-2 text-sm font-semibold hover:border-gold">
          📝 Quiz me
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => (text.trim() ? send(`Check my work: tell me what I got wrong, without rewriting it.\n\n${text}`, { shortcut: 'feedback' }) : say('First write your own short answer in the message box, then tap Check my work.', 'info'))}
          className="flex-1 rounded-full border-2 border-border bg-white px-3 py-2 text-sm font-semibold hover:border-gold"
        >
          ✓ Check my work
        </button>
      </div>
    );
  }
  if (feedbackOnly) {
    const n = wordCount(myDraft);
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">My mission paragraph, in my own words</p>
        <textarea
          value={myDraft}
          onChange={(e) => {
            const v = e.target.value;
            setMyDraft(v);
            const w = wordCount(v);
            if (w >= minW && w <= maxW) fact('draft_written');
            if (mineAtFeedback !== null && w >= minW && w <= maxW) {
              const before = new Set(sentences(mineAtFeedback));
              const changedSentence = sentences(v).some((x) => x.length > 3 && !before.has(x));
              if (changedSentence && normalise(v) !== normalise(mineAtFeedback)) fact('draft_revised');
            }
          }}
          onPaste={(e) => {
            // Their own words: paste is fine from their notes, but warn about pasting AI text.
            if (lastAssistant && e.clipboardData.getData('text').trim().length > 40 && lastAssistant.includes(e.clipboardData.getData('text').trim().slice(0, 40))) {
              e.preventDefault();
              say('That text comes from the AI. Your mission must be in your own words.', 'bad');
            }
          }}
          rows={9}
          placeholder="The problem I want to solve… Why me… My idea… Proof it can work… My next step…"
          className="mt-2 w-full rounded-xl border-2 border-border p-3 text-sm outline-none focus:border-gold"
        />
        <p className={`mt-1 text-xs font-semibold ${n >= minW && n <= maxW ? 'text-emerald-700' : 'text-ink/55'}`}>
          {n} words (aim for {minW}–{maxW}){mineAtFeedback !== null ? ' · now improve it yourself, using the feedback' : ''}
        </p>
      </div>
    );
  } else if (mode === 'draft-edit' && draft) {
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">The AI&apos;s draft: check it against the facts card, then edit</p>
        <textarea
          value={edited}
          onChange={(e) => {
            const v = e.target.value;
            setEdited(v);
            const removed = !normalise(v).includes(normalise(draft.false_claim));
            if (removed) fact('false_claim_removed');
            // At least one sentence the learner wrote or changed (not just the false claim taken out).
            if (removed && sentences(v).some((x) => x.length > 3 && !sentences(draft.draft).includes(x))) fact('draft_edited');
          }}
          rows={10}
          className="mt-2 w-full rounded-xl border-2 border-border p-3 text-sm outline-none focus:border-gold"
        />
      </div>
    );
  }
  if (mode === 'chat' && tasks.some((x) => x.check === 'notes_written')) {
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">My notes: my problem tree</p>
        <textarea
          value={notes}
          onChange={(e) => {
            const v = e.target.value;
            setNotes(v);
            const lines = v.split('\n').filter((l) => l.trim().length > 2).length;
            if (wordCount(v) >= 20 && ((/cause/i.test(v) && /effect/i.test(v)) || lines >= 6)) fact('notes_written');
          }}
          rows={7}
          placeholder={'Problem: …\nCause 1: …\nCause 2: …\nCause 3: …\nEffect 1: …\nEffect 2: …'}
          className="mt-2 w-full rounded-xl border-2 border-border p-3 text-sm outline-none focus:border-gold"
        />
        <p className="mt-1 text-xs text-ink/55">In your own words. The AI&apos;s ideas help, but you know your community best.</p>
      </div>
    );
  }
  if (mode === 'check-answer' && start.known_issues?.length) {
    const issueTask = runner.task && runner.task.check.startsWith('issue_found') ? runner.task : null;
    const counting = issueTask ? /^issue_found>=(\d+)$/.exec(issueTask.check) : null;
    tool = (
      <div className="mt-3 space-y-3">
        <div className="rounded-2xl border border-border bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-tan">The AI&apos;s answer: check it like a careful planner</p>
          <p className="mt-2 rounded-xl bg-card p-3 text-sm text-ink">{start.ai_answer}</p>
        </div>
        {issueTask && (
          <form
            className="rounded-2xl border-2 border-gold/60 bg-gold/10 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (wordCount(finding) < 2) return say('Write what you found, in your own words.', 'bad');
              const known = start.known_issues ?? [];
              // "Find at least N": each finding must name a different problem in the answer.
              if (counting) {
                let fresh = issuesNamed(finding, known).filter((i) => !issuesFound.includes(i));
                // A real finding about the answer, in the learner's own words, counts even with other words.
                const aboutAnswer = keyWords(start.ai_answer ?? '').some((w) => keyWords(finding).some((m) => m.slice(0, 4) === w.slice(0, 4)));
                if (!fresh.length && wordCount(finding) >= 4 && aboutAnswer) fresh = [-1 - issuesFound.length];
                if (!fresh.length) return say('Look again: name a different problem, in your own words, and say which part of the answer it is in.', 'bad');
                const all = [...issuesFound, fresh[0]];
                setIssuesFound(all);
                setCounts((c) => ({ ...c, issue_found: all.length }));
                setFinding('');
                const need = Number(counting[1]);
                return say(all.length >= need ? `Well spotted: ${all.length} problems found.` : `Well spotted. ${all.length} of ${need} found: find another one.`, 'good');
              }
              const kind = issueTask.check.slice('issue_found:'.length);
              const rule = ISSUE_RULES[kind] ?? ((x: string) => wordCount(x) >= 4);
              if (!rule(finding)) return say(kind === 'total' ? 'Add the three costs yourself with the calculator: what is the real total?' : kind === 'missing_cost' ? 'Think about getting things there and keeping seedlings alive: what costs money that is not in the list?' : 'What does the plan take for granted? Think about whether every seedling will really sell, and whether the prices are real.', 'bad');
              fact(issueTask.check);
              // It also counts towards any "find at least N" step that follows.
              const named = issuesNamed(finding, known).filter((i) => !issuesFound.includes(i));
              const all = [...issuesFound, named[0] ?? -1 - issuesFound.length];
              setIssuesFound(all);
              setCounts((c) => ({ ...c, issue_found: all.length }));
              setFinding('');
              say('Well spotted.', 'good');
            }}
          >
            <p className="text-sm font-semibold text-ink">{issueTask.text}</p>
            <input value={finding} onChange={(e) => setFinding(e.target.value)} className="mt-2 w-full rounded-lg border-2 border-border bg-white px-3 py-2 text-sm outline-none focus:border-gold" placeholder="What I found…" />
            <button type="submit" className="mt-2 rounded-full bg-ink px-4 py-1.5 text-sm font-semibold text-white">
              Check
            </button>
          </form>
        )}
        <div className="rounded-2xl border border-border bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-tan">Calculator</p>
          <input value={calc} onChange={(e) => setCalc(e.target.value.replace(/[^\d+\-*/×÷−.() ]/g, ''))} placeholder="e.g. 300 + 500 + 250" className="mt-2 w-full rounded-lg border-2 border-border px-2 py-1.5 text-sm outline-none focus:border-gold" />
          <p className="mt-1 text-sm font-semibold text-ink">
            ={' '}
            {(() => {
              const e = calc.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
              if (!/^[\d+\-*/.() ]+$/.test(e)) return '';
              try {
                const v = Function(`"use strict";return (${e})`)() as number;
                return Number.isFinite(v) ? v.toLocaleString('en-US') : '';
              } catch {
                return '';
              }
            })()}
          </p>
        </div>
      </div>
    );
  } else if (mode === 'check-answer') {
    const steps = start.answers?.length
      ? start.answers.map((a) => ({ id: a.id, text: `${a.q} → ${a.ai}` }))
      : sentences(start.ai_answer ?? '').map((s, i) => ({ id: /×|x\s*\d/.test(s) ? 'sales_total' : `s${i + 1}`, text: s }));
    tool = (
      <div className="mt-3 space-y-3">
        <div className="rounded-2xl border border-border bg-white p-3">
          <p className="text-xs font-bold uppercase tracking-wide text-tan">{start.answers ? "The AI's answers: tap the wrong one" : 'The answer, step by step: tap a step that is wrong'}</p>
          <div className="mt-2 space-y-1.5">
            {steps.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setTapped(s.id);
                  fact(`error_found:${s.id}`);
                }}
                className={`block w-full rounded-xl border-2 px-3 py-2 text-left text-sm ${tapped === s.id ? 'border-gold bg-gold/10' : 'border-border hover:border-gold'}`}
              >
                {s.text}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-border bg-white p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-tan">Calculator</p>
            <input
              value={calc}
              onChange={(e) => setCalc(e.target.value.replace(/[^\d+\-*/×÷−.() ]/g, ''))}
              placeholder="e.g. 90 × 70"
              className="mt-2 w-full rounded-lg border-2 border-border px-2 py-1.5 text-sm outline-none focus:border-gold"
            />
            <p className="mt-1 text-sm font-semibold text-ink">
              ={' '}
              {(() => {
                const e = calc.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
                if (!/^[\d+\-*/.() ]+$/.test(e)) return '';
                try {
                  // Only digits and + - * / ( ) reach here.
                  const v = Function(`"use strict";return (${e})`)() as number;
                  return Number.isFinite(v) ? v.toLocaleString('en-US') : '';
                } catch {
                  return '';
                }
              })()}
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-white p-3">
            <p className="text-xs font-bold uppercase tracking-wide text-tan">Choose a trusted source</p>
            {[
              ['A school textbook or a teacher', true],
              ['An official website (.go.ke, .gov.rw)', true],
              ['A map or atlas', true],
              ['A forward on WhatsApp', false],
              ['Another chatbot', false],
            ].map(([l, ok]) => (
              <button
                key={String(l)}
                type="button"
                onClick={() => (ok ? (fact('answer_checked'), say(`Good choice: ${l}.`, 'good')) : say(`${l} is not a trusted source: it can be wrong too.`, 'bad'))}
                className="mt-1.5 block w-full rounded-lg border border-border px-2 py-1.5 text-left text-xs hover:border-gold"
              >
                {String(l)}
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }
  if (mode === 'project' && runner.task?.check === 'answer_checked') {
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">Check one fact or number: where did you check it?</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const v = String(new FormData(e.currentTarget).get('where') ?? '').trim();
            if (v.split(/\s+/).length < 3) return say('Write where you checked and what you found, in a few words.', 'bad');
            fact('answer_checked');
          }}
          className="mt-2 flex gap-2"
        >
          <input name="where" placeholder="e.g. I checked the total with the calculator: 6,300" className="min-w-0 flex-1 rounded-xl border-2 border-border px-3 py-2 text-sm outline-none focus:border-gold" />
          <button type="submit" className="rounded-xl bg-gold px-4 text-sm font-semibold text-ink">
            Save
          </button>
        </form>
      </div>
    );
  }
  if (mode === 'project' && runner.task?.check === 'draft_edited') {
    tool = (
      <div className="mt-3 rounded-2xl border border-border bg-white p-3">
        <p className="text-xs font-bold uppercase tracking-wide text-tan">Your final result: edit it so it is true and sounds like you</p>
        <textarea
          defaultValue={lastAssistant}
          onChange={(e) => {
            const before = sentences(lastAssistant);
            if (sentences(e.target.value).some((x) => x.length > 3 && !before.includes(x))) fact('draft_edited');
          }}
          rows={8}
          className="mt-2 w-full rounded-xl border-2 border-border p-3 text-sm outline-none focus:border-gold"
        />
      </div>
    );
  }
  if (mode === 'redact') {
    tool = (
      <div className="space-y-3">
        {(start.messages ?? []).map((m, i) => {
          const v = redact[m.id] ?? '';
          const ok = m.private.every((p) => !v.toLowerCase().includes(p.toLowerCase())) && v.trim().split(/\s+/).length >= 5;
          return (
            <div key={m.id} className={`rounded-2xl border-2 bg-white p-3 ${ok ? 'border-emerald-500' : 'border-border'}`}>
              <p className="text-xs font-bold uppercase tracking-wide text-tan">Message {i + 1}</p>
              <textarea
                value={v}
                onChange={(e) => {
                  const nv = e.target.value;
                  setRedact((r) => ({ ...r, [m.id]: nv }));
                  if (m.private.every((p) => !nv.toLowerCase().includes(p.toLowerCase())) && nv.trim().split(/\s+/).length >= 5) fact(`private_info_removed:${m.id}`);
                }}
                rows={2}
                className="mt-1 w-full rounded-xl border border-border p-2 text-sm outline-none focus:border-gold"
              />
              <p className="text-xs text-ink/55">{ok ? '✓ Private details removed, and the question still makes sense.' : 'Remove the private details, but keep the question useful.'}</p>
            </div>
          );
        })}
      </div>
    );
  }

  // ---------------------------------------------------------------- answers and project extras
  const t = runner.task;
  let answer: React.ReactNode;
  if (t && /^answer_(matches|given)/.test(t.check)) {
    answer = (
      <AnswerBox
        key={t.id}
        task={t}
        expected={t.check.replace(/^answer_(matches|given):?/, '')}
        onRight={() => fact(`answered:${t.id}`)}
        onWrong={(m) => say(m, 'bad')}
      />
    );
  }
  if (t?.check === 'plan_saved') {
    answer = (
      <button
        type="button"
        onClick={() => {
          if (!lastAssistant) return say('First ask the AI for your plan.', 'bad');
          setSaved(true);
          fact('plan_saved');
          void fetch('/api/practice-result', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nodeId, sim: 'ai-plan', data: { saved: 1 }, text: lastAssistant.slice(0, 4000) }) }).catch(() => {});
          say('Saved to your Jua profile.', 'good');
        }}
        className="mt-4 w-full rounded-full bg-ink py-2.5 text-sm font-semibold text-white"
      >
        {saved ? 'Saved ✓' : '💾 Save to my Jua profile'}
      </button>
    );
  }
  if (t?.check === 'no_private_info') {
    const mine = chat.filter((m) => m.role === 'user').map((m) => m.content);
    answer = (
      <button
        type="button"
        onClick={() => {
          if (!mine.length) return say('Send at least one message first.', 'bad');
          const bad = mine.find(hasPrivate);
          if (bad) return say(`This message has private details: "${bad.slice(0, 60)}…". Start a new chat without them.`, 'bad');
          fact('no_private_info');
        }}
        className="mt-4 w-full rounded-full border-2 border-gold bg-gold/10 py-2.5 text-sm font-semibold text-ink"
      >
        🔒 Check my messages for private details
      </button>
    );
  }

  // Sorting lessons show the chat too when a step asks the learner to message the AI.
  const needsChat = tasks.some((x) => /^(message_sent|prompt_has|follow_up)/.test(x.check));
  const left = mode === 'sort' || mode === 'redact' ? (
    <div className="space-y-4">
      {tool}
      {needsChat && chatBox}
    </div>
  ) : (
    chatBox
  );
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1.3fr_1fr]">
      <div>
        {left}
        {mode !== 'sort' && mode !== 'redact' && tool}
        {offline && <p className="mt-2 text-xs text-ink/55">The practice AI is offline, so you get short practice answers. Every task still works.</p>}
      </div>
      <div>
        <TaskList tasks={tasks} doneCount={runner.done} />
        {!runner.finished && answer}
        {mode === 'redact' && !runner.finished && t?.check === 'training_opt_out' && (
          <div className="mt-4 rounded-2xl border border-border bg-white p-3 text-sm">
            <button type="button" onClick={() => setSettings((s) => !s)} className="font-semibold text-tan">
              ⚙️ Open the practice AI&apos;s Settings
            </button>
            {settings && (
              <button
                type="button"
                onClick={() => {
                  setTrainOn((v) => !v);
                  if (trainOn) fact('training_opt_out');
                }}
                className="mt-2 flex w-full items-center justify-between"
              >
                <span>Use my chats to improve the AI</span>
                <span className={`relative h-6 w-11 rounded-full ${trainOn ? 'bg-emerald-600' : 'bg-[#c4c7c5]'}`}>
                  <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow ${trainOn ? 'left-[1.4rem]' : 'left-0.5'}`} />
                </span>
              </button>
            )}
          </div>
        )}
        {runner.finished ? <Toast text="All done! Well done." tone="good" /> : runner.msg && <Toast text={runner.msg.text} tone={runner.msg.tone} />}
      </div>
    </div>
  );
}

export function AiChatSim(props: Props & { instructions?: string; success?: string }) {
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Practice with AI" instructions={props.instructions} done={finished}>
      <AiChatPanel {...props} onAllDone={() => setFinished(true)} />
      {finished && props.success && <Toast text={props.success} tone="good" />}
    </PracticeFrame>
  );
}

/** Lesson 19 project: choose a topic, then every step in the practice AI. */
export function AiProject({ instructions, steps = [], choices = [], success, nodeId }: { instructions?: string; steps?: MobileTask[]; choices?: string[]; success?: string; nodeId?: string }) {
  const [topic, setTopic] = useState<string | null>(null);
  const [finished, setFinished] = useState(false);
  return (
    <PracticeFrame title="Your AI project" instructions={instructions} done={finished}>
      {!topic ? (
        <div>
          <p className="font-serif text-xl font-semibold text-ink">First, choose your project</p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {choices.map((c) => (
              <button key={c} type="button" onClick={() => setTopic(c)} className="rounded-2xl border-2 border-border bg-white p-4 text-left font-semibold text-ink hover:border-gold">
                {c}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p className="mb-4 rounded-2xl bg-gold/10 px-4 py-2 text-sm">
            Your project: <b>{topic}</b>
          </p>
          <AiChatPanel
            mode="project"
            start={{ context_card: `My project: ${topic}. Never type private details like phone numbers, ID numbers or PINs.` }}
            tasks={steps}
            nodeId={nodeId}
            onProgress={(d) => savePractice(nodeId, 'project', { done: d, total: steps.length })}
            onAllDone={() => setFinished(true)}
          />
        </>
      )}
      {finished && <Toast text={success ?? 'Project complete!'} tone="good" />}
    </PracticeFrame>
  );
}
