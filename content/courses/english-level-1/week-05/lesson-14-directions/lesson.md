---
id: "en1-w05-l14"
course: "english-level-1"
week: 5
order: 14
title: "Asking for and giving directions"
goal: "You will ask the way, follow directions, and give simple directions using left, right, next to and opposite."
duration_min: 15
status: "draft"
glossary:
  - en: "left"
    rw: "ibumoso"
    sw: "kushoto"
  - en: "right"
    rw: "iburyo"
    sw: "kulia"
  - en: "straight on"
    rw: "komeza imbere"
    sw: "moja kwa moja"
  - en: "near"
    rw: "hafi"
    sw: "karibu"
  - en: "opposite"
    rw: "imbere ya / ahateganye na"
    sw: "mkabala na"
---

:::video
script: video-script.md
:::

:::text
**Ask the way:**

- **Excuse me, where's** the bus station?
- **How do I get to** the market?
- **Is it far?** → No, it's about five minutes **on foot**. / Yes, take a moto.

**Give directions:**

- **Go straight on.** / **Go along** this road.
- **Turn left.** / **Turn right.**
- **Take the first / second** road **on the left**.
- **It's on your right.**

**Where is it? (prepositions)**

| **next to** | **opposite** | **between** | **behind** | **in front of** | **near** |
|---|---|---|---|---|---|

- The bank is **next to** the post office.
- The pharmacy is **opposite** the church.
- The shop is **between** the bank and the hotel.

**Online too:** many people now share a **location pin** on WhatsApp or Google Maps. But you still need words to explain the last few metres!
:::

:::illustration
src: images/directions.webp
alt: "A local woman pointing the way for a visitor with a backpack"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A friendly local woman on a town street pointing to the left, explaining the way to a young visitor with a backpack, shops and a church in the background."
:::

:::tip
Repeat the directions back to check: "So, straight on, then the second road on the left?"
:::

:::try
type: listen-sim
mode: "follow-map"
instructions: "Listen to the directions and move along the map. Where do you arrive?"
items:
  - audio_text: "Go straight on. Take the first road on the left. The pharmacy is on your right, opposite the church."
    start: "bus station"
    answer: "pharmacy"
  - audio_text: "Turn right. Go along this road. The bank is between the post office and the hotel."
    start: "market"
    answer: "bank"
  - audio_text: "Go straight on, then turn left. The school is next to the health centre."
    start: "church"
    answer: "school"
tasks:
  - id: "follow"
    text: "Reach all 3 places."
    check: "listening_correct>=2"
:::

:::try
type: speak-sim
mode: "dialogue"
instructions: "Role-play: the AI tutor is a visitor. Look at the map and give directions from the bus station to the market."
script: ["Excuse me, how do I get to the market?", "Is it far?", "Thank you very much!"]
tasks:
  - id: "give"
    text: "Give clear directions with at least 2 direction words."
    check: "dialogue_completed"
:::

:::quiz
- q: "You want to find the bank. You ask:"
  options: ["Excuse me, where's the bank?", "Where bank?", "Give me bank."]
  answer: "Excuse me, where's the bank?"
  why: "Start with excuse me."
- q: "The pharmacy is across the road from the church. It's ___ the church."
  options: ["opposite", "next to", "behind"]
  answer: "opposite"
  why: "Across the road = opposite."
- q: "\"Take the second road on the left.\" What do you do?"
  options: ["Turn left at the second road", "Turn right at the first road", "Go back"]
  answer: "Turn left at the second road"
  why: "Count the roads."
- q: "The shop is in the middle, with the bank on one side and the hotel on the other. It is ___ the bank and the hotel."
  options: ["between", "opposite", "next"]
  answer: "between"
  why: "Between = in the middle of two things."
- q: "How do you check you understood directions?"
  options: ["Repeat them: \"So, straight on, then left?\"", "Say nothing", "Walk away"]
  answer: "Repeat them: \"So, straight on, then left?\""
  why: "Repeating helps you check."
- q: "\"Is it far?\" \"No, it's about five minutes ___ foot.\""
  options: ["on", "by", "with"]
  answer: "on"
  why: "On foot means walking."
:::

:::tutor
Practise left and right with gestures. Learners can use Jua's simple map instead of real addresses.
:::
