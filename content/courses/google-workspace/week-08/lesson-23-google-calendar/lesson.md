---
id: "gws-w08-l23"
course: "google-workspace"
week: 8
order: 23
title: "Google Calendar"
goal: "You will create a calendar event with a date, time, place and reminder."
duration_min: 15
status: "draft"
glossary:
  - en: "calendar"
    sw: "kalenda"
  - en: "event"
    sw: "tukio"
  - en: "reminder"
    sw: "kikumbusho"
  - en: "location"
    sw: "mahali"
  - en: "date"
    sw: "tarehe"
---

:::video
script: video-script.md
:::

:::text
**Google Calendar** keeps your plans: meetings, exams, market days, church and football.

**To create an event:**

1. Open **Calendar** from the apps menu (nine dots).
2. Click **Create** (or click the day and time on the calendar).
3. Type a **title**, like **Chama meeting**.
4. Set the **date** and **time**.
5. Click **More options** to add a **location**, like **Ogwedhi Primary School hall**.
6. Under **Notification**, set a reminder, like **1 day before**.
7. Click **Save**.
:::

:::illustration
src: images/calendar-phone.webp
alt: "A young man checking a reminder on his phone on the way to a meeting"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man walking along a red murram road towards a village hall, smiling at a reminder on his basic smartphone, other people heading the same way."
:::

:::tip
Repeating meetings? Under **Does not repeat**, choose **Monthly** and the event appears every month.
:::

:::try
type: calendar-sim
instructions: "Put the chama meeting in your calendar (example event)."
start:
  today: "2026-12-01"
  events: []
tasks:
  - id: "create"
    text: "Create an event called Chama meeting."
    check: "event_exists:Chama meeting"
  - id: "when"
    text: "Set it for Saturday 5 December 2026, 2pm to 4pm."
    check: "event_time:Chama meeting=2026-12-05T14:00"
  - id: "where"
    text: "Add the location Ogwedhi Primary School hall."
    check: "event_location:Chama meeting=Ogwedhi Primary School hall"
  - id: "remind"
    text: "Set a reminder 1 day before."
    check: "reminder_set"
  - id: "repeat"
    text: "Make it repeat monthly."
    check: "event_repeats:Chama meeting=monthly"
:::

:::quiz
- q: "How do you start a new event?"
  options: ["Click Create", "Click Reply all", "Insert, Table"]
  answer: "Click Create"
  why: "Or click a day and time on the calendar."
- q: "Why set a reminder?"
  options: ["So the calendar reminds you before the event", "To delete the event", "To share your password"]
  answer: "So the calendar reminds you before the event"
  why: "Reminders help you never miss a meeting."
- q: "The chama meets every month. What do you choose?"
  options: ["Repeat monthly", "Create 12 events by hand", "No date"]
  answer: "Repeat monthly"
  why: "Repeating events save time."
- q: "What does an event need?"
  options: ["A title, a date and a time", "A password", "A chart"]
  answer: "A title, a date and a time"
  why: "Add a place and reminder too."
- q: "How do you add a repeating event, like a weekly class?"
  options: ["Choose \"Does not repeat\" and change it to Weekly", "Make 52 events by hand", "Use Sheets"]
  answer: "Choose \"Does not repeat\" and change it to Weekly"
  why: "Repeating events save time."
- q: "Where do Calendar reminders appear?"
  options: ["As notifications on your phone or computer", "Only on paper", "In the Trash"]
  answer: "As notifications on your phone or computer"
  why: "So you don't forget."
:::

:::tutor
Check time zones: the hub computers should show East Africa Time.
Learners can get calendar reminders on their phones if their Google account is on the phone; this is optional.
The date and place are examples.
:::
