# AI for everyday life: new simulator and checks

This course needs **one new simulator**, `ai-chat-sim`. It also reuses `project`. Every name, number and amount is an example.

## ai-chat-sim
A practice chat box that looks like a normal AI assistant (message box, Send arrow, New chat, 🎤 microphone, + for photos, Settings).

- **Engine:** Jua's own AI tutor model, behind a safety system prompt:
  - short, simple English (or Swahili when asked);
  - no medical doses or diagnoses, no legal or financial instructions;
  - it never asks for personal data.
- **Offline fallback:** if there's no internet, use scripted answers for each lesson's tasks so learners can still finish.
- **Stored chats:** practice chats are kept only for the learner's progress and are never used for anything else.

### Modes
| Mode | What the learner sees |
|---|---|
| chat | Free chat. An optional `context_card` or `first_prompt` is shown above the box |
| sort | Cards to drag into 2–3 labelled groups (`cards`, `labels`) |
| prompt-coach | Chat plus a coach panel showing ✓ Task / ✓ Context / ✓ Format for the last prompt |
| multimodal | Chat with microphone (speech-to-text) and photo upload. `sample_photos` are Jua illustrations stored with the lesson |
| tutor | Chat with "Quiz me" and "Check my work" shortcut buttons |
| draft-edit | The AI writes a draft from `facts_card`, then the learner edits it in a text area. The draft **deliberately includes one false claim** that isn't on the card |
| check-answer | Shows a fixed `ai_answer` (or a list of `answers`) split into steps or lines the learner can tap. Includes a calculator and a "Choose a trusted source" picker |
| redact | Each message has private parts. The learner edits the text until the private strings are gone and the question still makes sense |

### Checks
| Check | Passes when |
|---|---|
| message_sent / message_sent>=N | the learner has sent N messages (default 1) |
| new_chat_started | New chat tapped |
| prompt_has:task / context / format | the tutor model judges that the learner's latest prompt contains that part |
| follow_up_sent[:type] | a later message in the same chat asks to change the answer; the optional type is shorter, simpler, example, format, tone, fix or context (judged by the tutor model) |
| language_used:sw | a learner message is mostly Swahili |
| voice_used | a message was sent with the microphone |
| photo_sent:<name> | that sample photo (or any photo, if no name) was attached and sent |
| quiz_me_used / feedback_requested | the tutor-mode shortcut was used, or an equivalent request was typed |
| cards_sorted_correctly | every card is in its `answer` group |
| error_found:<id> | the learner tapped the step or answer with that id (`sales_total` = the 90 × 70 line in lesson 12) |
| false_claim_removed | the planted false claim no longer appears in the edited draft |
| draft_edited | the final text differs from the AI draft by at least one changed sentence |
| answer_checked | a trusted source was chosen in the picker, or the learner typed where they checked |
| private_info_removed:<id> | none of that message's `private` strings remain, and the message is still ≥5 words |
| no_private_info | (project) no learner message contains a phone number, ID-like number, PIN-like 4–6 digit number with the word PIN, or email |
| training_opt_out | the "Use my chats to improve the AI" toggle is off |
| plan_saved | the learner tapped "Save to my Jua profile" |
| answer_matches:<value> | the typed or chosen answer equals the value, ignoring commas, spaces and case. `strong`, `explain`, `yes`/`no` refer to choice buttons the sim shows |
| answer_given | any answer typed or chosen |

## project (lesson 19)
New field `choices`: the learner first picks one project topic, which is stored as `project_choice`. Every step uses `ai-chat-sim` in chat mode with the checks above.
