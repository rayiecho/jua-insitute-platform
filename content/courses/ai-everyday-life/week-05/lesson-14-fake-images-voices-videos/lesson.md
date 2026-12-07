---
id: "aie-w05-l14"
course: "ai-everyday-life"
week: 5
order: 14
title: "Fake images, voices and videos"
goal: "You will recognise signs of AI-made fakes (deepfakes) and check before you believe or share."
duration_min: 15
status: "draft"
glossary:
  - en: "fake"
    sw: "bandia"
  - en: "deepfake"
    sw: "video/sauti bandia ya AI"
  - en: "share"
    sw: "shiriki"
  - en: "rumour"
    sw: "uvumi"
---

:::video
script: video-script.md
:::

:::text
AI can now make **pictures, voices and videos** that look and sound real. Fakes of real people are called **deepfakes**.

**How they're misused:**

- fake videos of leaders saying shocking things, especially near **elections**,
- a **cloned voice** of a relative calling: "I'm in trouble, send money now!",
- fake photos of disasters or celebrities to get clicks.

**Warning signs:** strange hands or fingers, blurry or melting backgrounds, lips that don't match the words, a robotic or flat voice, and a message that makes you feel **very angry or scared** right now.

**What to do:**

1. **Pause.** Don't share yet.
2. **Check** trusted news sites. Is anyone reliable reporting it?
3. For a family emergency call, **hang up and call the person back** on the number you know, or ask a question only they would know.
4. If it's fake, **don't share it**, even to laugh at it.
:::

:::illustration
src: images/deepfake.webp
alt: "A family looking carefully at a suspicious video on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A grandmother, a father and a teenage son sitting together on a bench outside their home, looking closely at a phone with a slightly glitchy, distorted image on screen, the son pointing at it thoughtfully."
:::

:::warning
A "relative" calls in panic asking for money? Hang up and call them back on their real number.
:::

:::try
type: ai-chat-sim
mode: "sort"
instructions: "Sort each situation: what's the best first step?"
cards:
  - text: "A video shows a leader announcing schools are closed tomorrow. No news site mentions it."
    answer: "pause"
  - text: "Your 'cousin' calls from a new number, voice a bit flat, asking for money urgently."
    answer: "callback"
  - text: "A shocking photo of a flood in a town, shared in 5 groups. You can't find it on news sites."
    answer: "pause"
  - text: "Your aunt calls from her usual number asking how school is going."
    answer: "normal"
labels:
  pause: "Pause and check news first"
  callback: "Hang up and call back on the known number"
  normal: "Normal, no action needed"
tasks:
  - id: "sort"
    text: "Sort all 4 situations correctly."
    check: "cards_sorted_correctly"
  - id: "signs"
    text: "Type two warning signs of a fake video."
    check: "answer_given"
:::

:::quiz
- q: "What is a deepfake?"
  options: ["A fake video, voice or picture of a real person made with AI", "A deep swimming pool", "A type of phone"]
  answer: "A fake video, voice or picture of a real person made with AI"
  why: "They can look very real."
- q: "A 'relative' calls in panic asking for money. What do you do?"
  options: ["Hang up and call them back on their real number", "Send money quickly", "Share your PIN"]
  answer: "Hang up and call them back on their real number"
  why: "Voices can be cloned."
- q: "You see a shocking video. What's the first step?"
  options: ["Pause, then check trusted news", "Share it to all your groups", "Believe it"]
  answer: "Pause, then check trusted news"
  why: "Don't share until you've checked."
- q: "Which is a warning sign of a fake video?"
  options: ["Lips that don't match the words", "Clear sound", "A known news reporter"]
  answer: "Lips that don't match the words"
  why: "Also strange hands and blurry backgrounds."
- q: "A video makes you very angry right now. What should you do?"
  options: ["Pause before sharing", "Share it fast", "Comment angrily"]
  answer: "Pause before sharing"
  why: "Strong feelings are a warning sign."
- q: "You find out a video is fake. Should you share it as a joke?"
  options: ["No, don't share it", "Yes, it's funny", "Only to family groups"]
  answer: "No, don't share it"
  why: "Sharing spreads it further."
:::

:::tutor
Be neutral about politics: the point is checking, not taking sides. Keep examples invented.
:::
