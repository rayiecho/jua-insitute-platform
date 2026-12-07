---
id: itf-w02-l05
course: it-fundamentals
week: 2
order: 5
title: Files and folders
goal: You will create, rename, move and delete files and folders, and get back something you deleted.
duration_min: 15
status: draft
glossary:
  - en: file
    sw: faili
  - en: folder
    sw: folda
  - en: rename
    sw: badilisha jina
  - en: move
    sw: hamisha
  - en: delete
    sw: futa
  - en: Recycle Bin
    sw: pipa la taka
---

:::video
script: video-script.md
:::

:::text
Everything you make on a computer is saved as a **file**: a letter, a photo, a list of prices.

A **folder** holds files together, like a box file in an office or a cupboard with shelves. Folders keep your work tidy, so you can find it fast.

You find files and folders in an app called **File Explorer**. Its icon looks like a yellow folder on the taskbar.
:::

:::illustration
src: images/folders-cabinet.webp
alt: A cupboard with labelled box files next to a computer screen showing matching folders
prompt: Generated scene in the Jua house style. A simple wooden cupboard with three labelled box files, next to a computer screen showing three matching yellow folders. Shows that folders on a computer work like box files. Warm flat illustration, soft gold and charcoal palette, no text, no brand logos.
:::

:::text
**Five things to do with files and folders**

| To... | Do this |
|---|---|
| Create a folder | Right-click an empty space → **New** → **Folder**, then type a name and press Enter |
| Rename | Right-click it → **Rename**, type the new name, press Enter |
| Move | Drag it and drop it onto a folder |
| Delete | Click it once, then press **Delete** on the keyboard |
| Get it back | Open the **Recycle Bin**, right-click the item → **Restore** |
:::

:::tip
Give files clear names, like **Market prices November** instead of **Document1**. You will thank yourself later!
:::

:::warning
Deleted items wait in the Recycle Bin. If someone empties the Recycle Bin, they are gone forever.
:::

:::try
type: file-explorer-sim
mode: explorer
instructions: You are organising files for a small shop. Follow the steps.
start:
  folders:
    - name: "Documents"
      files: ["Market prices.txt", "Letter to chief.txt", "Shop photo.jpg", "Document1.txt"]
  recycle_bin: []
tasks:
  - id: create-folder
    text: "Inside Documents, create a new folder called My Shop."
    check: folder_exists:Documents/My Shop
  - id: rename-file
    text: "Rename Document1.txt to Customer list.txt."
    check: file_exists:Documents/Customer list.txt
  - id: move-prices
    text: "Move Market prices.txt into the My Shop folder."
    check: file_exists:Documents/My Shop/Market prices.txt
  - id: move-photo
    text: "Move Shop photo.jpg into the My Shop folder."
    check: file_exists:Documents/My Shop/Shop photo.jpg
  - id: delete-letter
    text: "Delete Letter to chief.txt."
    check: in_recycle_bin:Letter to chief.txt
  - id: restore-letter
    text: "Oops! You still need the letter. Restore it from the Recycle Bin."
    check: file_exists:Documents/Letter to chief.txt
:::

:::quiz
- q: What is a folder used for?
  options: ["Keeping files together and tidy", "Making the computer faster", "Typing letters"]
  answer: "Keeping files together and tidy"
  why: A folder holds files, like a box file in an office.
- q: How do you create a new folder?
  options: ["Right-click, then New, then Folder", "Press the space bar twice", "Turn the computer off and on"]
  answer: "Right-click, then New, then Folder"
  why: Right-clicking an empty space shows the New menu.
- q: You deleted a file by mistake. Where can you find it?
  options: ["In the Recycle Bin", "In the Calculator", "It is gone forever"]
  answer: "In the Recycle Bin"
  why: Deleted files wait in the Recycle Bin until it is emptied.
- q: "How do you rename a file?"
  options: ["Right-click it → Rename, type the new name, press Enter", "Delete it and make a new one", "Double-click it three times"]
  answer: "Right-click it → Rename, type the new name, press Enter"
  why: "Rename keeps the file and changes its name."
- q: "How do you move a file into a folder?"
  options: ["Drag it and drop it onto the folder", "Press Shift", "Right-click the desktop"]
  answer: "Drag it and drop it onto the folder"
  why: "Hold the left button, move, let go."
- q: "Which app shows your files and folders?"
  options: ["File Explorer", "Calculator", "Notepad"]
  answer: "File Explorer"
  why: "Its icon is a yellow folder on the taskbar."
:::

:::tutor
Learners often lose files because they do not know where they saved them. Keep repeating: "Every file lives in a folder."
Moving by dragging needs a steady hand. If dragging is hard, show right-click → Cut, then right-click inside the folder → Paste.
Never empty the Recycle Bin on hub computers during lessons.
Use local comparisons: a folder is like a box file at the chief's office, or a basket that keeps the same things together.
:::
