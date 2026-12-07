---
id: "pms-w01-l02"
course: "phones-money-safety"
week: 1
order: 2
title: "Settings, storage and battery"
goal: "You will free up storage, make your battery last longer, and find important settings."
duration_min: 15
status: "draft"
glossary:
  - en: "settings"
    sw: "mipangilio"
  - en: "storage"
    sw: "hifadhi"
  - en: "battery"
    sw: "betri"
  - en: "update"
    sw: "sasisha"
---

:::video
script: video-script.md
:::

:::text
**Settings** (the gear icon) controls your phone.

**Storage full?** Go to **Settings** → **Storage**. Videos, photos, WhatsApp media and unused apps take the most space.

- Delete old **videos** and blurry photos.
- In WhatsApp, delete large videos you don't need.
- **Uninstall** apps you never use: long press the app → **Uninstall**.

**Battery dying fast?**

- Lower the **screen brightness**.
- Turn off **Wi-Fi, Bluetooth and location** when you don't need them.
- Turn on **Battery saver**.
- Close apps you're not using.

**Updates:** when the phone asks to **update** the system or apps, do it on Wi-Fi. Updates fix safety problems.
:::

:::tip
Charge before the battery drops below 20%, and avoid using cheap, damaged chargers. They can harm your phone.
:::

:::try
type: phone-sim
mode: "settings"
instructions: "Fix a slow phone with full storage and a weak battery."
start:
  storage_used_percent: 96
  battery_percent: 18
  apps: ["Calculator", "Old Game", "Unused Radio", "WhatsApp", "Camera"]
  large_videos: 3
tasks:
  - id: "storage"
    text: "Open Settings, then Storage, and see what takes the most space."
    check: "settings_opened:Storage"
  - id: "delete-videos"
    text: "Delete the 3 large old videos."
    check: "videos_deleted>=3"
  - id: "uninstall"
    text: "Uninstall Old Game and Unused Radio."
    check: "apps_uninstalled>=2"
  - id: "saver"
    text: "Turn on Battery saver."
    check: "battery_saver_on"
  - id: "brightness"
    text: "Lower the screen brightness."
    check: "brightness_lowered"
:::

:::quiz
- q: "What usually takes the most storage?"
  options: ["Videos", "Text messages", "Contacts"]
  answer: "Videos"
  why: "Videos are large files."
- q: "Which helps the battery last longer?"
  options: ["Turning on Battery saver", "Making the screen as bright as possible", "Leaving Bluetooth on all day"]
  answer: "Turning on Battery saver"
  why: "Battery saver reduces what drains power."
- q: "Why install updates?"
  options: ["They fix safety problems", "They delete your photos", "They make calls free"]
  answer: "They fix safety problems"
  why: "Updates close holes that criminals could use."
- q: "Where do you see what fills your phone's storage?"
  options: ["Settings → Storage", "The camera", "The keyboard"]
  answer: "Settings → Storage"
  why: "Usually videos and WhatsApp media fill it."
- q: "How do you remove an app you never use?"
  options: ["Long press it and tap Uninstall", "Turn the phone off", "Delete your photos"]
  answer: "Long press it and tap Uninstall"
  why: "It frees space."
- q: "When is the best time to install a phone update?"
  options: ["When you have Wi-Fi", "When your bundle is almost finished", "Never"]
  answer: "When you have Wi-Fi"
  why: "Updates are big but they protect you."
:::

:::tutor
Warn learners not to delete photos or files they need; check before deleting. Suggest backing up important photos first (for example to Google Photos, if they have an account and data).
Settings names differ by phone brand; help learners search inside Settings using the search bar.
:::
