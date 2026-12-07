---
id: "pms-w02-l04"
course: "phones-money-safety"
week: 2
order: 4
title: "Using WhatsApp well"
goal: "You will use WhatsApp groups, voice notes and status well, and control who can add you to groups."
duration_min: 15
status: "draft"
glossary:
  - en: "group"
    sw: "kikundi"
  - en: "voice note"
    sw: "ujumbe wa sauti"
  - en: "status"
    sw: "hali"
  - en: "mute"
    sw: "nyamazisha"
---

:::video
script: video-script.md
:::

:::text
WhatsApp is how many people talk to family, customers, churches and chamas.

**Useful skills:**

- **Voice notes:** hold the **microphone** button, speak, and let go to send.
- **Groups:** to create one, tap **New group**, choose members, and give it a name. Use **Mute** for busy groups so they don't disturb you.
- **Status:** share a photo or message that disappears after 24 hours, which is good for advertising your goods.
- **Who can add you to groups:** **Settings** → **Privacy** → **Groups** → **My contacts**. Then strangers can't add you to scam groups.
:::

:::tip
Before forwarding news, ask: is it true? Many forwarded messages are false. If you're not sure, don't forward it.
:::

:::try
type: phone-sim
mode: "whatsapp"
instructions: "Set up WhatsApp for your small business and your chama (example)."
start:
  contacts: ["Mama Grace", "Chama Treasurer", "Customer Otieno", "Customer Uwase"]
tasks:
  - id: "voice"
    text: "Send a voice note to Mama Grace."
    check: "voice_note_sent"
  - id: "group"
    text: "Create a group called Chama 2027 with the Chama Treasurer."
    check: "group_created:Chama 2027"
  - id: "mute"
    text: "Mute the group for 8 hours."
    check: "group_muted:Chama 2027"
  - id: "status"
    text: "Post a status photo: Fresh tomatoes today!"
    check: "status_posted"
  - id: "privacy"
    text: "Change group privacy so only your contacts can add you to groups."
    check: "group_privacy:my_contacts"
:::

:::quiz
- q: "How do you send a voice note?"
  options: ["Hold the microphone button and speak", "Shake the phone", "Tap the camera twice"]
  answer: "Hold the microphone button and speak"
  why: "Let go of the button to send."
- q: "How long does a WhatsApp status stay?"
  options: ["24 hours", "One week", "For ever"]
  answer: "24 hours"
  why: "Status disappears after 24 hours."
- q: "How do you stop strangers adding you to groups?"
  options: ["Privacy, Groups, My contacts", "Delete WhatsApp", "Turn off the phone"]
  answer: "Privacy, Groups, My contacts"
  why: "Only your contacts can add you then."
- q: "A busy group disturbs you all day. What can you do?"
  options: ["Mute it", "Delete WhatsApp", "Leave your phone at home"]
  answer: "Mute it"
  why: "Mute for 8 hours, a week or always."
- q: "How can a seller use status for free?"
  options: ["Post a photo of goods, like \"Fresh tomatoes today!\"", "Send private messages to strangers", "Call everyone"]
  answer: "Post a photo of goods, like \"Fresh tomatoes today!\""
  why: "Status shares a photo for 24 hours."
- q: "You're not sure a forwarded message is true. What do you do?"
  options: ["Don't forward it", "Forward it to all groups", "Add more exciting words"]
  answer: "Don't forward it"
  why: "If you're not sure, don't forward."
:::

:::tutor
Discuss forwarding false news with examples (miracle cures, fake government offers) without naming real people.
Names and the business example are invented.
:::
