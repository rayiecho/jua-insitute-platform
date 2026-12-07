---
id: itf-w06-l16
course: it-fundamentals
week: 6
order: 16
title: Fixing common problems
goal: You will fix a frozen app, a lost internet connection and missing sound yourself, and ask for help clearly when you need it.
duration_min: 15
status: draft
glossary:
  - en: frozen / not responding
    sw: imekwama
  - en: restart
    sw: washa upya
  - en: connection
    sw: muunganisho
  - en: sound
    sw: sauti
  - en: problem
    sw: tatizo
---

:::video
script: video-script.md
:::

:::text
Most computer problems are small, and you can fix them yourself. A good fixer stays calm, looks carefully, and tries the simple things first.
:::

:::illustration
src: images/fixing-together.webp
alt: A learner and a facilitator at the hub looking at a computer screen together, calmly fixing a problem
prompt: Generated scene in the Jua house style. A young Kenyan learner and a smiling facilitator side by side at a hub computer, the learner pointing at the screen, a small gold wrench and gear icon floating above them. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::text
| Problem | What to try |
|---|---|
| **An app is frozen** ("Not Responding") | Wait 30 seconds. Still frozen? Press **Ctrl + Shift + Esc** to open **Task Manager**, click the app, then click **End task**. |
| **No internet** | Click the network icon near the clock. Is **Airplane mode** on? Turn it off. Is **Wi-Fi** off? Turn it on and choose your network. Still nothing? Check your data bundle, or that the router is on. |
| **No sound** | Click the speaker icon near the clock. Is it muted (🔇)? Unmute it and turn the volume up. Are headphones plugged in? The sound may be going there. |
| **The screen is black** | Is the monitor's power light on? Are the cables pushed in firmly? Press a key or move the mouse: the computer may be asleep. |
| **Everything is slow or strange** | Save your work and **restart**: Start › Power › Restart. Restarting fixes many problems. |
:::

:::illustration
src: images/task-manager.webp
alt: A frozen Paint window and Task Manager, with Paint marked 1 and End task marked 2, and the keys Ctrl + Shift + Esc
:::

:::illustration
src: images/quick-settings.webp
alt: The network and sound panel near the clock, with the icons marked 1, Airplane mode marked 2, Wi-Fi marked 3 and the volume marked 4
:::

:::warning
**Never pull out the plug** to fix a problem. You can lose your work and damage the computer. Use **End task** for one app, or **Start › Power › Restart** for the whole computer.
:::

:::text
**Asking for help, the right way**

When you cannot fix it, ask for help, and give three facts:
1. **What were you doing?** "I was saving my CV in Notepad."
2. **What do you see?** The exact message. Take a photo of the screen with your phone.
3. **What have you tried?** "I waited, then I restarted."

A clear question gets a fast answer.
:::

:::try
type: pc-fix-sim
instructions: Three problems are waiting on this hub computer. Fix them one by one.
tasks:
  - id: frozen
    text: "Paint is frozen. Close it with Task Manager (Ctrl + Shift + Esc, or right-click the taskbar)."
    check: frozen_app_closed
  - id: internet
    text: "There is no internet. Click the network icon near the clock and get back online on the Jua Hub network."
    check: internet_fixed
  - id: sound
    text: "There is no sound. Turn the sound back on."
    check: sound_fixed
success: "Three problems, three fixes, all by yourself. You are becoming the person others ask for help!"
:::

:::quiz
- q: An app says "Not Responding" and will not close. What can you use?
  options: ["Task Manager (Ctrl + Shift + Esc)", "Pull out the plug", "Hit the keyboard hard"]
  answer: "Task Manager (Ctrl + Shift + Esc)"
  why: Task Manager closes just the frozen app. The rest of your work stays safe.
- q: There is no internet and you see a small aeroplane near the clock. What is wrong?
  options: ["Airplane mode is on", "The mouse is broken", "The screen is too dark"]
  answer: "Airplane mode is on"
  why: Airplane mode switches off Wi-Fi. Turn it off to get back online.
- q: Which fix solves many problems?
  options: ["Restart from Start › Power › Restart", "Pull out the plug", "Buy a new computer"]
  answer: "Restart from Start › Power › Restart"
  why: Restarting properly clears many small problems and keeps your saved work safe.
- q: Which is the best way to ask for help?
  options: ["I was saving my CV and this message appeared. I already restarted.", "It's broken.", "Help!"]
  answer: "I was saving my CV and this message appeared. I already restarted."
  why: "What you did, what you see, and what you tried: a clear question gets a fast answer."
- q: "There is no sound. What do you check first?"
  options: ["Whether the speaker icon is muted", "Whether the keyboard is clean", "The Recycle Bin"]
  answer: "Whether the speaker icon is muted"
  why: "Unmute it and turn the volume up."
- q: "Headphones are plugged in and the speakers are silent. Why?"
  options: ["The sound is going to the headphones", "The computer is broken", "The internet is off"]
  answer: "The sound is going to the headphones"
  why: "Unplug them to hear the speakers."
- q: "The screen is black but the computer is on. What might wake it?"
  options: ["Press a key or move the mouse", "Buy a new monitor", "Pull out the cables"]
  answer: "Press a key or move the mouse"
  why: "The computer may be asleep."
- q: "Which keys open Task Manager?"
  options: ["Ctrl + Shift + Esc", "Ctrl + S", "Alt + Tab"]
  answer: "Ctrl + Shift + Esc"
  why: "Then click the app and End task."
- q: "Everything is slow. Which simple fix often helps?"
  options: ["Save your work and restart the computer", "Buy a new computer", "Delete all your files"]
  answer: "Save your work and restart the computer"
  why: "A restart fixes many problems."
- q: "How should a good fixer start?"
  options: ["Stay calm and try the simple things first", "Pull out all the cables", "Hit the computer"]
  answer: "Stay calm and try the simple things first"
  why: "Most problems are small."
:::

:::tutor
Encourage learners to try before they ask. Praise calm, step-by-step thinking more than speed.
At the hub, real problems are teaching moments: when a computer freezes or loses the internet, let a learner fix it with the class watching.
Some learners fear "breaking" the computer. Reassure them: End task and Restart are safe; pulling the plug is not.
Help them practise the three-facts question (doing, seeing, tried) whenever they ask you for help.
:::
