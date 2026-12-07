---
id: "gws-w03-l07"
course: "google-workspace"
week: 3
order: 7
title: "Comments and suggestions"
goal: "You will add comments and use Suggesting mode to improve a document together with others."
duration_min: 15
status: "draft"
glossary:
  - en: "comment"
    sw: "maoni"
  - en: "suggestion"
    sw: "pendekezo"
  - en: "minutes"
    sw: "kumbukumbu za mkutano"
  - en: "accept"
    sw: "kubali"
  - en: "reject"
    sw: "kataa"
---

:::video
script: video-script.md
:::

:::text
Many people can work on the **same** Google Doc. For example, the **chama secretary** writes the meeting **minutes**, and the chairperson checks them.

**Two ways to give feedback without spoiling the work:**

- **Comment:** select words → click the **Add comment** button (a speech bubble with +) → type your note → **Comment**. It appears at the side, like a sticky note.
- **Suggesting mode:** at the top right, change **Editing** to **Suggesting**. Your changes appear in colour. The owner can **accept** ✓ or **reject** ✗ each one.
:::

:::illustration
src: images/chama-meeting.webp
alt: "A chama meeting under a tree, the secretary taking notes on a laptop"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A women's savings group meeting under a large tree, sitting on benches in a circle, the secretary writing notes on a laptop while others talk and laugh."
:::

:::tip
Be kind in comments: say what is good, then what to improve. For example: "Clear minutes! Please add the date of the next meeting."
:::

:::try
type: docs-sim
mode: "review"
instructions: "You are the chama chairperson. Check the secretary's minutes."
start:
  document: "Chama minutes, November"
  text: ["Umoja Women's Chama: minutes", "Members present: 14", "Total contributions: KSh 14,000", "Next meeting: date to be decided", "Each member will contribute KSh 1,000 next month."]
tasks:
  - id: "comment"
    text: "Add a comment on Next meeting asking the secretary to add the date."
    check: "comment_count>=1"
  - id: "suggesting"
    text: "Switch from Editing to Suggesting mode."
    check: "mode:suggesting"
  - id: "suggest"
    text: "In Suggesting mode, change Members present: 14 to Members present: 15."
    check: "suggestion_count>=1"
  - id: "accept"
    text: "Switch to the secretary's view and accept the suggestion."
    check: "suggestion_accepted"
:::

:::quiz
- q: "What does Suggesting mode do?"
  options: ["Shows your changes in colour for the owner to accept or reject", "Deletes the document", "Makes the text bigger"]
  answer: "Shows your changes in colour for the owner to accept or reject"
  why: "Suggestions don't change the document until the owner accepts them."
- q: "How do you add a comment?"
  options: ["Select words, then click Add comment", "Press Enter three times", "Sign out"]
  answer: "Select words, then click Add comment"
  why: "Comments appear at the side, like sticky notes."
- q: "Which comment is the kindest and most useful?"
  options: ["Clear minutes! Please add the date of the next meeting.", "This is bad.", "Do it again."]
  answer: "Clear minutes! Please add the date of the next meeting."
  why: "Say what is good, then what to improve."
- q: "In Suggesting mode, what happens to your changes?"
  options: ["They show as suggestions the owner can accept or reject", "They delete the document", "They are hidden forever"]
  answer: "They show as suggestions the owner can accept or reject"
  why: "The owner decides."
- q: "What do you do when a comment is dealt with?"
  options: ["Resolve it", "Delete the document", "Print it"]
  answer: "Resolve it"
  why: "Resolve hides the finished comment."
- q: "Which role lets someone add comments but not change the text?"
  options: ["Commenter", "Editor", "Owner"]
  answer: "Commenter"
  why: "Good for a mentor reviewing your CV."
:::

:::tutor
Learners confuse comments with typing straight into the text. Show the difference side by side.
The Editing/Suggesting menu is the pencil at the top right; on small screens it may show only an icon.
The chama and amounts are examples.
:::
