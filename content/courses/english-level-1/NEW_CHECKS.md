# English Level 1: new simulators and checks

English is for **online learners**, so every activity must work on a phone with weak data. Every name, price and email address is an example (@example.com).

## Shared rules
- **Audio:** every `audio_text` is turned into audio once with text-to-speech, using a clear, slightly slow East African English voice, and cached. Learners can replay audio (3 times unless the lesson says otherwise).
- **"(same audio)"** in an item means: reuse the previous item's audio. The audio is not played again automatically.
- **Glossary** now has three languages: `en`, `rw` (Kinyarwanda) and `sw` (Swahili). Show the learner's language first: Kinyarwanda for Rwanda, Swahili for Kenya.
- **Country:** Q1 of the starting test sets the country. Use francs and Rwandan places for Rwanda, shillings and Kenyan places for Kenya. Some scripts show both, e.g. "4,000 francs. (Kenya: 800 shillings.)"; show only the learner's version.
- **Placement test:** results can send a learner to Level 2, 3 or 4. Those levels are not written yet, so show "Level X is coming soon" and offer Level 1 Weeks 5 and 6 as practice.

## New simulators
| Simulator | Modes | What it does |
|---|---|---|
| **listen-sim** | dialogue, numbers, clock, pick-picture, map, follow-map, can-cant, call, placement, checkup | Plays audio, then the learner chooses an option, sets a clock, taps a person, or taps or moves on a simple map |
| **speak-sim** | (default) phrases, free, dialogue | Records speech, then runs speech-to-text. **Phrases:** the transcript is compared with the target (loose match, ignore case and punctuation, at least 70% word match). **Dialogue:** the AI tutor plays the `script` lines in order and replies naturally. If the microphone or recognition fails, the learner may type instead |
| **sentence-builder** | (default) order, fill | **Order:** drag word tiles into a sentence. **Fill:** choose a word for the gap |
| **word-match** | (default) pairs, family-tree | Match left items to right items, or drag labels onto a family-tree picture |
| **dictation** | (default) | Play audio, the learner types. Compare ignoring case and spaces; for emails, compare exactly but in lower case |
| **writing-box** | (default) placement | A text box with word limits. The AI tutor gives feedback (praise first, then one or two corrections). In **placement** mode it gives a level from 1 to 4 |
| **email-sim** | write | The existing Jua email simulator (from IT Fundamentals), with tutor feedback after sending |

## Checks
| Check | Passes when |
|---|---|
| listening_correct>=N | N items answered correctly |
| listening_answered | all placement listening items answered (any result; the level is stored) |
| map_correct | exactly the `answer` places are tapped |
| phrases_spoken>=N | N phrases recognised (or typed, if fallback) |
| recording_made:3_sentences / :60s | a recording of at least 3 sentences / about 45–75 seconds |
| recording_covers:<topics> | the tutor model finds each listed topic in the transcript |
| dialogue_completed | the learner replied to every `script` line with a relevant answer |
| phrase_used:<a\|b> | any learner turn or email contains one of the phrases (case-insensitive) |
| sentences_correct>=N | N sentence-builder items correct |
| pairs_matched | all pairs or labels correct |
| dictation_correct>=N | N dictation items correct |
| writing_checked | text within word limits submitted, and feedback shown |
| writing_scored | placement writing submitted and given a level |
| email_has:<parts> | the tutor model finds each part (subject, greeting, closing) |
| email_sent | email sent in the simulator |

## Results
- **Placement results** use a new `type: placement` with a `rule`. Store `placement_level`.
- **Level 1 check-up results** add a `certificate` rule. When it's met, set `level1_complete` and unlock Level 2.
