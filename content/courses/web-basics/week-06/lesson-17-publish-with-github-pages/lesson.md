---
id: "web-w06-l17"
course: "web-basics"
week: 6
order: 17
title: "Publish your site for free (GitHub Pages)"
goal: "You will create a GitHub account, upload your site, and publish it with GitHub Pages."
duration_min: 15
status: "draft"
glossary:
  - en: "publish"
    sw: "chapisha"
  - en: "account"
    sw: "akaunti"
  - en: "repository"
    sw: "hazina ya msimbo"
  - en: "upload"
    sw: "pakia"
---

:::video
script: video-script.md
:::

:::text
**GitHub** is a free website where developers store code. **GitHub Pages** turns a folder of HTML, CSS and JavaScript into a **real website**, for free. You get a link like `https://aline-uwase.github.io` that anyone can open on their phone.

**Before you start: get your files out of Jua**

1. In the code editor, press **.zip**. A file like `my-website.zip` downloads to your **Downloads** folder.
2. Open Downloads, **right-click** the .zip and choose **Extract All** (on a Mac, double-click it). You now have a normal folder with **index.html**, **style.css** and **script.js** inside.

**Publish it**

1. Go to **github.com** and **Sign up**. Choose a professional username (for example `aline-uwase`). Use a strong password and turn on two-step verification.
2. Click **+** → **New repository**. Name it **`yourusername.github.io`**. Your username is the name at the top left of GitHub: if it is `aline-uwase`, the name is `aline-uwase.github.io`. Copy it exactly, with no extra dots or spaces, in small letters. (With any other name, your site ends up at a longer address.) Choose **Public**. Click **Create repository**.
3. Your new repository is empty, so GitHub shows a **Quick setup** box. In it, click the link **uploading an existing file**. Drag in the files from the folder you extracted: **index.html**, **style.css**, **script.js** and the **images** folder if you have one. Upload the files themselves, not the .zip.
4. Write a short message like "First version" and click **Commit changes**.
5. Go to **Settings** → **Pages**. Check that the source is **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
6. Wait 1–2 minutes, then open **https://yourusername.github.io**. Your site is live 🎉

**Your link**

That address, **https://yourusername.github.io**, is your shareable link. Copy it from the browser's address bar. Send it on WhatsApp, put it on your CV, and paste it into your final project in the last lesson.

**To update:** open your repository, click **Add file** → **Upload files** (this button appears once the repository has files), drop in the changed file with the same name, and commit. Every version is saved.

⚠️ Public means **anyone can see** your files. Never upload passwords or private information.
:::

:::illustration
src: images/publish.webp
alt: "A young man celebrating as his website goes live"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at a hub computer throwing his arms up in celebration as his website appears on screen, friends around him clapping, a phone in a friend's hand showing the same site."
:::

:::tip
Share your link with family on WhatsApp. Seeing it on their phones is the best test.
:::

:::try
type: browser-sim
mode: "github-pages"
instructions: "Practise publishing in the GitHub simulator. Then, if you have an account and data, do it for real."
start:
  username: "practice-learner"
  local_files: ["index.html", "style.css", "script.js", "images/logo.png"]
tasks:
  - id: "repo"
    text: "Create a public repository named practice-learner.github.io."
    check: "repo_created:practice-learner.github.io"
  - id: "upload"
    text: "Upload all the files, including the images folder."
    check: "files_uploaded>=4"
  - id: "commit"
    text: "Commit with a short message."
    check: "commit_made"
  - id: "pages"
    text: "Open Settings → Pages and confirm the branch is main and the folder is root."
    check: "pages_enabled"
  - id: "visit"
    text: "Visit https://practice-learner.github.io in the simulator."
    check: "site_visited"
:::

:::quiz
- q: "What must the repository be called for a main GitHub Pages site?"
  options: ["yourusername.github.io", "my-website", "index.html"]
  answer: "yourusername.github.io"
  why: "Then the site is at https://yourusername.github.io."
- q: "Where do you turn on GitHub Pages?"
  options: ["Settings → Pages", "Profile → Photo", "Issues"]
  answer: "Settings → Pages"
  why: "Choose the main branch and root folder."
- q: "Which should you NEVER upload to a public repository?"
  options: ["Passwords or private information", "index.html", "Images you made"]
  answer: "Passwords or private information"
  why: "Public means anyone can see it."
- q: "What does GitHub Pages do?"
  options: ["Turns a folder of website files into a real website, for free", "Writes your HTML for you", "Sends emails to customers"]
  answer: "Turns a folder of website files into a real website, for free"
  why: "You get a link anyone can open."
- q: "Before uploading, what do you do with the .zip from the Jua editor?"
  options: ["Extract it into a normal folder", "Rename it to index.html", "Email it to GitHub"]
  answer: "Extract it into a normal folder"
  why: "Right-click → Extract All."
- q: "What should you turn on to protect your GitHub account?"
  options: ["Two-step verification", "Dark mode", "Notifications"]
  answer: "Two-step verification"
  why: "A strong password plus two-step keeps it safe."
:::

:::tutor
GitHub's screens change from time to time; if a button name differs, search in GitHub Docs for "Creating a GitHub Pages site". GitHub requires users to be at least 13.
Learners can later connect a custom domain (like juainstitute.tech) in Settings → Pages; that's beyond this basics course.
:::
