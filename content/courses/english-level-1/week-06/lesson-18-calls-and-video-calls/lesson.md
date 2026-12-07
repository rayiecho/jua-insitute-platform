---
id: "en1-w06-l18"
course: "english-level-1"
week: 6
order: 18
title: "Phone and video calls"
goal: "You will start and end a call, ask people to repeat or slow down, and handle problems on video calls."
duration_min: 15
status: "draft"
glossary:
  - en: "call"
    rw: "guhamagara"
    sw: "piga simu"
  - en: "repeat"
    rw: "gusubiramo"
    sw: "rudia"
  - en: "slowly"
    rw: "buhoro"
    sw: "polepole"
  - en: "hear"
    rw: "kumva"
    sw: "sikia"
  - en: "mute"
    rw: "gucecekesha"
    sw: "zima sauti"
---

:::video
script: video-script.md
:::

:::text
**Starting a call:**

- **Hello, this is** Aline. (Not "I am Aline speaking" or "It's me".)
- **Can I speak to** Mr Habimana, please?
- **Is this a good time to talk?**

**When you don't understand (very useful!):**

- **Sorry, could you repeat that, please?**
- **Could you speak more slowly, please?**
- **Sorry, what does ___ mean?**
- **Could you spell that, please?**

**Video call problems:**

- **Can you hear me?** / **Can you see me?**
- **You're on mute.** / **Sorry, I was on mute.**
- **The connection is bad.** / **You're breaking up.**
- **Can I turn off my camera?** (saves data)

**Ending a call:**

- **Thank you for your time.** / **Talk to you soon.** / **Bye!**
:::

:::illustration
src: images/video-call.webp
alt: "A young woman on a video call with headphones, smiling and taking notes"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman wearing headphones in a quiet corner at home, smiling at a laptop video call, writing notes in a notebook, a phone beside her."
:::

:::tip
Asking someone to repeat is normal, not rude. Native speakers do it too!
:::

:::try
type: listen-sim
mode: "call"
instructions: "Listen to parts of a video call. Choose the best reply."
items:
  - audio_text: "Hello? Hello? Can you hear me?"
    options: ["Yes, I can hear you.", "I am Aline.", "Goodbye."]
    answer: "Yes, I can hear you."
  - audio_text: "The meeting is on the fourteenth at three forty-five, at the Kacyiru office, room B-twelve."
    options: ["Sorry, could you repeat that, please?", "OK, bye!", "I can't."]
    answer: "Sorry, could you repeat that, please?"
  - audio_text: "(You see the person's lips moving, but you hear nothing.)"
    options: ["You're on mute.", "You're very kind.", "It's half past three."]
    answer: "You're on mute."
  - audio_text: "OK, I think that's everything for today."
    options: ["Thank you for your time. Talk to you soon.", "How are you?", "Can you hear me?"]
    answer: "Thank you for your time. Talk to you soon."
tasks:
  - id: "listen"
    text: "Answer all 4."
    check: "listening_correct>=3"
:::

:::try
type: speak-sim
mode: "dialogue"
instructions: "Role-play a video call with the AI tutor. It will speak fast, go on mute, and say a hard word. Use the right phrases."
script: ["(fast) Hi, this is Mr Habimana from the cooperative, I'm calling about the training on Thursday at nine thirty.", "(muted) ...", "Please bring your certificate of attendance.", "Great, thanks. Talk soon!"]
tasks:
  - id: "repeat"
    text: "Ask him to repeat or speak more slowly."
    check: "phrase_used:repeat|slowly"
  - id: "mute"
    text: "Tell him he's on mute."
    check: "phrase_used:on mute"
  - id: "meaning"
    text: "Ask what a word means."
    check: "phrase_used:mean"
  - id: "end"
    text: "End the call politely."
    check: "dialogue_completed"
:::

:::quiz
- q: "You start a phone call. You say:"
  options: ["Hello, this is Aline.", "Hello, I am Aline speaking you.", "It's me!"]
  answer: "Hello, this is Aline."
  why: "This is... is how we say it on the phone."
- q: "The person speaks too fast. You say:"
  options: ["Could you speak more slowly, please?", "Stop!", "Speak slow!"]
  answer: "Could you speak more slowly, please?"
  why: "Polite and clear."
- q: "You can see someone talking but hear nothing. You say:"
  options: ["You're on mute.", "You're breaking up.", "Can I speak to you?"]
  answer: "You're on mute."
  why: "Their microphone is off."
- q: "You want to check if it's a good moment. You ask:"
  options: ["Is this a good time to talk?", "Talk now!", "Are you free or what?"]
  answer: "Is this a good time to talk?"
  why: "A polite question at the start of a call."
- q: "You didn't hear. You say:"
  options: ["Sorry, could you repeat that, please?", "What?!", "Say again fast."]
  answer: "Sorry, could you repeat that, please?"
  why: "Polite and clear."
- q: "How do you end a call politely?"
  options: ["Thank you for your time. Talk to you soon.", "Hang up without a word", "Finish!"]
  answer: "Thank you for your time. Talk to you soon."
  why: "Then: Bye!"
:::

:::tutor
Build confidence: asking people to repeat or slow down is a strength. Practise until learners say these phrases automatically.
:::
