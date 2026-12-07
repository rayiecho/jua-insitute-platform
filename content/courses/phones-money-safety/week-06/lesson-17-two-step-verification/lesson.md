---
id: "pms-w06-l17"
course: "phones-money-safety"
week: 6
order: 17
title: "Two-step verification"
goal: "You will turn on two-step verification for WhatsApp and your Google account, and keep your codes secret."
duration_min: 15
status: "draft"
glossary:
  - en: "verification"
    sw: "uthibitisho"
  - en: "code"
    sw: "msimbo"
  - en: "account"
    sw: "akaunti"
  - en: "recovery"
    sw: "urejeshaji"
---

:::video
script: video-script.md
:::

:::text
**Two-step verification** adds a second lock. Even if someone learns your password, they also need a second step, like a code or a PIN only you know.

**WhatsApp:** **Settings** → **Account** → **Two-step verification** → **Turn on**. Choose a 6-digit PIN and add your email. Now nobody can register your WhatsApp on another phone without that PIN.

**Google account:** go to your Google Account → **Security** → **2-Step Verification** → follow the steps (usually a code by SMS or a prompt on your phone).

**The big rule:** login **codes** sent to you by SMS are only for you. If anyone asks for a code, it's a trick to steal your account.
:::

:::tip
Add a recovery email or phone number to your accounts, so you can get back in if you're locked out.
:::

:::try
type: phone-sim
mode: "two-step"
instructions: "Turn on two-step verification on the practice phone."
start:
  apps: ["WhatsApp", "Google Account"]
tasks:
  - id: "whatsapp"
    text: "Turn on WhatsApp two-step verification with a 6-digit practice PIN."
    check: "two_step_on:WhatsApp"
  - id: "email"
    text: "Add a recovery email to WhatsApp two-step verification."
    check: "recovery_email_added:WhatsApp"
  - id: "google"
    text: "Turn on 2-Step Verification for the Google account."
    check: "two_step_on:Google"
  - id: "code"
    text: "A 'friend' messages asking for the code you just received. Choose what to do."
    check: "answer_matches:refuse"
:::

:::quiz
- q: "What does two-step verification do?"
  options: ["Adds a second lock, like a code or PIN", "Makes your password shorter", "Shares your account with friends"]
  answer: "Adds a second lock, like a code or PIN"
  why: "A thief needs both steps."
- q: "Where is WhatsApp two-step verification?"
  options: ["Settings, Account, Two-step verification", "Camera, Settings", "Status"]
  answer: "Settings, Account, Two-step verification"
  why: "Turn it on and choose a 6-digit PIN."
- q: "Someone asks for a login code sent to your phone. What is it?"
  options: ["A trick to steal your account", "Normal", "A prize"]
  answer: "A trick to steal your account"
  why: "Codes are only for you."
- q: "How many digits is the WhatsApp two-step PIN?"
  options: ["6", "2", "12"]
  answer: "6"
  why: "Choose 6 digits and add your email."
- q: "Why add a recovery email or phone?"
  options: ["To get back in if you're locked out", "To get more messages", "To make the phone faster"]
  answer: "To get back in if you're locked out"
  why: "Keep it up to date."
- q: "Where do you turn on 2-Step Verification for Google?"
  options: ["Google Account → Security", "The Play Store", "The calculator"]
  answer: "Google Account → Security"
  why: "Then follow the steps."
:::

:::tutor
Menu names can change slightly with app updates; help learners search in Settings if a step looks different.
Learners need data for real Google setup; the simulator works without it.
:::
