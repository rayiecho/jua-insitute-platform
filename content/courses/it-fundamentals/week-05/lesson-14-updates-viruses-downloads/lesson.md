---
id: itf-w05-l14
course: it-fundamentals
week: 5
order: 14
title: Updates, viruses and safe downloads
goal: You will install updates, scan a flash disk for viruses, and recognise and close a fake virus warning.
duration_min: 15
status: draft
glossary:
  - en: virus
    sw: virusi
  - en: update
    sw: sasisho
  - en: flash disk
    sw: diski ya flash
  - en: download
    sw: pakua
  - en: warning
    sw: onyo
---

:::video
script: video-script.md
:::

:::text
A **virus** (also called **malware**) is a harmful program. It can steal your passwords, lock or delete your files, or make the computer very slow.

Viruses usually come in through:

- **Flash disks** that have been used in many computers, like at a cyber café
- **Free downloads** from unknown websites: "free movies", "free full version", "cracked" programs
- **Fake warnings** that pop up in the browser
- **Attachments** in emails from people you do not know
:::

:::illustration
src: images/cyber-cafe-flash.webp
alt: A learner at a cyber café holding a flash disk and stopping to think before plugging it in
prompt: Generated scene in the Jua house style. A young Kenyan man in a small busy cyber café, holding a flash disk near the computer and pausing to think, a small gold shield floating above the computer. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::text
**Three habits that keep viruses out**

**1. Update.** Updates fix the holes that viruses use to get in. Open **Start › Settings › Windows Update**, click **Download & install**, then **Restart now** when it asks. Save your work before you restart. On your phone, update your apps from the Play Store.
:::

:::illustration
src: images/windows-update.webp
alt: The Windows Update page with Download and install marked 1 and Restart now marked 2
:::

:::text
**2. Scan every flash disk before you open it.** In **File Explorer**, right-click the flash disk (for example **USB Drive (E:)**) and choose **Scan with Microsoft Defender**. On some computers you first click **Show more options**. If a threat is found, click **Remove threats**.
:::

:::illustration
src: images/scan-flash-disk.webp
alt: File Explorer with the USB drive marked 1, the right-click menu with Scan with Microsoft Defender marked 2, and Remove threats marked 3
:::

:::text
**3. Download only from places you trust:** the Microsoft Store, the Google Play Store, or the real website of the company that makes the program. Never install "cracked" or "free full version" programs: they very often carry viruses.
:::

:::warning
**Fake warnings.** A web page that shouts **"Your computer is infected! Call this number now"** is a trick. The real Windows Security never shows a phone number to call and never asks you to pay. Do not click anything on the page: just **close the tab** with ✕. If it will not close, close the whole browser.
:::

:::illustration
src: images/fake-virus-warning.webp
alt: A browser showing a fake virus warning with a phone number, its buttons crossed out, and the tab's close button marked 1
:::

:::try
type: pc-fix-sim
instructions: This hub computer needs your help. Fix each problem, the safe way.
tasks:
  - id: update
    text: "Install the waiting updates: Start › Settings › Windows Update. Restart when it asks."
    check: updates_installed
  - id: scan
    text: "A flash disk from a cyber café is plugged in. Open File Explorer, right-click USB Drive (E:) and scan it. Remove any threat."
    check: usb_scanned
  - id: popup
    text: "A scary warning has appeared in the browser. Deal with it the safe way."
    check: fake_popup_closed
success: "The computer is up to date, the flash disk is clean, and the fake warning got nothing from you. Well done!"
:::

:::quiz
- q: Why should you install updates?
  options: ["They fix holes that viruses use to get in", "They make the screen brighter", "They delete your files"]
  answer: "They fix holes that viruses use to get in"
  why: Updates close the security holes that viruses use.
- q: A friend gives you a flash disk from a cyber café. What do you do first?
  options: ["Scan it with Microsoft Defender", "Open every file on it", "Install the programs on it"]
  answer: "Scan it with Microsoft Defender"
  why: Flash disks used on many computers often carry viruses. Scan before you open.
- q: A web page says "Your computer is infected! Call 0800 123 456 now." What do you do?
  options: ["Close the tab", "Call the number", "Pay to remove the virus"]
  answer: "Close the tab"
  why: It is a fake warning. Real Windows Security never shows a number to call.
- q: Which is the safest place to get a new app for your phone?
  options: ["The Google Play Store", "A link in a WhatsApp group", "A website offering it free, cracked"]
  answer: "The Google Play Store"
  why: Official stores check apps for viruses. Cracked apps often carry them.
- q: "What is malware?"
  options: ["A harmful program, like a virus", "A kind of keyboard", "A website address"]
  answer: "A harmful program, like a virus"
  why: "It can steal passwords or lock your files."
- q: "What should you do before Windows restarts to install updates?"
  options: ["Save your work", "Pull out the plug", "Delete your files"]
  answer: "Save your work"
  why: "Restarting closes your apps."
- q: "An email from a stranger has an attachment. What is the risk?"
  options: ["It may carry a virus", "None: attachments are always safe", "It will speed up your computer"]
  answer: "It may carry a virus"
  why: "Don't open attachments from people you don't know."
:::

:::tutor
Flash disks from cyber cafés are the most common way viruses reach hub computers. Make scanning a habit at the hub: no flash disk is opened before it is scanned.
On Windows 11, Scan with Microsoft Defender is under Show more options in the right-click menu. On Windows 10 it is in the first menu.
If a learner has already called a number from a fake warning or paid someone, do not shame them. Help them change their passwords, and tell the hub coordinator.
Updates can be large. At the hub, schedule them for times when data is cheaper or the hub is closed.
:::
