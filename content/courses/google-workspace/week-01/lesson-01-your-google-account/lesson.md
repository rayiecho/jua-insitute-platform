---
id: "gws-w01-l01"
course: "google-workspace"
week: 1
order: 1
title: "Your Google account and apps"
goal: "You will sign in to your Google account, find the Google apps, and sign out safely on a shared computer."
duration_min: 15
status: "draft"
glossary:
  - en: "account"
    sw: "akaunti"
  - en: "sign in"
    sw: "ingia"
  - en: "sign out"
    sw: "toka"
  - en: "shared computer"
    sw: "kompyuta ya pamoja"
  - en: "apps"
    sw: "programu"
---

:::video
script: video-script.md
:::

:::text
Your Google account is like one key that opens many free tools:

- **Gmail** for email
- **Drive** to keep your files online
- **Docs** for writing, **Sheets** for numbers, **Slides** for presentations
- **Calendar** for plans, and **Forms** to collect answers

Everything is saved **online**, in your account. So you can open your work from any computer, at the hub, at school or at a cyber.

**To sign in:** open the browser, go to **google.com** and click **Sign in**. Type your email address, then your password.

**To find the apps:** click the **nine small dots** at the top right. This is the **Google apps** menu.
:::

:::illustration
src: images/hub-sign-in.webp
alt: "A young learner signing in on a shared hub computer, other learners waiting nearby"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young learner at a shared computer in a rural village hub, signing in while two other learners wait their turn on a wooden bench, morning light through the window."
:::

:::warning
The hub computers are **shared**. Always **sign out** when you finish: click your **profile picture** at the top right, then **Sign out**. If you forget, the next person can open your email and files.
:::

:::tip
When the browser asks "Save password?", click **Never** on a shared computer.
:::

:::try
type: drive-sim
mode: "account"
instructions: "Sign in, open two Google apps, then sign out safely."
start:
  signed_in: false
  account: "learner@example.com"
tasks:
  - id: "sign-in"
    text: "Sign in with the practice account learner@example.com."
    check: "signed_in"
  - id: "refuse-save"
    text: "The browser asks to save your password. Choose Never."
    check: "password_not_saved"
  - id: "open-drive"
    text: "Open the Google apps menu (nine dots) and open Drive."
    check: "app_opened:Drive"
  - id: "open-docs"
    text: "Use the apps menu again to open Docs."
    check: "app_opened:Docs"
  - id: "sign-out"
    text: "Click your profile picture and sign out."
    check: "signed_out"
:::

:::quiz
- q: "Where is the Google apps menu?"
  options: ["The nine small dots at the top right", "The Recycle Bin", "The Start button"]
  answer: "The nine small dots at the top right"
  why: "The nine dots open all your Google apps."
- q: "You finish your work at the hub. What must you always do?"
  options: ["Sign out of your account", "Turn off the monitor only", "Leave it open for the next person"]
  answer: "Sign out of your account"
  why: "Signing out keeps your email and files private."
- q: "Why can you open your Google files from any computer?"
  options: ["They are saved online in your account", "They are saved on the keyboard", "They are printed"]
  answer: "They are saved online in your account"
  why: "Google saves your work online, so it goes wherever you sign in."
- q: "What do you need to use Gmail, Drive, Docs and Sheets?"
  options: ["One Google account", "A different account for each app", "A printer"]
  answer: "One Google account"
  why: "One account opens all the Google apps."
- q: "What does the grid of nine dots show?"
  options: ["The Google apps menu", "Your password", "The battery"]
  answer: "The Google apps menu"
  why: "Click it to open Drive, Docs, Sheets and more."
- q: "Where are your Google files kept?"
  options: ["Online, in your account", "Only on the hub computer", "On a flash disk"]
  answer: "Online, in your account"
  why: "So you can open them from any computer or phone."
:::

:::tutor
Many learners close the browser and think they have signed out. Show them the profile picture and the Sign out button.
Learners under 18 practise in the simulator only, unless a parent has given consent.
If a learner forgets their password, show "Forgot password?" and the recovery phone number from IT Fundamentals lesson 10.
:::
