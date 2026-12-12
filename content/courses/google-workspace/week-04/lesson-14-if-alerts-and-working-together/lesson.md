---
id: "gws-w04-m4"
course: "google-workspace"
week: 4
order: 14
title: "IF, colour alerts and working together"
goal: "You will use IF and colour alerts to spot important numbers, and work on one sheet with others."
duration_min: 25
status: "draft"
glossary:
  - en: "condition"
    sw: "sharti"
  - en: "alert"
    sw: "tahadhari"
  - en: "paid"
    sw: "amelipa"
  - en: "not paid"
    sw: "hajalipa"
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
**Part 1: IF and colour alerts**
:::

:::text
**IF** lets Sheets decide for you. It asks a question, then gives one answer if yes and another if no.

**=IF(B2>=1000, "Paid", "Not paid")**

Read it like this: "If B2 is **1,000 or more**, write **Paid**. If not, write **Not paid**."

**Colour alerts (conditional formatting):** select the cells → **Format** → **Conditional formatting** → under **Format cells if** choose **Text is exactly**, type **Not paid**, and choose a **red** fill → **Done**. Now every Not paid turns red, by itself.
:::

:::tip
The words inside IF need quote marks: **"Paid"**. Numbers don't.
:::

:::warning
Chama money records are private. Share them only with the people who need them.
:::

:::try
type: sheets-sim
instructions: "Check who has paid this month's chama contribution of KSh 1,000 (example data)."
start:
  title: "Chama December"
  rows:
    - ["Member", "Paid (KSh)", "Status"]
    - ["Achieng Otieno", 1000, ""]
    - ["Mary Akinyi", 500, ""]
    - ["Grace Wanjiru", 1000, ""]
    - ["Halima Said", 0, ""]
    - ["Esther Chebet", 1200, ""]
tasks:
  - id: "if"
    text: "In C2 type =IF(B2>=1000, \"Paid\", \"Not paid\")"
    check: "formula_contains:C2=IF"
  - id: "fill"
    text: "Fill the formula down to C6."
    check: "cell_equals:C5=Not paid"
  - id: "colour"
    text: "Add conditional formatting so Not paid turns red in C2 to C6."
    check: "conditional_format:C2:C6"
  - id: "fix"
    text: "Mary pays the rest. Change B3 to 1000 and watch her status change."
    check: "cell_equals:C3=Paid"
:::

:::text
**Part 2: Working on a sheet together**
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
- q: "What does =IF(B2>=1000, \"Paid\", \"Not paid\") write when B2 is 500?"
  options: ["Not paid", "Paid", "500"]
  answer: "Not paid"
  why: "500 is less than 1,000, so the answer is the second one."
- q: "What does conditional formatting do?"
  options: ["Changes a cell's colour when a rule is true", "Deletes empty cells", "Sends an email"]
  answer: "Changes a cell's colour when a rule is true"
  why: "Colours make problems easy to spot."
- q: "Who should be Editor of the chama money sheet?"
  options: ["The treasurer only, or one or two trusted people", "Every member", "Anyone with the link"]
  answer: "The treasurer only, or one or two trusted people"
  why: "Fewer editors means fewer mistakes and more trust."
- q: "Someone deleted a row by mistake. How do you get it back?"
  options: ["File, Version history, restore an older version", "Type everything again from memory", "Delete the whole sheet"]
  answer: "File, Version history, restore an older version"
  why: "Google keeps older versions of your file."
:::

:::tutor
Read IF formulas aloud as a question: "Is B2 at least 1,000? Yes: Paid. No: Not paid."
Common errors: missing quote marks, using curly quotes copied from a phone, or a missing bracket.
Remind learners that real chama records are private. Names and amounts here are examples.

Version history can feel scary. Show that restoring keeps the newer version too, in the history, so nothing is lost for ever.
Discuss trust: a shared sheet lets members check the numbers, which helps chamas avoid disputes.
Addresses are examples ending in @example.com.
:::
