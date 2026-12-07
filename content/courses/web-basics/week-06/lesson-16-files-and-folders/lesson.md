---
id: "web-w06-l16"
course: "web-basics"
week: 6
order: 16
title: "Files, folders and good habits"
goal: "You will organise a website's files, use correct file names and paths, and keep a simple backup."
duration_min: 15
status: "draft"
glossary:
  - en: "folder"
    sw: "folda"
  - en: "file name"
    sw: "jina la faili"
  - en: "path"
    sw: "njia"
  - en: "backup"
    sw: "nakala ya akiba"
---

:::video
script: video-script.md
:::

:::text
A tidy website folder:

```
my-site/
├── index.html      ← the home page (must be called index.html)
├── about.html
├── style.css
├── script.js
└── images/
    ├── logo.png
    └── shop.jpg
```

**File name rules:**

- **lowercase**, no spaces: `about-us.html` ✅  `About Us.html` ❌
- Use `-` instead of spaces.
- Keep the right **extension**: `.html`, `.css`, `.js`, `.jpg`, `.png`.
- On servers, `Shop.jpg` and `shop.jpg` are **different** files!

**Paths** (how one file finds another):

- Same folder: `href="about.html"`
- Inside a folder: `src="images/shop.jpg"`
- Up one folder: `href="../index.html"`

**Broken image?** Usually the path or the capital letters are wrong.

**Backups:** keep a copy of your folder in Google Drive or on a flash disk. Next lesson, GitHub also keeps every version.
:::

:::illustration
src: images/folders.webp
alt: "A neat set of labelled folders on a desk beside a laptop"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A tidy wooden desk with a laptop showing a folder tree, beside real paper folders neatly stacked, a small potted plant and a flash disk."
:::

:::tip
The home page must be index.html. Servers open it automatically when someone visits your site.
:::

:::try
type: file-explorer-sim
mode: "website"
instructions: "Tidy up a messy website folder, then fix the broken image link."
start:
  folder: "my-site"
  files: ["Home Page.html", "Style.CSS", "script.js", "Shop Photo.JPG", "logo.png", "notes.txt"]
  html_refs:
    index.html: ["style.css", "images/shop.jpg", "images/logo.png"]
tasks:
  - id: "index"
    text: "Rename the home page to index.html."
    check: "file_exists:my-site/index.html"
  - id: "css"
    text: "Rename Style.CSS to style.css."
    check: "file_exists:my-site/style.css"
  - id: "images"
    text: "Create an images folder and move both images into it."
    check: "file_exists:my-site/images/logo.png"
  - id: "photo"
    text: "Rename the shop photo to shop.jpg."
    check: "file_exists:my-site/images/shop.jpg"
  - id: "links"
    text: "Open the preview: all files load with no broken links."
    check: "no_broken_links"
:::

:::quiz
- q: "What must the home page be called?"
  options: ["index.html", "home.html", "Main Page.html"]
  answer: "index.html"
  why: "Servers open index.html by default."
- q: "Which file name is best?"
  options: ["about-us.html", "About Us.html", "ABOUT US!.html"]
  answer: "about-us.html"
  why: "Lowercase, no spaces."
- q: "The image is in the images folder. Which src is correct?"
  options: ["images/shop.jpg", "shop.jpg/images", "C:/Users/me/shop.jpg"]
  answer: "images/shop.jpg"
  why: "Use relative paths, never your computer's path."
- q: "On a server, are Shop.jpg and shop.jpg the same file?"
  options: ["No, they are different", "Yes, always", "Only on phones"]
  answer: "No, they are different"
  why: "Capital letters matter on servers."
- q: "Which path goes up one folder to the home page?"
  options: ["../index.html", "images/index.html", "/index"]
  answer: "../index.html"
  why: "../ means one folder up."
- q: "What should you use instead of spaces in file names?"
  options: ["-", "A space is fine", "!"]
  answer: "-"
  why: "about-us.html, not About Us.html."
:::

:::tutor
Uses the existing file-explorer-sim with a new "website" mode that can check links between files. Watch for absolute paths like C:/Users/... which break online.
:::
