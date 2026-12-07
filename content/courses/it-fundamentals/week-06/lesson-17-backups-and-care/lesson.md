---
id: itf-w06-l17
course: it-fundamentals
week: 6
order: 17
title: Backups and caring for your computer
goal: You will back up a folder to a flash disk, eject it safely, and know how to protect a computer from power, dust, heat and water.
duration_min: 15
status: draft
glossary:
  - en: backup
    sw: nakala ya akiba
  - en: copy
    sw: nakili
  - en: paste
    sw: bandika
  - en: eject
    sw: ondoa kwa usalama
  - en: power surge
    sw: mshtuko wa umeme
---

:::video
script: video-script.md
:::

:::text
A **backup** is a second copy of your work, kept in another place.

Computers break. Phones get stolen. Viruses lock files. Power cuts happen in the middle of work. With a backup, your CV, your photos and your records are still safe.
:::

:::illustration
src: images/computer-care.webp
alt: A tidy hub desk with a computer under a dust cover, a surge protector on the floor, a flash disk and a cup of tea kept on a separate table
prompt: Generated scene in the Jua house style. A tidy desk at the Jua hub at the end of the day: a computer with a cloth dust cover half on, a surge protector plugged in on the floor, a flash disk on the desk, and a cup of chai kept safely on a separate side table. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::text
**Where to keep a backup**

- A **flash disk** that you keep safe at home
- **Google Drive**, online (you learn this in the Google Workspace course)

Important files should always be in **two places**.

**How to copy a folder to a flash disk**

1. Plug in the flash disk and open **File Explorer**.
2. In **Documents**, right-click your folder and choose **Copy**.
3. Click the flash disk on the left, for example **USB Drive (E:)**.
4. Right-click an empty space and choose **Paste**.
:::

:::illustration
src: images/copy-to-flash.webp
alt: File Explorer with the folder's Copy command marked 1, USB Drive (E:) marked 2, and Paste marked 3
:::

:::text
**Eject before you pull it out.** Click the flash disk icon near the clock (or right-click the drive) and choose **Eject**. Wait for **"Safe to remove hardware"**. Pulling it out while files are still copying can break them.
:::

:::illustration
src: images/eject-safely.webp
alt: The flash disk icon near the clock marked 1, the Eject menu marked 2, and the Safe to remove hardware message marked 3
:::

:::text
**Caring for your computer**

| Danger | What to do |
|---|---|
| **Power surges and storms** | Use a surge protector or stabiliser. In a thunderstorm, shut down and unplug. |
| **Water and food** | Keep drinks and food away from the keyboard. Wet hands off too. |
| **Dust** | Cover the computer when it is not in use. Wipe the screen gently with a dry, soft cloth. |
| **Heat** | Keep the air vents open. Never use a laptop on a bed or a cushion. |
| **Falls and knocks** | Carry laptops closed, with two hands. Keep cables where nobody trips. |

At the end of the day: save your work, **shut down properly**, then switch off at the wall.
:::

:::try
type: pc-fix-sim
instructions: Achieng's folder "Jua Work" is only on this computer. Give it a second home.
folder: Jua Work
tasks:
  - id: copy
    text: "Open File Explorer. Copy the folder Jua Work from Documents to the USB Drive (E:)."
    check: backup_copied
  - id: eject
    text: "Eject the flash disk safely before you pull it out."
    check: usb_ejected
success: "Jua Work is now in two places, and the flash disk was removed safely. That's a real backup!"
:::

:::quiz
- q: What is a backup?
  options: ["A second copy of your work in another place", "Deleting old files", "A new password"]
  answer: "A second copy of your work in another place"
  why: If one copy is lost, the other is still safe.
- q: Why should you click Eject before pulling out a flash disk?
  options: ["So the files are not damaged", "To delete the files", "To charge the flash disk"]
  answer: "So the files are not damaged"
  why: Pulling it out while files are copying can break them.
- q: A thunderstorm is coming. What do you do with the computer?
  options: ["Save, shut down and unplug it", "Keep working, it is fine", "Cover it with a wet cloth"]
  answer: "Save, shut down and unplug it"
  why: Lightning can send a power surge through the cable and destroy the computer.
- q: Where should you NOT put a laptop while it is on?
  options: ["On a bed or a cushion", "On a hard, flat table", "On a desk near a window"]
  answer: "On a bed or a cushion"
  why: Soft things block the air vents and the laptop overheats.
- q: "Where can you keep a backup?"
  options: ["On a flash disk or in Google Drive", "Only on the same computer", "In the Recycle Bin"]
  answer: "On a flash disk or in Google Drive"
  why: "A backup must be in another place."
- q: "How do you copy a folder to a flash disk?"
  options: ["Right-click → Copy, open the flash disk, right-click → Paste", "Drag it into the Recycle Bin", "Rename it \"flash\""]
  answer: "Right-click → Copy, open the flash disk, right-click → Paste"
  why: "Then eject the flash disk before pulling it out."
- q: "Why keep important files in two places?"
  options: ["Computers break, phones get stolen and viruses lock files", "It makes files smaller", "Gmail requires it"]
  answer: "Computers break, phones get stolen and viruses lock files"
  why: "With a backup, your work is still safe."
- q: "How do you keep the keyboard working well?"
  options: ["Keep food and drinks away from it", "Wash it with water", "Never use it"]
  answer: "Keep food and drinks away from it"
  why: "Crumbs and spills damage keys."
- q: "What should you do with the computer in a thunderstorm?"
  options: ["Shut it down and unplug it", "Keep working", "Move it outside"]
  answer: "Shut it down and unplug it"
  why: "Lightning can damage it through the power line."
- q: "Where should a laptop NOT be while it is on?"
  options: ["On a bed or cushion", "On a table", "On a desk"]
  answer: "On a bed or cushion"
  why: "It blocks the air and the laptop gets too hot."
:::

:::tutor
Rural power is often unstable. Show learners the hub's surge protector or stabiliser and explain why every computer is plugged into it.
Ask learners where their most important files are today. Most will say "only on my phone". Encourage a second copy.
If a learner owns a flash disk, help them back up their week 2 and week 4 work for real.
Link to Google Workspace: Google Drive is an online backup, and learners can set it up in the next course.
:::
