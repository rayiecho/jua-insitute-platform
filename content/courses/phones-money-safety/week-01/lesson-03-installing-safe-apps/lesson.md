---
id: "pms-w01-l03"
course: "phones-money-safety"
week: 1
order: 3
title: "Installing safe apps"
goal: "You will install apps safely from the Play Store and spot apps that may be harmful."
duration_min: 15
status: "draft"
glossary:
  - en: "install"
    sw: "sakinisha"
  - en: "app"
    sw: "programu"
  - en: "permission"
    sw: "ruhusa"
  - en: "review"
    sw: "maoni"
---

:::video
script: video-script.md
:::

:::text
Only install apps from the **Play Store** (on Android). Apps from links sent by strangers can steal your information or money.

**Before you install, check:**

1. **The right name and maker.** Fake apps copy real names. Check the maker (developer) name is the real company.
2. **Downloads and reviews.** Real apps usually have many downloads and many reviews.
3. **Permissions.** A torch app doesn't need your contacts or messages. If an app asks for strange permissions, don't install it.

**To install:** open **Play Store** → search → tap the app → check the details → **Install**.
:::

:::illustration
src: images/play-store.webp
alt: "A young man carefully reading app details on his phone before installing"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A thoughtful young man sitting on a bench outside a village shop, carefully reading something on his smartphone screen, a small shield symbol glowing above the phone."
:::

:::warning
Never install an app because someone on the phone tells you to. Scammers use this to take control of phones.
:::

:::try
type: phone-sim
mode: "play-store"
instructions: "Install a calculator app safely, and avoid the fake one."
start:
  search_results:
    - name: "Calculator"
      maker: "Google LLC"
      downloads: "1B+"
      rating: 4.4
      permissions: ["none"]
      safe: true
    - name: "Calculator PRO Free Money"
      maker: "Win Cash 2026"
      downloads: "500+"
      rating: 2.1
      permissions: ["contacts", "SMS", "location"]
      safe: false
tasks:
  - id: "search"
    text: "Open Play Store and search for calculator."
    check: "search_done:calculator"
  - id: "check"
    text: "Open both results and compare the maker, downloads and permissions."
    check: "details_viewed>=2"
  - id: "install"
    text: "Install the safe calculator only."
    check: "app_installed:Calculator"
  - id: "avoid"
    text: "Report the fake app as suspicious."
    check: "app_reported:Calculator PRO Free Money"
:::

:::quiz
- q: "Where should you install apps from?"
  options: ["The Play Store", "A link from a stranger", "Any website with a free offer"]
  answer: "The Play Store"
  why: "The Play Store checks apps for safety."
- q: "A torch app asks to read your SMS messages. What do you do?"
  options: ["Don't install it", "Install it quickly", "Give it your PIN too"]
  answer: "Don't install it"
  why: "A torch has no reason to read messages."
- q: "Which is a sign an app may be fake?"
  options: ["A strange maker name and very few downloads", "Many downloads and good reviews", "The real company's name as maker"]
  answer: "A strange maker name and very few downloads"
  why: "Fake apps often have unknown makers and few downloads."
- q: "Two apps have the same name. How do you find the real one?"
  options: ["Check who made it, and its downloads and reviews", "Pick the newest one", "Pick the one with a prize"]
  answer: "Check who made it, and its downloads and reviews"
  why: "Fake apps copy names but have strange makers."
- q: "A caller tells you to install an app right now. What do you do?"
  options: ["Don't install it", "Install it quickly", "Give them your PIN"]
  answer: "Don't install it"
  why: "Never install an app because a caller tells you to."
- q: "Does a calculator app need your contacts?"
  options: ["No: that is a warning sign", "Yes, always", "Only on Sundays"]
  answer: "No: that is a warning sign"
  why: "Check permissions before installing."
:::

:::tutor
iPhone users use the App Store; the same rules apply.
Explain permissions with a house example: you don't give a visitor the keys to every room.
App names in the simulator are examples.
:::
