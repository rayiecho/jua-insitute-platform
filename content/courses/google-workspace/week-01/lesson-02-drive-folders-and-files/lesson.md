---
id: "gws-w01-l02"
course: "google-workspace"
week: 1
order: 2
title: "Google Drive: folders and files"
goal: "You will create folders in Google Drive, add files, and move and rename them."
duration_min: 15
status: "draft"
glossary:
  - en: "upload"
    sw: "pakia"
  - en: "folder"
    sw: "folda"
  - en: "rename"
    sw: "badilisha jina"
  - en: "move"
    sw: "hamisha"
  - en: "online storage"
    sw: "hifadhi ya mtandaoni"
---

:::video
script: video-script.md
:::

:::text
**Google Drive** is your online cupboard. It keeps your files safe, even if the hub computer breaks.

It works like the folders you learned in IT Fundamentals, but **online**:

- **New** (top left) → **Folder**: makes a folder.
- **New** → **File upload**: adds a file from the computer to Drive.
- **Right-click** a file → **Rename**: gives it a new name.
- **Drag** a file onto a folder to move it. Or right-click → **Organise** → **Move**.
:::

:::tip
Make one folder for each part of your life, for example **CV and Letters**, **Chama** and **Shop**. You will always know where to look.
:::

:::try
type: drive-sim
mode: "files"
instructions: "Organise your job-hunting files in Drive."
start:
  folders: []
  computer_files: ["My CV.docx", "Letter to school.docx", "Photo of me.jpg"]
  drive_files: ["Untitled document"]
tasks:
  - id: "make-folder"
    text: "Create a folder called CV and Letters."
    check: "folder_exists:CV and Letters"
  - id: "upload"
    text: "Upload My CV.docx from the computer to Drive."
    check: "file_exists:My CV.docx"
  - id: "move-cv"
    text: "Move My CV.docx into the CV and Letters folder."
    check: "file_in_folder:My CV.docx>CV and Letters"
  - id: "rename"
    text: "Rename Untitled document to Job letter."
    check: "file_exists:Job letter"
  - id: "move-letter"
    text: "Move Job letter into the CV and Letters folder too."
    check: "file_in_folder:Job letter>CV and Letters"
:::

:::quiz
- q: "How do you make a new folder in Drive?"
  options: ["Click New, then Folder", "Press the space bar", "Sign out and sign in"]
  answer: "Click New, then Folder"
  why: "The New button at the top left makes folders and adds files."
- q: "What does \"upload\" mean?"
  options: ["Copy a file from the computer into Drive", "Delete a file", "Print a file"]
  answer: "Copy a file from the computer into Drive"
  why: "Uploading puts a copy of your file online, in Drive."
- q: "Why keep your CV in Drive and not only on the hub computer?"
  options: ["It stays safe online and you can open it anywhere", "It makes the CV longer", "Drive writes the CV for you"]
  answer: "It stays safe online and you can open it anywhere"
  why: "Drive keeps your files in your account, not on one computer."
- q: "Which button starts a new folder or file in Drive?"
  options: ["+ New", "Share", "Trash"]
  answer: "+ New"
  why: "+ New → Folder."
- q: "Where do deleted Drive files go first?"
  options: ["Trash (Bin)", "Gmail", "The calculator"]
  answer: "Trash (Bin)"
  why: "You can restore them from Trash for a while."
- q: "How do you move a file into a folder in Drive?"
  options: ["Drag it onto the folder, or right-click → Move", "Rename it", "Print it"]
  answer: "Drag it onto the folder, or right-click → Move"
  why: "Folders keep Drive tidy."
:::

:::tutor
Learners mix up the computer's Documents folder with Google Drive. Explain: Documents is on this computer only; Drive is online and follows you.
Dragging can be hard. Show the right-click, Organise, Move option.
Use the cupboard comparison: Drive is a cupboard you can open from any village.
:::
