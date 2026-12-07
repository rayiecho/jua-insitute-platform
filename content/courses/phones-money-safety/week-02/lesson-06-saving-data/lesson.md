---
id: "pms-w02-l06"
course: "phones-money-safety"
week: 2
order: 6
title: "Data bundles: saving data"
goal: "You will see what uses your data and change settings so your bundle lasts longer."
duration_min: 15
status: "draft"
glossary:
  - en: "data"
    sw: "data"
  - en: "bundle"
    sw: "kifurushi"
  - en: "Wi-Fi"
    sw: "Wi-Fi"
  - en: "background"
    sw: "chinichini"
---

:::video
script: video-script.md
:::

:::text
Data costs money, so make every megabyte (MB) count.

**What uses the most data?** Videos (YouTube, TikTok, video calls) use far more than text or voice notes.

**Save data:**

1. **See your usage:** **Settings** → **Network** (or Connections) → **Data usage**. It shows which apps used the most.
2. **Data saver:** turn it on in the same place.
3. **WhatsApp:** **Settings** → **Storage and data** → turn off **auto-download** for videos on mobile data.
4. **Updates and backups:** set them to **Wi-Fi only**.
5. Use **Wi-Fi** when you can, for example at the hub.
:::

:::tip
Watching videos in lower quality (for example 360p instead of HD) uses much less data.
:::

:::try
type: phone-sim
mode: "data"
instructions: "Your bundle finished in 2 days. Find out why and fix it (example usage)."
start:
  data_usage:
    - app: "Video app"
      mb: 820
    - app: "WhatsApp"
      mb: 310
    - app: "System updates"
      mb: 240
    - app: "Browser"
      mb: 60
tasks:
  - id: "usage"
    text: "Open Data usage and find the app that used the most."
    check: "answer_given:Video app"
  - id: "saver"
    text: "Turn on Data saver."
    check: "data_saver_on"
  - id: "whatsapp"
    text: "In WhatsApp, stop videos downloading automatically on mobile data."
    check: "whatsapp_autodownload_off"
  - id: "updates"
    text: "Set updates to Wi-Fi only."
    check: "updates_wifi_only"
:::

:::quiz
- q: "Which uses the most data?"
  options: ["Video calls and videos", "Text messages", "A voice note"]
  answer: "Video calls and videos"
  why: "Video is the heaviest."
- q: "Where can you see which apps use your data?"
  options: ["Settings, Data usage", "The Calculator", "The Gallery"]
  answer: "Settings, Data usage"
  why: "Data usage lists each app."
- q: "What saves WhatsApp data?"
  options: ["Turning off auto-download of videos on mobile data", "Sending more videos", "Joining more groups"]
  answer: "Turning off auto-download of videos on mobile data"
  why: "Then videos download only when you choose."
- q: "What does Data saver do?"
  options: ["Stops apps using data in the background", "Gives free data", "Makes videos HD"]
  answer: "Stops apps using data in the background"
  why: "Turn it on in Settings."
- q: "How should app updates be set?"
  options: ["Over Wi-Fi only", "Over any network", "Every hour"]
  answer: "Over Wi-Fi only"
  why: "Use Wi-Fi at the hub when you can."
- q: "Which video quality saves the most data on a phone?"
  options: ["360p", "HD", "4K"]
  answer: "360p"
  why: "It still looks fine on a small screen."
:::

:::tutor
Menu names vary by phone brand; use the Settings search bar to find "data usage".
Connect to the cost: if 1 GB costs about the same as a meal, saving data saves real money. Don't quote exact bundle prices; they change.
:::
