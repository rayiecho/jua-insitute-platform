---
id: "gws-w03-l08"
course: "google-workspace"
week: 3
order: 8
title: "Tables and pictures in Docs"
goal: "You will insert a table and a picture into a Google Doc, for example a duka price list."
duration_min: 15
status: "draft"
glossary:
  - en: "table"
    sw: "jedwali"
  - en: "row"
    sw: "safu"
  - en: "column"
    sw: "safu wima"
  - en: "picture"
    sw: "picha"
  - en: "insert"
    sw: "ingiza"
---

:::video
script: video-script.md
:::

:::text
A **table** keeps information in tidy **rows** and **columns**, like a timetable or a price list.

**To add a table:** **Insert** → **Table** → move the pointer across the small grid to choose the size, for example **2 x 5** (2 columns, 5 rows), then click.

Type in each box. Press **Tab** to jump to the next box.

**To add a picture:** **Insert** → **Image** → **Upload from computer**, then choose the picture.
:::

:::illustration
src: images/duka-price-list.webp
alt: "A duka owner pinning a printed price list on the shop wall"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A small village duka with shelves of sugar, flour and soap, the young owner pinning a neat printed price list to the wall, a customer watching."
:::

:::tip
Make the first row a header in **bold**, like **Item** and **Price (KSh)**. Then the table is easy to read.
:::

:::try
type: docs-sim
instructions: "Make a price list for a duka (example prices)."
start:
  document: "Duka price list"
  text: ["Mama Grace Duka: price list"]
  images_available: ["duka-front.jpg"]
tasks:
  - id: "table"
    text: "Insert a table with 2 columns and 5 rows."
    check: "table_exists:2x5"
  - id: "header"
    text: "In the first row type Item and Price (KSh), and make them bold."
    check: "has_bold:Item"
  - id: "rows"
    text: "Fill 4 items: Sugar 1kg 180, Maize flour 2kg 200, Soap 70, Cooking oil 1L 350."
    check: "table_filled_rows>=5"
  - id: "image"
    text: "Insert the picture duka-front.jpg under the title."
    check: "image_count>=1"
:::

:::quiz
- q: "How do you add a table?"
  options: ["Insert, then Table, then choose the size", "Press Ctrl + S", "Click Share"]
  answer: "Insert, then Table, then choose the size"
  why: "The Insert menu adds tables and pictures."
- q: "Which key jumps to the next box in a table?"
  options: ["Tab", "Backspace", "Shift"]
  answer: "Tab"
  why: "Tab moves to the next box, so you can type fast."
- q: "What is a good first row for a price list?"
  options: ["Item and Price (KSh), in bold", "An empty row", "Your password"]
  answer: "Item and Price (KSh), in bold"
  why: "A bold header row tells readers what each column means."
- q: "Where do you add a picture to a Doc?"
  options: ["Insert → Image", "File → Print", "Share"]
  answer: "Insert → Image"
  why: "Upload from your computer or Drive."
- q: "Which row of a price table should be bold?"
  options: ["The first row (the headings)", "The last row only", "No rows"]
  answer: "The first row (the headings)"
  why: "Headings like Item and Price."
- q: "What is a table good for?"
  options: ["Information in rows and columns, like prices", "A long story", "A password"]
  answer: "Information in rows and columns, like prices"
  why: "Tables keep lists tidy."
:::

:::tutor
Choosing the table size on the grid is tricky; slow mouse movements help. If they get it wrong, show Undo (Ctrl + Z).
Prices are examples only, not real current prices.
:::
