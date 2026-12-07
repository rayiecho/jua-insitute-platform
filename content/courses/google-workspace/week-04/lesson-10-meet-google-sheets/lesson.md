---
id: "gws-w04-l10"
course: "google-workspace"
week: 4
order: 10
title: "Meet Google Sheets"
goal: "You will find cells, rows and columns in Google Sheets and type a simple duka stock list."
duration_min: 15
status: "draft"
glossary:
  - en: "spreadsheet"
    sw: "lahajedwali"
  - en: "cell"
    sw: "kisanduku"
  - en: "row"
    sw: "safu"
  - en: "column"
    sw: "safu wima"
  - en: "stock"
    sw: "bidhaa"
---

:::video
script: video-script.md
:::

:::text
**Google Sheets** is for **numbers and lists**: shop stock, chama money, school marks, harvests.

A sheet is a big grid:

- **Columns** go down and have **letters**: A, B, C...
- **Rows** go across and have **numbers**: 1, 2, 3...
- Each box is a **cell**. Its name is its column and row, like **B3**.

**To type:** click a cell, type, then press **Enter** (moves down) or **Tab** (moves right).
:::

:::illustration
src: images/duka-stock.webp
alt: "A young shopkeeper counting stock on shelves with a notebook"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young shopkeeper in a village duka counting packets of maize flour and sugar on wooden shelves, holding a notebook, sunlight from the door."
:::

:::tip
Put headings in **row 1**, like **Item**, **Price**, **Qty**. Then every row below is one item.
:::

:::try
type: sheets-sim
instructions: "Type the stock list for Mama Grace Duka (example data)."
start:
  title: "Duka stock"
  rows:
    - ["", "", ""]
tasks:
  - id: "title"
    text: "Name the spreadsheet Duka stock."
    check: "sheet_title:Duka stock"
  - id: "headers"
    text: "In row 1 type Item in A1, Price in B1, Qty in C1."
    check: "cell_equals:C1=Qty"
  - id: "sugar"
    text: "In row 2 type Sugar 1kg, 180, 10."
    check: "cell_equals:B2=180"
  - id: "more"
    text: "Add 3 more items: Maize flour 2kg 200 8, Soap 70 24, Cooking oil 1L 350 6."
    check: "cell_equals:C5=6"
  - id: "find"
    text: "Click cell B4. What price is there? (It should be 70.)"
    check: "selected:B4"
:::

:::quiz
- q: "What is the name of the cell in column C, row 2?"
  options: ["C2", "2C", "Row C"]
  answer: "C2"
  why: "Column letter first, then the row number."
- q: "Which way do columns go?"
  options: ["Down, with letters", "Across, with numbers", "Around in a circle"]
  answer: "Down, with letters"
  why: "Columns go down and are named A, B, C."
- q: "What is Google Sheets best for?"
  options: ["Lists and numbers, like stock and money", "Writing a long letter", "Making phone calls"]
  answer: "Lists and numbers, like stock and money"
  why: "Sheets is a grid made for lists and numbers."
- q: "Which way do rows go?"
  options: ["Across, numbered 1, 2, 3", "Down, with letters A, B, C", "In circles"]
  answer: "Across, numbered 1, 2, 3"
  why: "Columns go down and have letters."
- q: "What is one box in a sheet called?"
  options: ["A cell", "A page", "A slide"]
  answer: "A cell"
  why: "Each cell has a name like B3."
- q: "Where do you see and edit what is in a cell?"
  options: ["The formula bar", "The Trash", "The title"]
  answer: "The formula bar"
  why: "It shows the cell's content or formula."
- q: "A sheet has rows 1–10 and columns A–D. How many cells is that?"
  options: ["40", "14", "10"]
  answer: "40"
  why: "10 rows × 4 columns = 40 cells."
- q: "How do you move to the cell below?"
  options: ["Press Enter", "Press Ctrl + S", "Close the sheet"]
  answer: "Press Enter"
  why: "Tab moves to the cell on the right."
- q: "Where are Google Sheets saved?"
  options: ["Automatically, in your Drive", "Only when you print", "Nowhere"]
  answer: "Automatically, in your Drive"
  why: "Like Docs, Sheets saves as you type."
- q: "What should the first row of a sales sheet hold?"
  options: ["Headings like Date, Item, Quantity, Price", "Your password", "Nothing"]
  answer: "Headings like Date, Item, Quantity, Price"
  why: "Headings say what each column means."
:::

:::tutor
Learners mix up rows and columns. Use a classroom: columns are like the pillars going down, rows are like the benches going across.
If a learner types in the wrong cell, show Undo (Ctrl + Z) or Delete.
Prices and quantities are example data.
:::
