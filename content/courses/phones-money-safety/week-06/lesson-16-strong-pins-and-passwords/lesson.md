---
id: "pms-w06-l16"
course: "phones-money-safety"
week: 6
order: 16
title: "Strong PINs and passwords"
goal: "You will choose strong PINs and passwords, lock your phone, and keep them secret."
duration_min: 15
status: "draft"
glossary:
  - en: "PIN"
    sw: "PIN"
  - en: "password"
    sw: "nenosiri"
  - en: "screen lock"
    sw: "kufuli ya skrini"
  - en: "guess"
    sw: "kisia"
---

:::video
script: video-script.md
:::

:::text
Your **PIN** and **passwords** are the keys to your money and accounts.

**A good PIN is not:**

- your birthday or year of birth,
- 1234, 0000 or 1111,
- the last digits of your phone number or ID.

**A good password** is long: a short sentence like **MyGoatEats3Mangoes!** is easy to remember and hard to guess.

**Lock your phone:** **Settings** → **Security** (or Lock screen) → choose a **PIN**, pattern or fingerprint. If your phone is lost, a lock protects everything inside.

**Keep them secret:** cover the screen when typing, never write them on the phone cover, and **change your PIN** if someone may have seen it.
:::

:::illustration
src: images/covering-pin.webp
alt: "A woman covering her phone screen with her hand while typing her PIN at a market"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A woman at a busy village market covering her phone screen with one hand while typing, people walking by in the background, a small golden padlock symbol above the phone."
:::

:::tip
Use a different PIN for your phone lock and your mobile money, so one leak doesn't open everything.
:::

:::try
type: phone-sim
mode: "security"
instructions: "Make the practice phone safe. Do not use any PIN or password you really use."
start:
  screen_lock: "none"
  money_pin: "1234"
tasks:
  - id: "lock"
    text: "Set a screen lock with a PIN or pattern."
    check: "screen_lock_set"
  - id: "weak"
    text: "Your practice mobile money PIN is 1234. Change it to a stronger one (not a birthday, not repeated numbers)."
    check: "money_pin_strong"
  - id: "different"
    text: "Make sure the screen lock and money PIN are different."
    check: "pins_different"
  - id: "password"
    text: "Create a strong practice password of at least 12 characters."
    check: "password_strong"
:::

:::quiz
- q: "Which PIN is the weakest?"
  options: ["1234", "A random number only you know", "A number that isn't your birthday"]
  answer: "1234"
  why: "1234 is one of the first numbers thieves try."
- q: "Why lock your phone?"
  options: ["If it's lost, nobody can open your accounts", "To make it faster", "To save data"]
  answer: "If it's lost, nobody can open your accounts"
  why: "A lock protects everything inside."
- q: "Someone may have seen you type your PIN. What do you do?"
  options: ["Change your PIN", "Nothing", "Tell them the rest"]
  answer: "Change your PIN"
  why: "A new PIN makes the old one useless."
- q: "Which password is strongest?"
  options: ["MyGoatEats3Mangoes!", "1234", "password"]
  answer: "MyGoatEats3Mangoes!"
  why: "Long is strong, and a sentence is easy to remember."
- q: "Should your phone lock PIN and mobile money PIN be the same?"
  options: ["No, use different PINs", "Yes, always", "It doesn't matter"]
  answer: "No, use different PINs"
  why: "One leak shouldn't open everything."
- q: "Where do you set a screen lock?"
  options: ["Settings → Security → Screen lock", "The camera", "WhatsApp status"]
  answer: "Settings → Security → Screen lock"
  why: "Choose a PIN, pattern or fingerprint."
:::

:::tutor
Never ask learners to type their real PIN or password in the simulator. Make it clear this is practice only.
:::
