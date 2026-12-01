---
id: "gws-w11-l31"
course: "google-workspace"
week: 11
order: 31
title: "Capstone: a community project"
goal: "You will plan a real community project using Drive, Forms, Sheets, Slides, Calendar and Gmail together."
duration_min: 45
status: "draft"
glossary:
  - en: "capstone"
    sw: "mradi wa mwisho"
  - en: "budget"
    sw: "bajeti"
  - en: "partner"
    sw: "mshirika"
  - en: "community"
    sw: "jamii"
---

:::video
script: video-script.md
:::

:::text
This is your **capstone**: one project that uses everything you learned. Work on it over **three hub sessions** of about 15 minutes each.

**The project:** the Ogwedhi Youth Group wants to plant **100 trees** at the primary school. You will:

1. Organise a **Drive** folder.
2. Make a **Form** to register volunteers.
3. Make a **budget** in **Sheets**.
4. Make a **4-slide** presentation.
5. Put the planting day in **Calendar**, with a guest and a reminder.
6. **Email** a partner with your presentation attached from Drive.

You may choose your own community project instead, if your facilitator agrees.
:::

:::illustration
src: images/tree-planting.webp
alt: "A youth group planting tree seedlings at a rural primary school"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A youth group and pupils planting young tree seedlings in neat rows in the compound of a rural primary school, holding watering cans and hoes, a teacher smiling nearby."
:::

:::tip
Save often? No need: Google saves by itself. But do **sign out** at the end of every session.
:::

:::try
type: project
instructions: "Complete each step. You can stop and continue in your next session."
steps:
  - id: "folder"
    text: "In Drive, create a folder called Tree Planting Project."
    uses: "drive-sim"
    check: "folder_exists:Tree Planting Project"
  - id: "form"
    text: "Make a form Volunteer registration with at least 3 questions, one multiple choice and one required."
    uses: "forms-sim"
    check: "question_count>=3"
  - id: "budget"
    text: "Make a sheet Tree budget: Item, Qty, Price (KSh), Cost. Rows: Seedlings 100 x 30, Watering cans 5 x 250, Snacks 1 x 1500. Cost = Qty x Price."
    uses: "sheets-sim"
    check: "cell_equals:D2=3000"
  - id: "total"
    text: "In D5, add the costs with =SUM(D2:D4)"
    uses: "sheets-sim"
    check: "cell_equals:D5=5750"
  - id: "slides"
    text: "Make a 4-slide presentation: Tree Planting Day, Why trees, Our plan, Our budget and ask."
    uses: "slides-sim"
    check: "slide_count>=4"
  - id: "event"
    text: "Create Tree planting day on Saturday 23 January 2027, 8am to 12pm, invite teacher@example.com, reminder 1 day before."
    uses: "calendar-sim"
    check: "guest_invited:teacher@example.com"
  - id: "email"
    text: "Email partner@example.com asking for support, attaching the presentation from Drive."
    uses: "email-sim"
    check: "attachment_from_drive:Tree Planting Day"
success: "Capstone complete! You planned a real community project from start to finish, with six Google tools."
:::

:::tutor
Let learners choose a real community project if they have one: a church event, a chama fundraiser, a school sports day.
The tree planting project, prices and addresses are examples. Check the budget: 3,000 + 1,250 + 1,500 = 5,750.
Encourage learners to present their slides to the group at the end, if there is time.
:::
