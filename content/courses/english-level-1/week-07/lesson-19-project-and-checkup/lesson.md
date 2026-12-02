---
id: "en1-w07-l19"
course: "english-level-1"
week: 7
order: 19
title: "Level 1 project and check-up test"
goal: "You will introduce yourself on video and by email, then take a check-up test to see how much you've grown."
duration_min: 30
status: "draft"
type: "assessment"
compare_with: "en1-w00-start"
glossary:
  - en: "project"
    rw: "umushinga"
    sw: "mradi"
  - en: "progress"
    rw: "iterambere"
    sw: "maendeleo"
  - en: "certificate"
    rw: "icyemezo"
    sw: "cheti"
---

:::video
script: video-script.md
:::

:::text
Congratulations! You've finished **English Level 1**. Today has two parts:

**Part 1: Your "Meet me" project (about 20 minutes).**

1. Record a **1-minute video** introducing yourself: name, where you're from and live, your family, your work or studies, your daily routine, and one thing you can do well.
2. Write a short **email** to a new online study partner (example address: partner@example.com) introducing yourself and suggesting a time for a video call.

**Part 2: Check-up test (about 10 minutes).** The same questions as your starting test, plus new ones, a short listening task, then your results.
:::

:::illustration
src: images/celebration-english.webp
alt: "Online learners celebrating on a video call with certificates"
prompt: "Warm flat illustration, East African setting (Rwanda and Kenya), soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A video call grid of happy young East African learners holding up certificates and waving, a facilitator in the centre square clapping, warm golden light."
:::

:::tip
Plan your video first: write 6 short sentences, practise them twice, then record. It's fine to look at your notes.
:::

:::try
type: project
instructions: "Complete each step. The computer ticks it when it's done."
steps:
  - id: "plan"
    text: "Write 6 sentences to plan your video."
    uses: "writing-box"
    check: "writing_checked"
  - id: "video"
    text: "Record your 1-minute introduction (camera on or off)."
    uses: "speak-sim"
    check: "recording_made:60s"
  - id: "topics"
    text: "Your video includes your name, where you live, family, work or study, routine and one ability."
    uses: "speak-sim"
    check: "recording_covers:name,place,family,work,routine,ability"
  - id: "email"
    text: "Write the email to your new study partner with subject, greeting, message, closing and name."
    uses: "email-sim"
    check: "email_has:subject,greeting,closing"
  - id: "time"
    text: "In the email, suggest a day and time for a call using on and at."
    uses: "email-sim"
    check: "phrase_used:on|at"
  - id: "send"
    text: "Send the email."
    uses: "email-sim"
    check: "email_sent"
success: "Project complete! You can introduce yourself in English, on video and in writing."
:::

:::quiz
- q: "Choose the right answer. \"Hello! How are you?\""
  options: ["I'm fine, thank you. And you?", "I'm 20 years.", "My name Aline.", "I don't know yet"]
  answer: "I'm fine, thank you. And you?"
  why: "\"How are you?\" asks how you feel. We answer \"I'm fine, thank you.\""
  scored: "start"
- q: "Complete: \"She ___ a teacher.\""
  options: ["is", "are", "am", "I don't know yet"]
  answer: "is"
  why: "He, she and it use \"is\"."
  scored: "start"
- q: "What is 45 in words?"
  options: ["forty-five", "fourteen-five", "four-five", "I don't know yet"]
  answer: "forty-five"
  why: "40 = forty, so 45 = forty-five."
  scored: "start"
- q: "It is 7:30. How do we say it?"
  options: ["It's half past seven.", "It's seven and half.", "It's thirty seven.", "I don't know yet"]
  answer: "It's half past seven."
  why: ":30 is \"half past\"."
  scored: "start"
- q: "Complete: \"My brother ___ in Kigali.\""
  options: ["lives", "live", "living", "I don't know yet"]
  answer: "lives"
  why: "With he, she or it, add -s: he lives, she works."
  scored: "start"
- q: "Which sentence is correct?"
  options: ["There are two markets in my town.", "There is two markets in my town.", "There are a market in my town.", "I don't know yet"]
  answer: "There are two markets in my town."
  why: "\"There is\" for one, \"there are\" for more than one."
  scored: "start"
- q: "You didn't hear on a video call. What do you say?"
  options: ["Sorry, could you repeat that, please?", "What you say?", "Again!", "I don't know yet"]
  answer: "Sorry, could you repeat that, please?"
  why: "This is polite and clear."
  scored: "start"
- q: "Choose the correct question."
  options: ["Where do you live?", "Where you live?", "Where you do live?", "I don't know yet"]
  answer: "Where do you live?"
  why: "Questions in the present simple use \"do\": Where do you live?"
  scored: "start"
- q: "Complete: \"___ there a bank near here?\""
  options: ["Is", "Are", "Do"]
  answer: "Is"
  why: "One thing: Is there a...?"
  scored: "new"
- q: "Which is correct?"
  options: ["I'm 22 years old.", "I have 22 years.", "I am have 22."]
  answer: "I'm 22 years old."
  why: "Use be for age."
  scored: "new"
- q: "Complete: \"My birthday is ___ 5 May.\""
  options: ["on", "in", "at"]
  answer: "on"
  why: "Dates use on."
  scored: "new"
- q: "Complete: \"She ___ English very well.\""
  options: ["can speak", "cans speak", "can to speak"]
  answer: "can speak"
  why: "No -s, no to after can."
  scored: "new"
- q: "Which is more polite in a shop?"
  options: ["I'd like two kilos of rice, please.", "Give me rice.", "I want rice now."]
  answer: "I'd like two kilos of rice, please."
  why: "I'd like... please."
  scored: "new"
- q: "How do we say \"@\" in an email address?"
  options: ["at", "and", "a"]
  answer: "at"
  why: "aline at example dot com."
  scored: "new"
- q: "Complete: \"___ he work on Saturday?\""
  options: ["Does", "Do", "Is"]
  answer: "Does"
  why: "He/she: Does...?"
  scored: "new"
- q: "You start a phone call. You say:"
  options: ["Hello, this is Eric.", "Hello, I am Eric speaking.", "It's me."]
  answer: "Hello, this is Eric."
  why: "This is... on the phone."
  scored: "new"
:::

:::try
type: listen-sim
mode: "checkup"
instructions: "Final listening: listen to Aline's voice message and answer."
items:
  - audio_text: "Hi Eric, this is Aline. I can't come to the study call on Tuesday. Can we meet on Thursday at half past six in the evening? My sister has a new job in Huye, so I'm helping her move this week. Talk soon! Bye!"
    q: "When does Aline want to meet?"
    options: ["Thursday at 6:30 p.m.", "Tuesday at 6:30 p.m.", "Thursday at 6 a.m."]
    answer: "Thursday at 6:30 p.m."
  - audio_text: "(same audio)"
    q: "Why is Aline busy?"
    options: ["She's helping her sister move.", "She's sick.", "She's travelling to Kenya."]
    answer: "She's helping her sister move."
tasks:
  - id: "listen"
    text: "Answer both questions."
    check: "listening_correct>=1"
:::

:::results
compare_with: "en1-w00-start"
show: ["Starting test score (out of 8) and check-up score on the same 8 questions", "New questions score (out of 8)", "Final listening (out of 2)", "Project steps completed (out of 6)"]
message_template: "You went from {start_score}/8 to {checkup_score}/8. You've completed English Level 1. Well done! Level 2 is next."
certificate:
  title: "English Level 1"
  issued_by: "Jua Institute"
  requires: "final_score>=6 and capstone_steps>=4"
store: ["start_score", "checkup_score", "new_score", "listening_score", "project_steps", "level1_complete"]
:::

:::tutor
Watch each learner's video and give two positive comments and one tip. Never mock accents.
If a learner doesn't reach the certificate, name the lessons to repeat and invite them to try the check-up again after a week.
:::
