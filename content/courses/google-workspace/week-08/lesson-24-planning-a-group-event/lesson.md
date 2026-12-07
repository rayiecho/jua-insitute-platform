---
id: "gws-w08-l24"
course: "google-workspace"
week: 8
order: 24
title: "Planning a group event"
goal: "You will plan a youth group event, invite guests, add a description and track who is coming."
duration_min: 15
status: "draft"
glossary:
  - en: "guest"
    sw: "mgeni"
  - en: "invite"
    sw: "alika"
  - en: "description"
    sw: "maelezo"
  - en: "attend"
    sw: "hudhuria"
---

:::video
script: video-script.md
:::

:::text
Calendar can also **invite** people. They get an email with **Yes**, **No** or **Maybe** buttons, and you see who is coming.

**To invite guests:** open the event → **More options** → **Add guests** → type their email addresses → **Save** → **Send**.

**Add a description:** tell people what to bring and what will happen, for example: "Bring gloves and water. We will clean the market from 8am to 11am."

**See who is coming:** open the event. Under **Guests**, you see **yes**, **no** and **awaiting** answers.
:::

:::illustration
src: images/clean-up-day.webp
alt: "A youth group cleaning a village market together"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A cheerful youth group in matching gold T-shirts cleaning a village market with brooms, gloves and sacks, stall owners waving and smiling."
:::

:::tip
Add a **Google Docs** plan to the event: in More options, click the **paperclip** and choose the file from Drive. Everyone has the same plan.
:::

:::try
type: calendar-sim
instructions: "Plan the Ogwedhi Youth Group market clean-up day (example event)."
start:
  today: "2026-12-01"
  events: []
  drive_files: ["Clean-up day plan"]
tasks:
  - id: "create"
    text: "Create Market clean-up day on Saturday 12 December 2026, 8am to 11am, at Ogwedhi market."
    check: "event_exists:Market clean-up day"
  - id: "describe"
    text: "Add the description: Bring gloves and water."
    check: "event_description_contains:Market clean-up day=gloves"
  - id: "guests"
    text: "Invite chair@example.com and members@example.com."
    check: "guest_invited:members@example.com"
  - id: "attach"
    text: "Attach Clean-up day plan from Drive."
    check: "event_attachment:Clean-up day plan"
  - id: "answers"
    text: "Open the event and check who said yes. (The simulator shows 1 yes and 1 awaiting.)"
    check: "guest_list_viewed"
:::

:::quiz
- q: "What do invited guests receive?"
  options: ["An email with Yes, No or Maybe buttons", "A text message with your password", "Nothing"]
  answer: "An email with Yes, No or Maybe buttons"
  why: "Their answer appears in your event."
- q: "What should a good event description say?"
  options: ["What will happen and what to bring", "Your ID number", "Nothing at all"]
  answer: "What will happen and what to bring"
  why: "Clear details help people come prepared."
- q: "Where do you see who is coming?"
  options: ["Open the event and look at Guests", "In the Recycle Bin", "In Google Slides"]
  answer: "Open the event and look at Guests"
  why: "Guests shows yes, no and awaiting answers."
- q: "How do you invite people to an event?"
  options: ["Add their email under Add guests", "Shout their names", "Print the event"]
  answer: "Add their email under Add guests"
  why: "They get an invitation by email."
- q: "What can a guest answer to an invitation?"
  options: ["Yes, No or Maybe", "Only Yes", "Nothing"]
  answer: "Yes, No or Maybe"
  why: "You see who is coming."
- q: "What should an event description include?"
  options: ["What to bring and where to meet", "Your bank PIN", "Nothing"]
  answer: "What to bring and where to meet"
  why: "Clear details help guests."
:::

:::tutor
Inviting a guest sends a real email when using a real account. In the simulator nothing is sent; addresses are examples.
Link back to lesson 23: an event plus guests becomes a full plan.
:::
