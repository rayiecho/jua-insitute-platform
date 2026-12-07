---
id: "gws-w01-l03"
course: "google-workspace"
week: 1
order: 3
title: "Sharing safely and finding files"
goal: "You will share a file as Viewer or Editor, check who can see it, and find files with search."
duration_min: 15
status: "draft"
glossary:
  - en: "share"
    sw: "shiriki"
  - en: "viewer"
    sw: "mtazamaji"
  - en: "editor"
    sw: "mhariri"
  - en: "access"
    sw: "ruhusa"
  - en: "search"
    sw: "tafuta"
---

:::video
script: video-script.md
:::

:::text
In Drive you can **share** a file with other people, without sending your password.

Click **Share**, type the person's email, and choose what they can do:

| Role | They can... |
|---|---|
| **Viewer** | Read only |
| **Commenter** | Read and leave comments |
| **Editor** | Read and change everything |

Under **General access**, **Restricted** means only the people you added can open it. **Anyone with the link** means anyone who gets the link.
:::

:::warning
Share as **Viewer** unless the person must edit. Never share your password, and check **General access** before you share something private.
:::

:::text
**Finding files:** type a word in **Search in Drive** at the top, for example **CV**, and press Enter. Drive shows every file with that word.
:::

:::tip
To see who can open a file, click **Share** and read the list of names. Remove anyone who no longer needs it.
:::

:::try
type: drive-sim
mode: "share"
instructions: "Share your CV safely with a mentor, then find a lost file."
start:
  folders:
    - name: "CV and Letters"
      files: ["My CV", "Job letter"]
    - name: "Chama"
      files: ["Contributions 2026"]
  shared:
    - file: "Contributions 2026"
      access: "anyone_with_link"
tasks:
  - id: "share-viewer"
    text: "Share My CV with mentor@example.com as Viewer."
    check: "shared_with:mentor@example.com=viewer"
  - id: "share-editor"
    text: "Share Job letter with mentor@example.com as Editor, so they can fix mistakes."
    check: "shared_with:mentor@example.com=editor"
  - id: "restrict"
    text: "Contributions 2026 is open to anyone with the link. Change General access to Restricted."
    check: "general_access:Contributions 2026=restricted"
  - id: "search"
    text: "Use Search in Drive to find the file with the word Contributions."
    check: "search_found:Contributions 2026"
:::

:::quiz
- q: "Your mentor should read your CV but not change it. Which role?"
  options: ["Viewer", "Editor", "Owner"]
  answer: "Viewer"
  why: "Viewers can read but not change the file."
- q: "What does Restricted mean under General access?"
  options: ["Only the people you added can open it", "Anyone on the internet can open it", "Nobody, not even you"]
  answer: "Only the people you added can open it"
  why: "Restricted keeps the file private to the people you chose."
- q: "Your friend asks for your password to see your CV. What do you do?"
  options: ["Share the file with them instead", "Send your password", "Write it on the hub wall"]
  answer: "Share the file with them instead"
  why: "Sharing gives access to one file. Your password must stay secret."
- q: "Which role lets someone change your file?"
  options: ["Editor", "Viewer", "Commenter"]
  answer: "Editor"
  why: "Viewers only read; commenters add comments."
- q: "How do you find a file fast in Drive?"
  options: ["Type a word from its name in the search bar", "Open every folder", "Restart the computer"]
  answer: "Type a word from its name in the search bar"
  why: "Clear names make search easy."
- q: "\"Anyone with the link\" means…"
  options: ["Anyone who has the link can open it", "Only you can open it", "Nobody can open it"]
  answer: "Anyone who has the link can open it"
  why: "Use it with care for private files."
:::

:::tutor
Learners often choose Editor for everyone. Ask: "Do they need to change it, or only read it?"
Explain "Anyone with the link" with a story: a link sent to one person can be forwarded to many.
The mentor address is an example; no real email is sent in the simulator.
:::
