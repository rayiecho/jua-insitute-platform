---
id: "gws-w01-m1"
course: "google-workspace"
week: 1
order: 1
title: "Your Google account and Drive"
goal: "You will sign in to your Google account safely and keep your files organised in folders in Google Drive."
duration_min: 25
status: "draft"
glossary:
  - en: "account"
    sw: "akaunti"
  - en: "sign in"
    sw: "ingia"
  - en: "sign out"
    sw: "toka"
  - en: "shared computer"
    sw: "kompyuta ya pamoja"
  - en: "apps"
    sw: "programu"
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
**Part 1: Your Google account and apps**
:::

:::text
Your Google account is like one key that opens many free tools:

- **Gmail** for email
- **Drive** to keep your files online
- **Docs** for writing, **Sheets** for numbers, **Slides** for presentations
- **Calendar** for plans, and **Forms** to collect answers

Everything is saved **online**, in your account. So you can open your work from any computer, at the hub, at school or at a cyber.

**To sign in:** open the browser, go to **google.com** and click **Sign in**. Type your email address, then your password.

**To find the apps:** click the **nine small dots** at the top right. This is the **Google apps** menu.
:::

:::illustration
src: images/hub-sign-in.webp
alt: "A young learner signing in on a shared hub computer, other learners waiting nearby"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young learner at a shared computer in a rural village hub, signing in while two other learners wait their turn on a wooden bench, morning light through the window."
:::

:::warning
The hub computers are **shared**. Always **sign out** when you finish: click your **profile picture** at the top right, then **Sign out**. If you forget, the next person can open your email and files.
:::

:::tip
When the browser asks "Save password?", click **Never** on a shared computer.
:::

:::try
type: drive-sim
mode: "account"
instructions: "Sign in, open two Google apps, then sign out safely."
start:
  signed_in: false
  account: "learner@example.com"
tasks:
  - id: "sign-in"
    text: "Sign in with the practice account learner@example.com."
    check: "signed_in"
  - id: "refuse-save"
    text: "The browser asks to save your password. Choose Never."
    check: "password_not_saved"
  - id: "open-drive"
    text: "Open the Google apps menu (nine dots) and open Drive."
    check: "app_opened:Drive"
  - id: "open-docs"
    text: "Use the apps menu again to open Docs."
    check: "app_opened:Docs"
  - id: "sign-out"
    text: "Click your profile picture and sign out."
    check: "signed_out"
:::

:::text
**Part 2: Google Drive: folders and files**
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
- q: "Where is the Google apps menu?"
  options: ["The nine small dots at the top right", "The Recycle Bin", "The Start button"]
  answer: "The nine small dots at the top right"
  why: "The nine dots open all your Google apps."
- q: "You finish your work at the hub. What must you always do?"
  options: ["Sign out of your account", "Turn off the monitor only", "Leave it open for the next person"]
  answer: "Sign out of your account"
  why: "Signing out keeps your email and files private."
- q: "How do you make a new folder in Drive?"
  options: ["Click New, then Folder", "Press the space bar", "Sign out and sign in"]
  answer: "Click New, then Folder"
  why: "The New button at the top left makes folders and adds files."
- q: "What does \"upload\" mean?"
  options: ["Copy a file from the computer into Drive", "Delete a file", "Print a file"]
  answer: "Copy a file from the computer into Drive"
  why: "Uploading puts a copy of your file online, in Drive."
:::

:::tutor
Many learners close the browser and think they have signed out. Show them the profile picture and the Sign out button.
Learners under 18 practise in the simulator only, unless a parent has given consent.
If a learner forgets their password, show "Forgot password?" and the recovery phone number from IT Fundamentals lesson 10.

Learners mix up the computer's Documents folder with Google Drive. Explain: Documents is on this computer only; Drive is online and follows you.
Dragging can be hard. Show the right-click, Organise, Move option.
Use the cupboard comparison: Drive is a cupboard you can open from any village.
:::
