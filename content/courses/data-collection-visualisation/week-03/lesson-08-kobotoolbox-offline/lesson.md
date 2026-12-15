---
id: "da2-w03-l08"
course: "data-collection-visualisation"
week: 3
order: 8
title: "Collecting offline with KoboToolbox"
goal: "You will understand how KoboToolbox and KoboCollect collect data offline in the field, as NGOs do."
duration_min: 15
status: "draft"
glossary:
  - en: "offline"
    sw: "bila mtandao"
  - en: "enumerator"
    sw: "mkusanyaji data"
  - en: "sync"
    sw: "kusawazisha"
  - en: "GPS"
    sw: "GPS / mahali"
  - en: "form"
    sw: "fomu"
---

:::video
script: video-script.md
:::

:::text
Many NGOs, researchers and government teams use **KoboToolbox**, a tool built for **field data collection**, especially where internet is weak.

**How it works:**
1. You **design the form** on the KoboToolbox website (on a computer, or a phone browser).
2. Enumerators install the **KoboCollect** app on Android phones and **download the form**.
3. They **collect answers offline**, in villages with no network.
4. When they reach network, they **send (sync)** the data to the server.
5. You **download** the data as a spreadsheet (Excel or CSV) to analyse.

**Extra features useful in the field:** GPS location, photos, required fields, skip logic, and checks on answers.

KoboToolbox offers a **free plan** for many users and organisations. Check the official website for current plans and limits.
:::

:::illustration
src: images/kobo-offline.webp
alt: "An enumerator in a remote village collecting data on an Android phone with no network signal"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman enumerator sitting on a wooden stool outside a rural homestead with a thatched roof, entering answers on an Android phone (no network bars visible), a respondent sitting opposite her, hills in the background."
:::

:::text
**Google Forms or KoboToolbox?**

| | Google Forms | KoboToolbox |
|---|---|---|
| Internet needed while collecting? | Yes | No (sync later) |
| Respondents fill it themselves | Yes, easily | Usually enumerators fill it |
| Used by NGOs for field surveys | Sometimes | Very often |
| Easy to start | Very | Easy, with some learning |

**Learning Kobo is a valuable job skill**: many enumerator and M&E job adverts mention KoboToolbox or similar tools (ODK, SurveyCTO).
:::

:::tip
If you have an Android phone, install KoboCollect and try a public demo form to practise. Practising before a job interview makes a big difference.
:::

:::try
type: ai-chat-sim
mode: "chat"
instructions: "Plan a field survey with the practice AI: choose Google Forms or KoboToolbox for different situations."
start:
  assistant_name: "Jua Practice AI"
tasks:
  - id: "case1"
    text: "Ask: \"Which tool for surveying 50 farmers in an area with no network?\""
    check: "message_sent"
  - id: "case2"
    text: "Ask: \"Which tool for a quick feedback survey of university students on WhatsApp?\""
    check: "message_sent>=2"
  - id: "notes"
    text: "In the notes box, write the 5 steps of collecting with KoboToolbox."
    check: "notes_written"
:::

:::quiz
- q: "What's the main advantage of KoboCollect in the field?"
  options: ["It collects data offline and syncs later", "It's a social media app", "It needs fast internet"]
  answer: "It collects data offline and syncs later"
  why: "Built for weak networks."
- q: "Who usually fills in a KoboToolbox form?"
  options: ["An enumerator interviewing the respondent", "Nobody", "Only the respondent online"]
  answer: "An enumerator interviewing the respondent"
  why: "Common in field surveys."
- q: "Which survey suits Google Forms best?"
  options: ["A quick feedback survey shared on WhatsApp", "A survey in villages with no network", "A survey on paper only"]
  answer: "A quick feedback survey shared on WhatsApp"
  why: "Online respondents fill it themselves."
:::

:::tutor
Don't state exact KoboToolbox plan limits; they change. Describe features generally and point to the official website.
:::
