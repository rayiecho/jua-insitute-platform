---
id: itf-w04-l12
course: it-fundamentals
week: 4
order: 12
title: Week 4 project and check-up test
goal: You will use everything from weeks 1 to 4 in one small project, then take a check-up test to see how much you have grown.
duration_min: 25
status: draft
type: assessment
compare_with: itf-w00-start
glossary:
  - en: project
    sw: mradi
  - en: test
    sw: mtihani
  - en: progress
    sw: maendeleo
  - en: certificate
    sw: cheti
---

:::video
script: video-script.md
:::

:::text
Congratulations! You have finished four weeks of learning. Today has two parts.

**Part 1: Your project (about 15 minutes)**
Use all your new skills together, step by step.

**Part 2: Check-up test (about 10 minutes)**
Answer the same questions as your starting test, plus some new ones. Then we show you how much you have grown.
:::

:::illustration
src: images/celebration.webp
alt: Learners at the Jua hub celebrating together, smiling and clapping
prompt: Generated scene in the Jua house style. A small group of young learners and a facilitator at the Jua hub celebrating, smiling and clapping, with gold confetti and the sun shining through the window. Warm flat illustration, soft gold and charcoal palette, no text, no brand logos.
:::

:::tip
Take your time. This is not about speed. If you get stuck, look back at the lesson, or ask the tutor for a hint.
:::

:::try
type: project
instructions: Complete each step. The computer ticks it when it's done.
steps:
  - id: folder
    text: "In Documents, create a folder with your name, for example Achieng Jua Work."
    uses: file-explorer-sim
    check: folder_exists:Documents/*
  - id: note
    text: "Open Notepad and type 3 sentences about yourself: your name, your village, and one thing you want to do with computers."
    uses: typing-trainer
    check: text_has_sentences>=3
  - id: save
    text: "Save the note in your new folder as About me."
    check: file_saved:Documents/*/About me.txt
  - id: search
    text: "In the browser, search for one skill or job you would like to learn about. Open a result you trust."
    uses: browser-sim
    check: clicked_safe_result
  - id: email
    text: "Write an email to your facilitator at info@juainstitute.tech. Subject: What I learned. Tell them the most useful thing you learned in 4 weeks."
    uses: email-sim
    must_include: ["to", "subject", "greeting", "message", "sign-off"]
    check: email_sent_valid
success: "Project complete! You used the computer, files, the internet and email all by yourself."
:::

:::quiz
# Part 2: check-up test.
# Questions marked scored: start repeat the scored starting-test questions word for word, so progress can be compared (score out of 8).
# The other questions are new, on weeks 2 to 4.
- q: Which part of the computer shows pictures and words?
  options: ["Keyboard", "Monitor", "Mouse", "I don't know yet"]
  answer: "Monitor"
  why: The monitor is the screen you look at.
  scored: start
- q: What do you use to move the arrow on the screen?
  options: ["Mouse", "Monitor", "Speaker", "I don't know yet"]
  answer: "Mouse"
  why: Moving the mouse on the table moves the arrow (pointer) on the screen.
  scored: start
- q: Which key makes a space between two words?
  options: ["Enter", "Space bar", "Shift", "I don't know yet"]
  answer: "Space bar"
  why: The space bar is the long key at the bottom of the keyboard.
  scored: start
- q: What is the safest way to turn off a computer?
  options: ["Pull out the plug", "Shut down from the Start menu", "Hold the power button", "I don't know yet"]
  answer: "Shut down from the Start menu"
  why: Shutting down properly saves your work and protects the computer.
  scored: start
- q: What is a folder on a computer used for?
  options: ["Keeping files organised", "Playing music", "Charging the computer", "I don't know yet"]
  answer: "Keeping files organised"
  why: Folders hold files, like a file holder in an office.
  scored: start
- q: What is a web browser?
  options: ["A program for visiting websites", "A type of keyboard", "A computer virus", "I don't know yet"]
  answer: "A program for visiting websites"
  why: Chrome and Edge are browsers. You use them to open websites.
  scored: start
- q: Someone sends you a message saying you won KSh 50,000 and asks for your M-Pesa PIN. What should you do?
  options: ["Send the PIN quickly", "Ignore it and never share your PIN", "Send half the PIN", "I don't know yet"]
  answer: "Ignore it and never share your PIN"
  why: This is a scam. Never share your PIN or password with anyone.
  scored: start
- q: What do you need to send an email?
  options: ["An email address", "A printer", "A radio", "I don't know yet"]
  answer: "An email address"
  why: An email address is like your postal address on the internet.
  scored: start
- q: You minimised a window. How do you bring it back?
  options: ["Click its icon on the taskbar", "Restart the computer", "Press the space bar"]
  answer: "Click its icon on the taskbar"
  why: A minimised window is still open, hidden in the taskbar.
  scored: new
- q: You deleted a file by mistake. Where can you get it back?
  options: ["The Recycle Bin", "The Calculator", "Nowhere, it is gone"]
  answer: "The Recycle Bin"
  why: Deleted files wait in the Recycle Bin until it is emptied.
  scored: new
- q: Which shortcut saves your work?
  options: ["Ctrl + S", "Ctrl + P", "Shift + Enter"]
  answer: "Ctrl + S"
  why: Hold Ctrl and press S to save in almost any app.
  scored: new
- q: Which search is best for finding the price of maize in Kisumu?
  options: ["maize price Kisumu", "please tell me everything about maize", "price"]
  answer: "maize price Kisumu"
  why: Short, clear keywords with the place give the best results.
  scored: new
- q: Which password is the strongest?
  options: ["MyGoatEats3Mangoes!", "123456", "Achieng2005"]
  answer: "MyGoatEats3Mangoes!"
  why: Long, mixed, and not your name or birthday.
  scored: new
- q: Which is the best email address for job applications?
  options: ["achieng.otieno@gmail.com", "sweetgirl254@gmail.com", "bigboss_money@gmail.com"]
  answer: "achieng.otieno@gmail.com"
  why: A serious address with your name looks professional.
  scored: new
- q: Which part of an email tells people what it is about before they open it?
  options: ["The subject", "The sign-off", "The paperclip"]
  answer: "The subject"
  why: The subject is the first thing people see in their inbox.
  scored: new
- q: How do you answer an email someone sent you?
  options: ["Click Reply", "Click Delete", "Write a new email to yourself"]
  answer: "Click Reply"
  why: Reply sends your answer back to the person who wrote to you.
  scored: new
:::

:::results
compare_with: itf-w00-start
show:
  - "Starting test score (out of 8) and check-up score on the same 8 questions"
  - "New questions score (out of 8)"
  - "Typing speed: week 1 lesson 3 vs. this week (words per minute)"
message_template: "In 4 weeks you went from {start_score}/8 to {checkup_score}/8, and your typing grew from {wpm_start} to {wpm_now} words per minute. Well done!"
store: ["start_score", "checkup_score", "new_score", "wpm_start", "wpm_now"]
:::

:::tutor
Keep the mood positive: this is a celebration of progress, not an exam to fear.
If a learner scores low, praise what they can now do and suggest which lessons to repeat. Never compare learners with each other in front of the group.
The project email goes to info@juainstitute.tech. Confirm that this inbox exists and is checked before launch, and reply to each learner if you can. A real reply means a lot.
Save every learner's starting and check-up scores; these numbers show funders and families what Jua achieves.
:::
