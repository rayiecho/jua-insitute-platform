---
id: "web-w04-l11"
course: "web-basics"
week: 4
order: 11
title: "Mobile-friendly pages"
goal: "You will make pages that work well on phones with the viewport tag, flexible images and media queries."
duration_min: 15
status: "draft"
glossary:
  - en: "mobile"
    sw: "simu ya mkononi"
  - en: "screen"
    sw: "skrini"
  - en: "responsive"
    sw: "inayojirekebisha"
  - en: "viewport"
    sw: "eneo la kuona"
---

:::video
script: video-script.md
:::

:::text
Most people in East Africa open websites on **phones**. Design for the phone **first**.

**1. The viewport tag** (always in the `<head>`). Without it, phones show a tiny zoomed-out page:

```html
<meta name="viewport" content="width=device-width, initial-scale=1">
```

**2. Flexible images**, so they never overflow the screen:

```css
img { max-width: 100%; height: auto; }
```

**3. Media queries:** extra CSS that only applies on **wider** screens:

```css
.cards { display: flex; flex-direction: column; gap: 16px; }

@media (min-width: 700px) {
  .cards { flex-direction: row; }
}
```

This is **mobile first**: simple stacked layout for phones, side by side when there's room.

**Also good for phones:**

- Text at least **16px**.
- Buttons big enough to tap.
- **Small images**: big photos waste learners' data. Aim for under about 200 KB each.
:::

:::illustration
src: images/mobile.webp
alt: "A young man on a moto stage checking a website that fits his phone perfectly"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young moto rider at a roadside stage leaning on his motorbike while reading a clear, well-fitting website on his phone, helmet on the seat, a sunny town behind."
:::

:::tip
Compress photos before using them. Free tools like Squoosh (squoosh.app) can make a photo 5–10 times smaller.
:::

:::try
type: code-editor
mode: "html-css"
instructions: "Fix a page that looks bad on phones."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <title>Fix me</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Akinyi Tailoring</h1>\n  <img src=\"images/shop.jpg\" alt=\"Akinyi's tailoring shop with uniforms hanging\">\n  <div class=\"cards\">\n    <section class=\"card\">Repairs</section>\n    <section class=\"card\">New uniforms</section>\n  </div>\n</body>\n</html>\n"
    style.css: "body { font-size: 12px; }\nimg { width: 1200px; }\n.cards { display: flex; }\n.card { width: 500px; }\n"
  assets: ["images/shop.jpg"]
  preview_widths: [360, 1024]
tasks:
  - id: "viewport"
    text: "Add the viewport meta tag."
    check: "html_has:head meta[name=viewport]"
  - id: "img"
    text: "Make the image flexible."
    check: "css_rule:img{max-width=100%}"
  - id: "text"
    text: "Make the body text at least 16px."
    check: "css_rule:body{font-size>=16px}"
  - id: "mq"
    text: "Stack the cards on phones; put them side by side with a media query at 700px or wider."
    check: "css_media:min-width"
  - id: "scroll"
    text: "Check: no sideways scrolling at 360px."
    check: "no_horizontal_scroll:360"
:::

:::quiz
- q: "What does the viewport meta tag do?"
  options: ["Makes the page fit the phone's width", "Adds a video", "Changes the colour"]
  answer: "Makes the page fit the phone's width"
  why: "Without it, phones zoom out."
- q: "What does \"mobile first\" mean?"
  options: ["Design for phones, then add CSS for bigger screens", "Only make phone apps", "Ignore phones"]
  answer: "Design for phones, then add CSS for bigger screens"
  why: "Use min-width media queries."
- q: "Why use small image files?"
  options: ["They save visitors' data and load faster", "They look bigger", "They're required by law"]
  answer: "They save visitors' data and load faster"
  why: "Data is expensive for many people."
- q: "Which CSS stops images from being wider than the screen?"
  options: ["img { max-width: 100%; height: auto; }", "img { width: 2000px; }", "img { display: none; }"]
  answer: "img { max-width: 100%; height: auto; }"
  why: "The image shrinks to fit small screens."
- q: "About how big should a photo on a web page be?"
  options: ["Under about 200 KB", "About 5 MB", "Size doesn't matter"]
  answer: "Under about 200 KB"
  why: "Big photos waste learners' data."
:::

:::tutor
Squoosh is a free browser image compressor from Google Chrome Labs. Connect this to learners' own experience of slow, data-heavy websites.
:::
