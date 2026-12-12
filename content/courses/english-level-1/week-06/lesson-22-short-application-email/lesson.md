---
id: "en1-w06-l22"
course: "english-level-1"
week: 6
order: 22
title: "Writing a short application email"
goal: "You will write a short, polite email applying for a job, course or opportunity, with a clear subject and the right greeting and closing."
duration_min: 15
status: "draft"
glossary:
  - en: "application"
    rw: "ubusabe"
    sw: "maombi"
  - en: "subject"
    rw: "insanganyamatsiko"
    sw: "kichwa cha barua"
  - en: "attach"
    rw: "kwomekaho"
    sw: "kuambatisha"
  - en: "deadline"
    rw: "itariki ntarengwa"
    sw: "tarehe ya mwisho"
  - en: "sincerely"
    rw: "mbikuye ku mutima"
    sw: "wako mwaminifu"
---

:::video
script: video-script.md
:::

:::text
A formal email is different from a WhatsApp message. Keep it **short, polite and clear**.

**The parts:**
- **Subject:** *Application for Shop Assistant – Peter Otieno*
- **Greeting:** *Dear Sir or Madam,* or *Dear Ms Wanjiru,* (if you know the name)
- **First line:** what you're applying for: *I am writing to apply for the shop assistant position.*
- **One or two lines about you:** *I can use Google Sheets, and I have experience serving customers in my family's shop.*
- **Attachment line:** *Please find my CV attached.*
- **Closing line:** *I look forward to hearing from you.*
- **Sign-off:** *Kind regards,* then your **full name** and **phone number**

**Don't:**
- use slang or short forms (*pls, thnx, u*)
- write in ALL CAPITALS
- forget the attachment

**Formal vs informal:**
| Informal (friends) | Formal (applications) |
|---|---|
| Hi! | Dear Sir or Madam, |
| I wanna apply | I am writing to apply |
| Thx | Thank you |
| Bye | Kind regards, |
:::

:::illustration
src: images/formal-email.webp
alt: "A learner writing a formal email on a computer, with a CV file attached"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman typing carefully at a hub computer, the screen showing a short neat email with a small paperclip icon, a printed CV beside the keyboard."
:::

:::warning
Check the email address carefully before you send. One wrong letter and your application goes nowhere.
:::

:::try
type: sentence-builder
mode: "fill"
instructions: "Choose the formal option for each part of the email."
items:
  - text: "___ Sir or Madam,"
    options: ["Dear", "Hey"]
    answer: "Dear"
  - text: "I am writing to ___ for the shop assistant position."
    options: ["apply", "wanna"]
    answer: "apply"
  - text: "Please find my CV ___."
    options: ["attached", "atached"]
    answer: "attached"
  - text: "I look forward to ___ from you."
    options: ["hearing", "hear"]
    answer: "hearing"
  - text: "___ regards,"
    options: ["Kind", "Bye"]
    answer: "Kind"
tasks:
  - id: "fill"
    text: "Choose all 5 correctly."
    check: "sentences_correct>=5"
:::

:::try
type: email-sim
instructions: "Write and send a short application email for the example opportunity below. Attach your CV."
inbox:
  - from: "Jua Hub Ogwedhi <hub@example.org>"
    subject: "Volunteer hub assistant – apply by Friday"
    body: "We are looking for a volunteer hub assistant to help new learners on Saturdays. Send a short email with your CV by Friday."
    answer: "real"
attachments_available: ["My_CV.pdf"]
tasks:
  - id: "subject"
    text: "Write a clear subject with the role and your name."
    check: "subject_contains:Application"
  - id: "parts"
    text: "Include a greeting, what you're applying for, 1–2 lines about you, the attachment line and a closing."
    check: "email_checked"
  - id: "attach"
    text: "Attach My_CV.pdf and send."
    check: "sent_with_attachment:My_CV.pdf"
:::

:::quiz
- q: "Which greeting is best for an application email?"
  options: ["Dear Sir or Madam,", "Hey!", "Yo"]
  answer: "Dear Sir or Madam,"
  why: "Formal emails use Dear."
- q: "Which sentence tells them your CV is included?"
  options: ["Please find my CV attached.", "CV is there somewhere.", "I have CV."]
  answer: "Please find my CV attached."
  why: "A standard formal phrase."
- q: "Which sign-off is formal?"
  options: ["Kind regards,", "Bye!", "Later"]
  answer: "Kind regards,"
  why: "Then your full name and phone number."
:::

:::tutor
Connect with IT Fundamentals ("Applying for jobs online") if the learner takes both programmes. Accept simple, correct English; don't push complex vocabulary.
Glossary translations (Kinyarwanda and Kiswahili) should be checked by a native-speaker reviewer before release.
:::
