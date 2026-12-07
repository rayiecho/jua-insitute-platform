---
id: "web-w02-l06"
course: "web-basics"
week: 2
order: 6
title: "Tables and simple forms"
goal: "You will make a price table and a simple contact form with labels."
duration_min: 15
status: "draft"
glossary:
  - en: "table"
    sw: "jedwali"
  - en: "row"
    sw: "safu mlalo"
  - en: "form"
    sw: "fomu"
  - en: "input"
    sw: "kisanduku cha kuandika"
  - en: "button"
    sw: "kitufe"
---

:::video
script: video-script.md
:::

:::text
**Tables** are for data in rows and columns, like prices:

```html
<table>
  <tr>
    <th>Course</th>
    <th>Price</th>
  </tr>
  <tr>
    <td>IT Fundamentals</td>
    <td>KSh 500</td>
  </tr>
</table>
```

- `<tr>` = table row. `<th>` = header cell (bold). `<td>` = data cell.

**Forms** collect information:

```html
<form>
  <label for="name">Your name</label>
  <input type="text" id="name" name="name">

  <label for="phone">Phone</label>
  <input type="tel" id="phone" name="phone">

  <button type="submit">Send</button>
</form>
```

- Every input needs a `<label>`. `for` must match the input's `id`.
- Useful types: `text`, `tel`, `email`, `number`, `date`.

**Note:** a form needs a **server** or a service to actually receive the data. In this course, forms are for practice. A WhatsApp link is the easiest real contact option.
:::

:::illustration
src: images/forms.webp
alt: "A young person filling a contact form on a phone"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young person sitting on a bench outside a shop filling in a simple form on a phone, with large tap-friendly boxes and a big button on the screen."
:::

:::tip
Tap the label in the preview: it puts the cursor in the box. That's why labels matter, especially on phones.
:::

:::try
type: code-editor
mode: "html"
instructions: "Add a price table and a contact form (prices are examples)."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <title>Prices</title>\n</head>\n<body>\n\n</body>\n</html>\n"
tasks:
  - id: "table"
    text: "Make a table with a header row (Item, Price) and at least 3 items."
    check: "html_count:table tr>=4"
  - id: "th"
    text: "Use <th> for the header cells."
    check: "html_has:table th"
  - id: "form"
    text: "Make a form with name and phone inputs, each with a matching <label>."
    check: "labels_match_inputs>=2"
  - id: "button"
    text: "Add a Send button."
    check: "html_has:form button"
:::

:::quiz
- q: "What is <td>?"
  options: ["A data cell in a table", "A table row", "A title"]
  answer: "A data cell in a table"
  why: "tr = row, th = header cell, td = data cell."
- q: "Why give every input a <label>?"
  options: ["So people know what to type, and tapping it selects the box", "To make it red", "It's not needed"]
  answer: "So people know what to type, and tapping it selects the box"
  why: "Labels help everyone, including blind users."
- q: "Which input type is best for phone numbers?"
  options: ["tel", "text", "date"]
  answer: "tel"
  why: "Phones show a number keypad."
- q: "What is <tr>?"
  options: ["A table row", "A table title", "A text box"]
  answer: "A table row"
  why: "<tr> holds the cells of one row."
- q: "The label says for=\"phone\". What must the input have?"
  options: ["id=\"phone\"", "name=\"label\"", "class=\"phone\""]
  answer: "id=\"phone\""
  why: "for and id must match."
- q: "What does a form need to really receive the data?"
  options: ["A server or a service", "A bigger button", "A <table>"]
  answer: "A server or a service"
  why: "Without one, the form only looks like it works."
:::

:::tutor
Explain that real form submission needs a backend or a form service; that comes in later courses. Keep tables for data only, never for page layout.
:::
