---
id: "pms-w06-l18"
course: "phones-money-safety"
week: 6
order: 18
title: "Privacy: what not to share"
goal: "You will decide what is safe to share online and set your privacy settings."
duration_min: 15
status: "draft"
glossary:
  - en: "privacy"
    sw: "faragha"
  - en: "personal information"
    sw: "taarifa binafsi"
  - en: "public"
    sw: "hadharani"
  - en: "location"
    sw: "mahali"
---

:::video
script: video-script.md
:::

:::text
Once something is online, it's hard to take back. Think before you share.

**Never share publicly:**

- your **ID number**, PIN, passwords or codes,
- photos of your **ID, bank cards** or certificates,
- your **live location** or when your home is empty,
- children's full names, school and photos without care.

**Set your privacy:** in WhatsApp, **Settings** → **Privacy**: choose who sees your **last seen**, **profile photo** and **status** (for example, **My contacts**). On Facebook, check who can see your posts.

**Public Wi-Fi:** don't log in to mobile money or banking on free public Wi-Fi.
:::

:::illustration
src: images/privacy.webp
alt: "A young person adjusting privacy settings on a phone, a shield on the screen"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young person sitting under a tree adjusting settings on a smartphone, a soft golden shield glowing on the screen, birds on a branch above."
:::

:::tip
Ask before posting photos of other people, especially children. Respect their privacy as you want yours respected.
:::

:::try
type: phone-sim
mode: "privacy"
instructions: "Check what's safe to share, then set your WhatsApp privacy."
start:
  posts_to_review:
    - text: "Photo of my ID card to show my new ID!"
      safe: false
    - text: "Fresh tomatoes at my stall today!"
      safe: true
    - text: "We're travelling for 2 weeks, the house is empty!"
      safe: false
    - text: "Proud of my certificate (with the number covered)"
      safe: true
tasks:
  - id: "review"
    text: "Mark each post as safe or not safe to share."
    check: "posts_classified_correctly"
  - id: "last-seen"
    text: "Set WhatsApp Last seen to My contacts."
    check: "privacy_setting:last_seen=my_contacts"
  - id: "photo"
    text: "Set Profile photo to My contacts."
    check: "privacy_setting:profile_photo=my_contacts"
:::

:::quiz
- q: "Which is NOT safe to post publicly?"
  options: ["A photo of your ID card", "Fresh tomatoes at your stall", "A sunset"]
  answer: "A photo of your ID card"
  why: "ID details can be used for fraud."
- q: "Why not post 'our house is empty for 2 weeks'?"
  options: ["Thieves can see it", "It uses too much data", "It's too long"]
  answer: "Thieves can see it"
  why: "Share trips after you return."
- q: "Where should you avoid using mobile money or banking?"
  options: ["On free public Wi-Fi", "At home on your own data", "On your own phone"]
  answer: "On free public Wi-Fi"
  why: "Public Wi-Fi can be watched by others."
- q: "Who should see your WhatsApp \"Last seen\"?"
  options: ["My contacts", "Everyone", "Strangers only"]
  answer: "My contacts"
  why: "Settings → Privacy."
- q: "Before posting a photo of other people, what do you do?"
  options: ["Ask them first", "Post it quickly", "Add their phone number"]
  answer: "Ask them first"
  why: "Respect other people's privacy."
- q: "What should you be careful about with children's photos?"
  options: ["Their names and school", "The colour of their clothes", "Nothing"]
  answer: "Their names and school"
  why: "Strangers could use them to find children."
:::

:::tutor
Respect learners' choices about social media; focus on safety, not judgement.
Examples are invented.
:::
