---
id: "gws-w08-l22"
course: "google-workspace"
week: 8
order: 22
title: "Gmail like a pro"
goal: "You will search your email, organise it with labels, attach a file from Drive, and use Reply all."
duration_min: 15
status: "draft"
glossary:
  - en: "label"
    sw: "lebo"
  - en: "search"
    sw: "tafuta"
  - en: "reply all"
    sw: "jibu wote"
  - en: "inbox"
    sw: "kisanduku cha barua"
---

:::video
script: video-script.md
:::

:::text
When your inbox fills up, these four tools help:

| Tool | How |
|---|---|
| **Search** | Type a word in **Search mail** at the top, like **chama** or **CV** |
| **Labels** | Open an email → click the **Labels** button → **Create new** → type a name, like **Chama** |
| **Attach from Drive** | In a new email, click the **Drive** icon at the bottom and choose a file |
| **Reply all** | Replies to **everyone** who got the email. Use **Reply** to answer only the sender |
:::

:::tip
Before you click **Reply all**, ask yourself: does everyone need to read my answer? If not, use **Reply**.
:::

:::warning
Never open attachments or links from people you don't know. Remember the scam lessons from IT Fundamentals.
:::

:::try
type: email-sim
mode: "inbox"
instructions: "Organise your inbox and answer the chama group (example emails)."
start:
  inbox:
    - from: "secretary@example.com"
      to: ["you", "members@example.com"]
      subject: "Chama meeting on Saturday"
      text: "Dear members, please confirm if you will attend on Saturday at 2pm."
    - from: "jobs@example.com"
      subject: "Thank you for your CV"
      text: "We received your application."
    - from: "treasurer@example.com"
      subject: "Chama contributions November"
      text: "Please see the totals for November."
    - from: "friend@example.com"
      subject: "Football on Sunday"
      text: "Are you coming?"
  drive_files: ["Chama contributions 2026", "My CV 2026"]
tasks:
  - id: "search"
    text: "Search for the word chama."
    check: "search_results>=2"
  - id: "label"
    text: "Create a label called Chama and add it to both chama emails."
    check: "label_count:Chama>=2"
  - id: "reply-all"
    text: "Open Chama meeting on Saturday and use Reply all to say you will attend."
    check: "reply_all_used"
  - id: "drive"
    text: "Send a new email to treasurer@example.com and attach Chama contributions 2026 from Drive."
    check: "attachment_from_drive:Chama contributions 2026"
:::

:::quiz
- q: "What does Reply all do?"
  options: ["Sends your answer to everyone who got the email", "Sends it only to the sender", "Deletes the email"]
  answer: "Sends your answer to everyone who got the email"
  why: "Use it only when everyone needs your answer."
- q: "What are labels for?"
  options: ["Grouping emails, like Chama or Jobs", "Making emails bold", "Blocking scams"]
  answer: "Grouping emails, like Chama or Jobs"
  why: "Labels work like folders for your email."
- q: "You need an old email about chama money. What is fastest?"
  options: ["Type chama in Search mail", "Scroll for an hour", "Ask everyone to send it again"]
  answer: "Type chama in Search mail"
  why: "Search finds emails in seconds."
- q: "How do you forward an email to someone else?"
  options: ["Click Forward and type their address", "Click Reply", "Delete it"]
  answer: "Click Forward and type their address"
  why: "Forward sends it on to a new person."
- q: "What does starring an email do?"
  options: ["Marks it as important to find later", "Deletes it", "Sends it again"]
  answer: "Marks it as important to find later"
  why: "Starred emails are easy to find."
- q: "What is the difference between Reply and Reply all?"
  options: ["Reply goes to the sender; Reply all goes to everyone on the email", "No difference", "Reply all deletes the email"]
  answer: "Reply goes to the sender; Reply all goes to everyone on the email"
  why: "Use Reply all only when everyone needs it."
:::

:::tutor
Explain Reply vs Reply all with a meeting: whispering to one person vs speaking to the whole room.
Attaching from Drive sends a link to the file; remind learners to check the sharing role.
All addresses are examples ending in @example.com.
:::
