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
**GitHub** is a free website where developers store code. **GitHub Pages** turns a folder of HTML, CSS and JavaScript into a **real website**, for free.

**Steps:**

1. Go to **github.com** and **Sign up**. Choose a professional username (for example `aline-uwase`). Use a strong password and turn on two-step verification.
2. Click **+** → **New repository**. Name it **`yourusername.github.io`** (for example `aline-uwase.github.io`). Choose **Public**. Click **Create repository**.
3. Click **uploading an existing file** (or **Add file** → **Upload files**). Drag in **index.html**, **style.css**, **script.js** and the **images** folder.
4. Write a short message like "First version" and click **Commit changes**.
5. Go to **Settings** → **Pages**. Check that the source is **Deploy from a branch**, branch **main**, folder **/ (root)**. Save.
6. Wait 1–2 minutes. Your site is live at **https://yourusername.github.io** 🎉

**To update:** upload the changed file again and commit. Every version is saved.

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
:::

:::tutor
GitHub's screens change from time to time; if a button name differs, search in GitHub Docs for "Creating a GitHub Pages site". GitHub requires users to be at least 13.
Learners can later connect a custom domain (like juainstitute.tech) in Settings → Pages; that's beyond this basics course.
:::
