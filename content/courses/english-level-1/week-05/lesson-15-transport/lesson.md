---
id: "en1-w05-l15"
course: "english-level-1"
week: 5
order: 15
title: "Getting around: transport"
goal: "You will talk about transport, buy a ticket, and ask about times and prices."
duration_min: 15
status: "draft"
glossary:
  - en: "bus"
    rw: "bisi"
    sw: "basi"
  - en: "ticket"
    rw: "itike"
    sw: "tiketi"
  - en: "leave"
    rw: "kugenda / guhaguruka"
    sw: "ondoka"
  - en: "arrive"
    rw: "kugera"
    sw: "fika"
  - en: "journey"
    rw: "urugendo"
    sw: "safari"
---

:::video
script: video-script.md
:::

:::text
**Transport:** bus, minibus (matatu in Kenya), moto (boda boda in Kenya), taxi, bicycle, car, train, plane, boat. And of course: **on foot** (walking).

**by / on:**

- I go to work **by** bus / **by** moto / **by** car.
- But: I walk = I go **on foot**.

**Buying a ticket:**

- **A ticket to** Huye, **please**.
- **What time does the next bus leave?** → It **leaves at** 10:15.
- **What time does it arrive?** → It **arrives at** about 12:30.
- **How long does it take?** → **It takes** about two hours.
- **How much is it?** → **It's** 3,000 francs.

**On a moto:** "**Can you take me to** Kimironko market? **How much?**" Always **wear the helmet**.
:::

:::illustration
src: images/transport.webp
alt: "A busy bus station with buses, motos and travellers buying tickets"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A busy, organised East African bus station with coaches and minibuses lined up, motos with riders wearing helmets at the edge, travellers with bags buying tickets at a small counter."
:::

:::tip
"How long does it take?" asks about time. "How far is it?" asks about distance.
:::

:::try
type: listen-sim
mode: "dialogue"
instructions: "Listen to a woman buying a bus ticket. Answer the questions."
items:
  - audio_text: "A: Good morning. A ticket to Huye, please. B: The next bus leaves at ten fifteen. A: What time does it arrive? B: At about half past twelve. It takes about two hours. A: How much is it? B: It's three thousand two hundred francs."
    q: "Where is she going?"
    options: ["Huye", "Musanze", "Rubavu"]
    answer: "Huye"
  - audio_text: "(same audio)"
    q: "What time does the bus leave?"
    options: ["10:15", "10:50", "12:30"]
    answer: "10:15"
  - audio_text: "(same audio)"
    q: "How long does it take?"
    options: ["About 2 hours", "About 30 minutes", "About 5 hours"]
    answer: "About 2 hours"
  - audio_text: "(same audio)"
    q: "How much is the ticket?"
    options: ["3,200 francs", "2,300 francs", "320 francs"]
    answer: "3,200 francs"
tasks:
  - id: "listen"
    text: "Answer all 4 questions."
    check: "listening_correct>=3"
:::

:::try
type: speak-sim
mode: "dialogue"
instructions: "Role-play: buy a ticket from the AI tutor at the bus station. Ask the time, how long it takes and the price."
script: ["Good afternoon! Where are you going?", "The next bus leaves at 2:30.", "It takes about three hours.", "That's 4,000 francs. (Kenya: 800 shillings.)"]
tasks:
  - id: "ticket"
    text: "Ask all 3 questions: time, journey length, price."
    check: "dialogue_completed"
:::

:::quiz
- q: "Complete: \"I go to school ___ bus.\""
  options: ["by", "on", "with"]
  answer: "by"
  why: "Transport: by bus, by moto."
- q: "Complete: \"I go to work ___ foot.\""
  options: ["on", "by", "with"]
  answer: "on"
  why: "Walking = on foot."
- q: "You want to know the travel time. You ask:"
  options: ["How long does it take?", "How far does it take?", "How much does it take?"]
  answer: "How long does it take?"
  why: "How long = time."
- q: "In Kenya, a minibus is called…"
  options: ["a matatu", "a boda boda", "a tuk-tuk"]
  answer: "a matatu"
  why: "A moto is a boda boda."
- q: "At the station you say:"
  options: ["A ticket to Huye, please.", "Give ticket Huye.", "Huye ticket now."]
  answer: "A ticket to Huye, please."
  why: "Polite and clear."
- q: "Complete: \"What time does the bus ___?\""
  options: ["leave", "leaves", "leaving"]
  answer: "leave"
  why: "After does, no s: What time does it leave?"
:::

:::tutor
Prices and times are examples. In Kenya use matatu and boda boda; in Rwanda, bus and moto. Rwanda requires moto passengers to wear helmets; encourage it everywhere.
:::
