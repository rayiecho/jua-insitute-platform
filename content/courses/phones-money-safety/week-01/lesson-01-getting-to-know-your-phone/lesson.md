---
id: "pms-w01-l01"
course: "phones-money-safety"
week: 1
order: 1
title: "Getting to know your phone"
goal: "You will use the buttons, home screen, notifications and basic gestures on a smartphone."
duration_min: 15
status: "draft"
glossary:
  - en: "smartphone"
    sw: "simu janja"
  - en: "screen"
    sw: "skrini"
  - en: "tap"
    sw: "gusa"
  - en: "swipe"
    sw: "telezesha"
  - en: "notification"
    sw: "arifa"
---

:::video
script: video-script.md
:::

:::text
A **smartphone** is a small computer in your pocket. You control it by touching the screen.

**Buttons:** the **power button** turns the screen on and off (hold it to switch the phone off). The **volume buttons** make sound louder or quieter.

**Gestures (finger moves):**

| Move | How | What it does |
|---|---|---|
| **Tap** | Touch once | Opens an app or chooses something |
| **Long press** | Touch and hold | Shows more options |
| **Swipe** | Slide your finger | Moves between screens |
| **Pinch** | Two fingers apart or together | Makes pictures bigger or smaller |

**Home screen:** your apps live here. **Swipe down** from the top to see **notifications** (new messages, missed calls) and quick switches like Wi-Fi and torch.
:::

:::illustration
src: images/phone-hands.webp
alt: "A young woman learning to use a smartphone at the hub with a facilitator"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a village hub holding a smartphone with both hands and smiling as a facilitator points at the screen, other learners at computers in the background."
:::

:::tip
Lost? Press the **Home** button or swipe up from the bottom of the screen to go back to the home screen.
:::

:::try
type: phone-sim
mode: "basics"
instructions: "Practise the basic moves on the practice phone."
start:
  screen: "lock"
tasks:
  - id: "unlock"
    text: "Press the power button and swipe up to unlock the phone."
    check: "phone_unlocked"
  - id: "open-app"
    text: "Tap the Camera app to open it, then go back to the home screen."
    check: "app_opened:Camera"
  - id: "notifications"
    text: "Swipe down from the top to see your notifications."
    check: "notifications_opened"
  - id: "torch"
    text: "Turn the torch on, then off, from the quick switches."
    check: "toggle_used:Torch"
  - id: "zoom"
    text: "Open the photo in Gallery and pinch to make it bigger."
    check: "pinch_zoom_used"
:::

:::quiz
- q: "How do you open an app?"
  options: ["Tap it once", "Shake the phone", "Press the volume button"]
  answer: "Tap it once"
  why: "A single tap opens apps."
- q: "Where do you see new messages and missed calls quickly?"
  options: ["Swipe down from the top", "Inside the Camera", "In the Settings for battery"]
  answer: "Swipe down from the top"
  why: "The notification area shows what's new."
- q: "How do you make a photo bigger?"
  options: ["Pinch with two fingers", "Long press the power button", "Turn the phone upside down"]
  answer: "Pinch with two fingers"
  why: "Spread two fingers apart to zoom in."
- q: "How do you switch the phone off?"
  options: ["Hold the power button", "Tap the screen once", "Press volume up"]
  answer: "Hold the power button"
  why: "A short press turns the screen on or off."
- q: "What is a long press?"
  options: ["Touch and hold, to see more options", "Tapping very fast", "Pressing the volume buttons"]
  answer: "Touch and hold, to see more options"
  why: "A small menu appears."
- q: "You're lost inside an app. How do you get back to the home screen?"
  options: ["Press Home, or swipe up from the bottom", "Switch the phone off", "Take out the SIM card"]
  answer: "Press Home, or swipe up from the bottom"
  why: "The home screen always comes back."
:::

:::tutor
Many learners already use phones but only for calls and WhatsApp. Build on what they know, and praise what they can already do.
Phones differ by brand; the simulator uses a common Android layout. Help learners find the same things on their own phone if they have one.
:::
