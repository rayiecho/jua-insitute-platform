---
id: "web-w02-l04"
course: "web-basics"
week: 2
order: 4
title: "Links and images"
goal: "You will add links to other pages, WhatsApp and phone numbers, and add images with good alt text."
duration_min: 15
status: "draft"
glossary:
  - en: "link"
    sw: "kiungo"
  - en: "image"
    sw: "picha"
  - en: "attribute"
    sw: "sifa"
  - en: "alt text"
    sw: "maelezo ya picha"
---

:::video
script: video-script.md
:::

:::text
Tags can have **attributes**: extra information inside the opening tag, written as `name="value"`.

**Links:** `<a>` with `href` (where to go):

```html
<a href="https://juainstitute.tech">Visit Jua Institute</a>
<a href="about.html">About us</a>
<a href="tel:+254700000000">Call us</a>
<a href="https://wa.me/254700000000">Chat on WhatsApp</a>
<a href="mailto:info@example.com">Email us</a>
```

- Full address (`https://...`) for other websites; just the file name for your own pages.
- `tel:` opens the phone dialler; `https://wa.me/` + number (country code, no + or spaces) opens WhatsApp.

**Images:** `<img>` has **no closing tag**:

```html
<img src="images/bread.jpg" alt="Fresh loaves of bread on a wooden shelf">
```

- `src`: where the image file is.
- `alt`: **describes** the image for blind users and when the image doesn't load.

**Good link text:** "See our prices" ✅ not "Click here" ❌.
:::

:::illustration
src: images/links-images.webp
alt: "A phone showing a small business website with a WhatsApp button and product photos"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A phone held in a hand showing a simple colourful website with a big green chat button and photos of baskets of fruit, a market stall blurred in the background."
:::

:::warning
Only use images you made or have permission to use. Photos of people need their permission.
:::

:::try
type: code-editor
mode: "html"
instructions: "Add links and an image to the business page (numbers are examples)."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Mama Grace's Duka</title>\n</head>\n<body>\n  <h1>Mama Grace's Duka</h1>\n  <p>Fresh bread every morning.</p>\n\n</body>\n</html>\n"
  assets: ["images/bread.jpg", "images/shop.jpg"]
tasks:
  - id: "img"
    text: "Add the bread image with a helpful alt text (at least 4 words)."
    check: "html_attr:img[src=images/bread.jpg][alt>=4words]"
  - id: "wa"
    text: "Add a WhatsApp link: https://wa.me/254700000000 with the text \"Order on WhatsApp\"."
    check: "html_attr:a[href^=https://wa.me/]"
  - id: "tel"
    text: "Add a phone link using tel:+254700000000."
    check: "html_attr:a[href^=tel:]"
  - id: "text"
    text: "Make sure no link says \"click here\"."
    check: "html_not_text:a=click here"
:::

:::quiz
- q: "Which attribute tells a link where to go?"
  options: ["href", "src", "alt"]
  answer: "href"
  why: "href = hypertext reference."
- q: "Why add alt text to an image?"
  options: ["To describe it for people who can't see it", "To make it load faster", "To make it bigger"]
  answer: "To describe it for people who can't see it"
  why: "Screen readers read it aloud."
- q: "Which tag has no closing tag?"
  options: ["<img>", "<a>", "<p>"]
  answer: "<img>"
  why: "Images are empty elements."
- q: "Which link opens the phone dialler?"
  options: ["<a href=\"tel:+254700000000\">", "<a href=\"phone.html\">", "<a href=\"wa.me\">"]
  answer: "<a href=\"tel:+254700000000\">"
  why: "tel: plus the number opens the dialler."
- q: "Which is better link text?"
  options: ["See our prices", "Click here", "Link"]
  answer: "See our prices"
  why: "Good link text says where the link goes."
- q: "In <img src=\"images/bread.jpg\">, what does src say?"
  options: ["Where the image file is", "What the image shows", "How big the image is"]
  answer: "Where the image file is"
  why: "alt describes it; src finds it."
:::

:::tutor
wa.me links use the full international number without +, spaces or dashes (for example 2507XXXXXXXX for Rwanda, 2547XXXXXXXX for Kenya). Numbers in the lesson are examples.
:::
