---
id: "gws-w06-l18"
course: "google-workspace"
week: 6
order: 18
title: "Working on a sheet together"
goal: "You will share a sheet with the right roles and use version history to undo a mistake."
duration_min: 15
status: "draft"
glossary:
  - en: "version history"
    sw: "historia ya matoleo"
  - en: "restore"
    sw: "rejesha"
  - en: "treasurer"
    sw: "mweka hazina"
  - en: "members"
    sw: "wanachama"
---

:::video
script: video-script.md
:::

:::text
A group can keep **one** sheet that everyone sees, instead of many papers.

**Give the right role:**

- The **treasurer** updates the money: **Editor**.
- The **members** check the numbers: **Viewer**.

**Mistakes happen.** Someone may delete a row by accident. Google keeps every older version.

**To go back:** **File** → **Version history** → **See version history**. Click an older version on the right, check it, then click **Restore this version**.
:::

:::tip
Give the sheet a clear name and date, like **Umoja Chama 2026**, so members always open the right one.
:::

:::warning
Only one or two trusted people should be **Editors** of money records. Everyone else is a **Viewer**.
:::

:::try
type: sheets-sim
mode: "collaborate"
instructions: "Set up the chama sheet for the whole group, then fix a mistake (example data)."
start:
  title: "Umoja Chama 2026"
  rows:
    - ["Member", "Total paid (KSh)"]
    - ["Achieng Otieno", 12000]
    - ["Mary Akinyi", 10500]
    - ["Grace Wanjiru", 12200]
  history:
    - version: "Yesterday 6pm"
      note: "3 members"
    - version: "Today 9am"
      note: "Grace's row deleted by mistake"
tasks:
  - id: "editor"
    text: "Share the sheet with treasurer@example.com as Editor."
    uses: "drive-sim"
    check: "shared_with:treasurer@example.com=editor"
  - id: "viewer"
    text: "Share it with members@example.com as Viewer."
    uses: "drive-sim"
    check: "shared_with:members@example.com=viewer"
  - id: "history"
    text: "Grace's row was deleted this morning. Open File, Version history, See version history."
    check: "version_history_opened"
  - id: "restore"
    text: "Restore the version from Yesterday 6pm."
    check: "version_restored"
:::

:::quiz
- q: "Who should be Editor of the chama money sheet?"
  options: ["The treasurer only, or one or two trusted people", "Every member", "Anyone with the link"]
  answer: "The treasurer only, or one or two trusted people"
  why: "Fewer editors means fewer mistakes and more trust."
- q: "Someone deleted a row by mistake. How do you get it back?"
  options: ["File, Version history, restore an older version", "Type everything again from memory", "Delete the whole sheet"]
  answer: "File, Version history, restore an older version"
  why: "Google keeps older versions of your file."
- q: "Why is one shared sheet better than many paper copies?"
  options: ["Everyone sees the same, newest numbers", "It uses more paper", "Nobody can read it"]
  answer: "Everyone sees the same, newest numbers"
  why: "One shared sheet avoids confusion."
- q: "Where can you see earlier versions of a sheet?"
  options: ["File → Version history", "The Trash", "Gmail"]
  answer: "File → Version history"
  why: "You can restore an older version."
- q: "Members only need to read the chama sheet. Which role?"
  options: ["Viewer", "Editor", "Owner"]
  answer: "Viewer"
  why: "Only the treasurer edits."
- q: "Two people edit the same sheet at once. What happens?"
  options: ["Both see each other's changes live", "The sheet breaks", "Only the first person can type"]
  answer: "Both see each other's changes live"
  why: "That's the power of a shared sheet."
:::

:::tutor
Version history can feel scary. Show that restoring keeps the newer version too, in the history, so nothing is lost for ever.
Discuss trust: a shared sheet lets members check the numbers, which helps chamas avoid disputes.
Addresses are examples ending in @example.com.
:::
