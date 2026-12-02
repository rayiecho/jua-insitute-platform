---
id: "pms-w07-l19"
course: "phones-money-safety"
week: 7
order: 19
title: "Project and check-up test"
goal: "You will make your phone and money safe in one project, then take a check-up test to see how much you've grown."
duration_min: 25
status: "draft"
type: "assessment"
compare_with: "pms-w00-start"
glossary:
  - en: "project"
    sw: "mradi"
  - en: "progress"
    sw: "maendeleo"
  - en: "check-up"
    sw: "ukaguzi"
---

:::video
script: video-script.md
:::

:::text
Congratulations! You've finished the course. Today has two parts:

**Part 1: Your "safe phone, safe money" project (about 15 minutes).** Put everything into practice on the practice phone.

**Part 2: Check-up test (about 10 minutes).** The same questions as your starting test, plus new ones. Then you'll see how much you've grown.
:::

:::illustration
src: images/celebration-phones.webp
alt: "Learners at the hub celebrating with their phones"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A happy group of young learners at a village hub holding up their phones and celebrating with a facilitator, warm golden light and confetti."
:::

:::tip
Take your time. If you get stuck, look back at the lesson or ask the tutor for a hint.
:::

:::try
type: project
instructions: "Complete each step on the practice phone. The computer ticks it when it's done."
steps:
  - id: "lock"
    text: "Set a screen lock, different from your money PIN."
    uses: "phone-sim"
    check: "pins_different"
  - id: "two-step"
    text: "Turn on WhatsApp two-step verification."
    uses: "phone-sim"
    check: "two_step_on:WhatsApp"
  - id: "data"
    text: "Turn on Data saver."
    uses: "phone-sim"
    check: "data_saver_on"
  - id: "send"
    text: "Send money to the right person, checking the name, and type the transaction code."
    uses: "money-sim"
    check: "answer_matches:transaction_code"
  - id: "record"
    text: "Record this week's money in and money out, and find the balance."
    uses: "money-sim"
    check: "record_rows>=3"
  - id: "scams"
    text: "Spot the scams in 4 new messages."
    uses: "spot-the-scam"
    check: "messages_classified_correctly"
success: "Project complete! Your phone is safer, your money is tracked, and you can spot scams."
:::

:::quiz
- q: "Where do you safely install new apps on an Android phone?"
  options: ["The Play Store", "Any link sent on WhatsApp", "A stranger's website", "I don't know yet"]
  answer: "The Play Store"
  why: "The Play Store checks apps for safety. Links from strangers can carry harmful apps."
  scored: "start"
- q: "Your phone says storage is full. What is a good first step?"
  options: ["Delete old videos and unused apps", "Buy a new phone", "Turn off the phone for a week", "I don't know yet"]
  answer: "Delete old videos and unused apps"
  why: "Videos and unused apps take most of the space."
  scored: "start"
- q: "Which uses the most data?"
  options: ["Watching videos", "Sending a short text message", "Reading an SMS", "I don't know yet"]
  answer: "Watching videos"
  why: "Videos use far more data than text."
  scored: "start"
- q: "Who should know your mobile money PIN?"
  options: ["Only you", "The agent", "Customer care staff", "I don't know yet"]
  answer: "Only you"
  why: "Your PIN is secret. No real agent or company staff will ever ask for it."
  scored: "start"
- q: "After you send money, how do you know it worked?"
  options: ["A confirmation SMS with a transaction code", "The other person says thank you", "Your phone vibrates", "I don't know yet"]
  answer: "A confirmation SMS with a transaction code"
  why: "The official confirmation message is your proof of payment."
  scored: "start"
- q: "Someone texts: \"I sent you money by mistake, please send it back.\" What do you do first?"
  options: ["Check your real balance and official messages", "Send the money back quickly", "Call the number and share your PIN", "I don't know yet"]
  answer: "Check your real balance and official messages"
  why: "Usually no money was sent. It's a common scam."
  scored: "start"
- q: "A job offer asks you to pay a registration fee first. What is it?"
  options: ["Probably a scam", "A normal step", "A good opportunity", "I don't know yet"]
  answer: "Probably a scam"
  why: "Real employers don't charge you to get a job."
  scored: "start"
- q: "What does two-step verification do?"
  options: ["Asks for a second check, like a code, when someone logs in", "Makes your phone faster", "Shares your password with friends", "I don't know yet"]
  answer: "Asks for a second check, like a code, when someone logs in"
  why: "Even if someone learns your password, they still need the second step."
  scored: "start"
- q: "What should you check before entering your mobile money PIN?"
  options: ["The receiver's name", "The weather", "Your battery"]
  answer: "The receiver's name"
  why: "It confirms you're paying the right person."
  scored: "new"
- q: "A message about money comes from a normal phone number. What is it?"
  options: ["Probably fake", "Official", "A bank alert"]
  answer: "Probably fake"
  why: "Official messages come from the official sender."
  scored: "new"
- q: "A customer shows a payment screenshot. What do you do?"
  options: ["Check your own phone for the official message", "Give the goods", "Ask for their PIN"]
  answer: "Check your own phone for the official message"
  why: "Screenshots can be faked."
  scored: "new"
- q: "At closing, cash plus mobile money should equal..."
  options: ["Today's sales", "Yesterday's sales", "The rent"]
  answer: "Today's sales"
  why: "If not, investigate the same day."
  scored: "new"
- q: "A caller from 'customer care' asks for your PIN. What do you do?"
  options: ["Hang up: it's a scam", "Tell them", "Send money"]
  answer: "Hang up: it's a scam"
  why: "Real staff never ask."
  scored: "new"
- q: "You were scammed. What should you do first?"
  options: ["Call your network's customer care quickly", "Wait", "Delete the messages"]
  answer: "Call your network's customer care quickly"
  why: "Fast action gives the best chance."
  scored: "new"
- q: "Which PIN is strongest?"
  options: ["A random number only you know", "1234", "Your birth year"]
  answer: "A random number only you know"
  why: "Avoid easy guesses."
  scored: "new"
- q: "Which is safe to post publicly?"
  options: ["Fresh tomatoes at your stall", "A photo of your ID", "That your house is empty"]
  answer: "Fresh tomatoes at your stall"
  why: "Keep personal details private."
  scored: "new"
:::

:::results
compare_with: "pms-w00-start"
show: ["Starting test score (out of 8) and check-up score on the same 8 questions", "New questions score (out of 8)", "Project steps completed (out of 6)"]
message_template: "You went from {start_score}/8 to {checkup_score}/8. Your phone is safer, your money is tracked, and you can spot scams. Well done!"
store: ["start_score", "checkup_score", "new_score", "project_steps"]
certificate:
  title: "Phones, Money and Safety Online"
  issued_by: "Jua Institute"
  requires: "final_score>=6 and capstone_steps>=5"
:::

:::tutor
Celebrate progress privately with each learner, then together as a group.
If a learner scores low, name the lessons to repeat. Never shame anyone.
Save every learner's starting and check-up scores.
:::
