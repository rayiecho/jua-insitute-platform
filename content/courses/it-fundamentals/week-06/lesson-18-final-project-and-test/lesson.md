---
id: itf-w06-l18
course: it-fundamentals
week: 6
order: 18
title: Final project, final test and certificate
goal: You will use everything from all six weeks in one final project, take the final test, see how much you have grown, and earn your certificate.
duration_min: 30
status: draft
type: assessment
compare_with: itf-w00-start
glossary:
  - en: final
    sw: mwisho
  - en: project
    sw: mradi
  - en: certificate
    sw: cheti
  - en: congratulations
    sw: hongera
---

:::video
script: video-script.md
:::

:::text
Six weeks ago, you started this course. Look how far you have come! Today has three parts.

**Part 1: Your final project (about 15 minutes).** Seven steps that use what you learned in all six weeks.

**Part 2: Your final test (about 10 minutes).** Some questions are the same as your starting test, so you can see how much you have grown. The others are new.

**Part 3: Your certificate.** Finish the project and score 6 or more out of 8 on the starting-test questions, and your certificate in IT Fundamentals is ready to print and share.
:::

:::illustration
src: images/final-project-day.webp
alt: Learners at the Jua hub proudly holding up their certificates, with the facilitator clapping
prompt: Generated scene in the Jua house style. A group of young Kenyan learners and an older woman learner at the Jua hub proudly holding up gold-edged certificates, the facilitator clapping, the computers behind them, gold confetti and warm sunlight through the window. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::tip
Take your time: this is not about speed. If you get stuck, look back at the lesson, or ask the tutor for a hint. You can take the test again if you need to.
:::

:::try
type: project
title: Your final project
instructions: Complete each step. The computer ticks it when it is done.
steps:
  - id: folder
    text: "In Documents, create a folder called My Final Project."
    check: folder_exists:Documents/My Final Project
  - id: note
    text: "Open Notepad and type 3 sentences: what you can do with a computer now, the lesson you liked most, and what you want to learn next."
    check: text_has_sentences>=3
  - id: save
    text: "Save the note in your new folder as My Jua story."
    check: file_saved:Documents/My Final Project/My Jua story.txt
  - id: backup
    text: "Back up your folder: copy it to the flash disk, then eject the flash disk safely."
    tasks:
      - id: copy
        text: "Copy My Final Project from Documents to USB Drive (E:)."
        check: backup_copied
      - id: eject
        text: "Eject the flash disk safely."
        check: usb_ejected
  - id: fix
    text: "Oh no, Paint has frozen! Close it with Task Manager."
    tasks:
      - id: frozen
        text: "Close the frozen Paint with Task Manager (Ctrl + Shift + Esc)."
        check: frozen_app_closed
  - id: secure
    text: "Lock your phone with a strong PIN."
    tasks:
      - id: lock
        text: "Open Settings and set a screen lock with a strong PIN."
        check: screen_lock_set
  - id: email
    text: "Write an email to your facilitator at info@juainstitute.tech. Subject: What I learned. Tell them what you can do now that you could not do before."
    must_include: ["to", "subject", "greeting", "message", "sign-off"]
    check: email_sent_valid
success: "Final project complete! Files, backups, fixing problems, safety and email: you did it all by yourself."
:::

:::quiz
# Part 2: final test.
# Questions marked scored: start repeat the scored starting-test questions word for word, so progress can be compared (score out of 8).
# The other questions are new, on weeks 5 and 6.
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
- q: Which phone PIN is the strongest?
  options: ["1234", "Your year of birth", "A 6-number PIN only you know"]
  answer: "A 6-number PIN only you know"
  why: Long, and not something others can guess.
  scored: new
- q: Someone calls saying they are from Safaricom and asks for the code you just received. What do you do?
  options: ["Read them the code", "Hang up and never share the code", "Send it by SMS instead"]
  answer: "Hang up and never share the code"
  why: Safaricom, Google and banks never ask for your code. Anyone who asks is a thief.
  scored: new
- q: A friend gives you a flash disk from a cyber café. What do you do first?
  options: ["Scan it with Microsoft Defender", "Open every file on it", "Install the programs on it"]
  answer: "Scan it with Microsoft Defender"
  why: Flash disks used on many computers often carry viruses.
  scored: new
- q: A web page says "Your computer is infected! Call 0800 123 456 now." What do you do?
  options: ["Close the tab", "Call the number", "Pay to remove the virus"]
  answer: "Close the tab"
  why: It is a fake warning. Real Windows never shows a number to call.
  scored: new
- q: Which of these should you keep private?
  options: ["Your ID number", "Your new computer skills", "Your shop's opening hours"]
  answer: "Your ID number"
  why: An ID number can be used to steal your identity.
  scored: new
- q: An app says "Not Responding" and will not close. What can you use?
  options: ["Task Manager (Ctrl + Shift + Esc)", "Pull out the plug", "Hit the keyboard hard"]
  answer: "Task Manager (Ctrl + Shift + Esc)"
  why: Task Manager closes just the frozen app, and your other work stays safe.
  scored: new
- q: Which of these is a backup?
  options: ["A second copy of your folder on a flash disk", "Deleting old files", "A new password"]
  answer: "A second copy of your folder on a flash disk"
  why: A backup is a second copy of your work in another place.
  scored: new
- q: Why should you click Eject before pulling out a flash disk?
  options: ["So the files are not damaged", "To delete the files", "To charge the flash disk"]
  answer: "So the files are not damaged"
  why: Pulling it out while files are copying can break them.
  scored: new
:::

:::results
compare_with: itf-w00-start
show:
  - "Starting test score (out of 8) and final score on the same 8 questions"
  - "New questions score (out of 8)"
  - "Final project steps completed (out of 7)"
message_template: "Six weeks ago you scored {start_score}/8. Today you scored {final_score}/8, and you completed {capstone_steps} of the 7 final project steps. You can now use a computer with confidence. Hongera!"
store: ["start_score", "final_score", "new_score", "capstone_steps"]
certificate:
  title: "IT Fundamentals"
  issued_by: "Jua Institute"
  requires: "final_score>=6 and capstone_steps>=7"
:::

:::share
You did it! Now help someone else start. Who do you know who has never used a computer, and would love to learn? Tell them about Jua, and bring them along to the hub.
:::

:::tutor
Celebrate! This is the end of IT Fundamentals. Read each learner's progress to them privately, then congratulate the whole group together.
If a learner does not reach the certificate yet, focus on how far they have come. Suggest the lessons to repeat, and let them take the test again when they are ready.
The project email goes to info@juainstitute.tech. Reply to each learner if you can: a real reply means a lot.
Invite every learner who earns the certificate to continue with Google Workspace, and to bring a friend to the hub.
:::
