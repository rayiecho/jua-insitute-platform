import type { voice } from '@livekit/agents';
import { onCloudflare, supabase } from './supabase.js';

const DEBOUNCE_MS = 1750; // Section 7 — start at ~1.5–2s, tune from real usage
const REALTIME_TABLE = 'student_assignments_progress';
const POLL_MS = 2500; // on Cloudflare there is no realtime feed: check the learner's latest save instead

// Section 4.1 — Shared Focus. Injects the learner's live code/design/draft state
// into the LLM prompt, but only on a debounced pause-in-typing or when the
// learner starts speaking — never on every keystroke.
export class StateInjector {
  private latestState: string | null = null;
  private debounceTimer: ReturnType<typeof setTimeout> | null = null;
  private channel: ReturnType<typeof supabase.channel> | null = null;
  private poll: ReturnType<typeof setInterval> | null = null;
  private lastSeen: string | null = null;

  constructor(
    private readonly session: voice.AgentSession,
    private readonly learnerId: string,
  ) {
    if (onCloudflare) {
      void this.check(true);
      this.poll = setInterval(() => void this.check(false), POLL_MS);
      return;
    }
    this.channel = supabase
      .channel(`state-injection:${this.learnerId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: REALTIME_TABLE, filter: `user_id=eq.${this.learnerId}` },
        (payload) => this.onStateChange(payload.new.current_code_state as string | null),
      )
      .subscribe();
  }

  /** The learner's most recent save; a newer one than last time is a change (the first look only notes it). */
  private async check(first: boolean) {
    const { data } = await supabase
      .from(REALTIME_TABLE)
      .select('current_code_state, updated_at')
      .eq('user_id', this.learnerId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    const at = (data?.updated_at as string | undefined) ?? null;
    if (!at || at === this.lastSeen) return;
    const changed = this.lastSeen !== null || !first;
    this.lastSeen = at;
    if (changed) this.onStateChange((data?.current_code_state as string | null) ?? null);
  }

  private onStateChange(newState: string | null) {
    this.latestState = newState;
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => this.flush(), DEBOUNCE_MS);
  }

  /** Called from the VAD "user started speaking" event — flush immediately, skip the debounce wait. */
  flushOnSpeechStart() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.flush();
  }

  private flush() {
    this.debounceTimer = null;
    if (this.latestState === null) return;
    const state = this.latestState;
    this.latestState = null;
    void this.inject(state);
  }

  // `session.chatCtx` returns a disposable *copy* (see AgentSession.get
  // chatCtx in @livekit/agents) — mutating it is a silent no-op that never
  // reaches the LLM. The only path that actually feeds the next turn is
  // `Agent.updateChatCtx()` on the currently running agent.
  private async inject(state: string) {
    const agent = this.session.currentAgent;
    const ctx = agent.chatCtx.copy();
    ctx.addMessage({
      role: 'system',
      content: `[Current Student State: ${state}]`,
    });
    await agent.updateChatCtx(ctx);
  }

  dispose() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    if (this.poll) clearInterval(this.poll);
    if (this.channel) void supabase.removeChannel(this.channel);
  }
}
