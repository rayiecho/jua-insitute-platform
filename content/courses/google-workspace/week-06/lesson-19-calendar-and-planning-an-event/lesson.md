---
id: "gws-w06-m2"
course: "google-workspace"
week: 6
order: 19
title: "Google Calendar and planning a group event"
goal: "You will add events with reminders, invite people, and plan a group event with Calendar."
duration_min: 25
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
**Part 1: Google Calendar**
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

:::text
**Part 2: Planning a group event**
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
- q: "How do you start a new event?"
  options: ["Click Create", "Click Reply all", "Insert, Table"]
  answer: "Click Create"
  why: "Or click a day and time on the calendar."
- q: "Why set a reminder?"
  options: ["So the calendar reminds you before the event", "To delete the event", "To share your password"]
  answer: "So the calendar reminds you before the event"
  why: "Reminders help you never miss a meeting."
- q: "What do invited guests receive?"
  options: ["An email with Yes, No or Maybe buttons", "A text message with your password", "Nothing"]
  answer: "An email with Yes, No or Maybe buttons"
  why: "Their answer appears in your event."
- q: "What should a good event description say?"
  options: ["What will happen and what to bring", "Your ID number", "Nothing at all"]
  answer: "What will happen and what to bring"
  why: "Clear details help people come prepared."
:::

:::tutor
Check time zones: the hub computers should show East Africa Time.
Learners can get calendar reminders on their phones if their Google account is on the phone; this is optional.
The date and place are examples.

Inviting a guest sends a real email when using a real account. In the simulator nothing is sent; addresses are examples.
Link back to lesson 23: an event plus guests becomes a full plan.
:::
