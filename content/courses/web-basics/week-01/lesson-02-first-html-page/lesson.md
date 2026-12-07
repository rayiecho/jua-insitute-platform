---
id: "web-w01-l02"
course: "web-basics"
week: 1
order: 2
title: "Your first HTML page"
goal: "You will write a complete HTML page with a title, a heading and a paragraph."
duration_min: 15
status: "draft"
glossary:
  - en: "tag"
    sw: "lebo / tagi"
  - en: "element"
    sw: "kipengele"
  - en: "opening tag"
    sw: "tagi ya kufungua"
  - en: "closing tag"
    sw: "tagi ya kufunga"
---

:::video
script: video-script.md
:::

:::text
HTML uses **tags** in angle brackets. Most come in pairs:

```html
<p>This is a paragraph.</p>
```

- `<p>` is the **opening tag**, `</p>` is the **closing tag** (with a `/`).
- Everything together is an **element**.

**Every HTML page has this skeleton:**

```html
<!DOCTYPE html>
<html>
<head>
  <title>Jua Institute</title>
</head>
<body>
  <h1>Welcome to Jua Institute</h1>
  <p>Learn computer skills in Ogwedhi.</p>
</body>
</html>
```

- `<!DOCTYPE html>`: "this is a modern HTML page".
- `<head>`: information **about** the page. `<title>` shows in the browser tab.
- `<body>`: everything you **see** on the page.

**Indent** (add spaces before) elements inside other elements. It makes code easier to read.
:::

:::illustration
src: images/first-code.webp
alt: "A young woman at a hub computer seeing her first web page appear"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a computer in a rural learning hub, the screen split into code on the left and a simple page on the right, her face lit with a proud smile, a facilitator clapping softly."
:::

:::tip
Forgot a closing tag? The page may look strange. Check that every <p> has a </p>.
:::

:::try
type: code-editor
mode: "html"
instructions: "Build your first page. The preview updates as you type."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>My page</title>\n</head>\n<body>\n\n</body>\n</html>\n"
tasks:
  - id: "title"
    text: "Change the title to your name."
    check: "html_text:title!=My page"
  - id: "h1"
    text: "Inside <body>, add an <h1> heading with the name of your village or town."
    check: "html_has:body h1"
  - id: "p"
    text: "Add a <p> paragraph with one sentence about it."
    check: "html_has:body p"
  - id: "valid"
    text: "Make sure every tag is closed."
    check: "html_valid"
:::

:::quiz
- q: "What is the closing tag for <p>?"
  options: ["</p>", "<p/>", "<close p>"]
  answer: "</p>"
  why: "Closing tags have a slash."
- q: "Where does the <title> go?"
  options: ["Inside <head>", "Inside <body>", "After </html>"]
  answer: "Inside <head>"
  why: "It shows in the browser tab."
- q: "Where do you put content people see on the page?"
  options: ["Inside <body>", "Inside <head>", "Inside <title>"]
  answer: "Inside <body>"
  why: "The body is what you see."
- q: "What does <!DOCTYPE html> tell the browser?"
  options: ["This is a modern HTML page", "Show a big title", "Load the CSS file"]
  answer: "This is a modern HTML page"
  why: "It is the first line of every HTML page."
- q: "What is an element?"
  options: ["The opening tag, the content and the closing tag together", "Only the closing tag", "A picture on the page"]
  answer: "The opening tag, the content and the closing tag together"
  why: "<p>Hello</p> is one element."
- q: "Why do we indent elements that are inside other elements?"
  options: ["It makes the code easier to read", "It makes the page load faster", "The browser needs it to show the page"]
  answer: "It makes the code easier to read"
  why: "The browser ignores the spaces; people need them."
:::

:::tutor
html_valid uses a simple checker: every non-empty tag that opens must close, in the right order. Show the line of the first error.
:::
