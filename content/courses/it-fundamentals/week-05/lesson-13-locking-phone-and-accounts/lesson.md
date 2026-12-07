---
id: itf-w05-l13
course: it-fundamentals
week: 5
order: 13
title: Locking your phone and your accounts
goal: You will lock your phone with a strong PIN, turn on 2-Step Verification for your Google account, and refuse anyone who asks for your code.
duration_min: 15
status: draft
glossary:
  - en: screen lock
    sw: kufuli ya skrini
  - en: PIN
    sw: namba ya siri
  - en: code
    sw: msimbo
  - en: account
    sw: akaunti
  - en: verification
    sw: uthibitisho
---

:::video
script: video-script.md
:::

:::text
Your phone holds your M-Pesa, your WhatsApp chats, your photos and your email. If someone picks it up and it is not locked, they can open all of it.

Today you add two strong locks: a **screen lock** on your phone, and **2-Step Verification** on your Google account.
:::

:::illustration
src: images/phone-lock-hand.webp
alt: A young woman at the hub holding her phone, setting a screen lock with a padlock shown on the screen
prompt: Generated scene in the Jua house style. A young Kenyan woman sitting at the Jua hub, holding her smartphone with both hands and smiling with confidence; on the phone screen a large gold padlock and a PIN keypad. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::text
**Lock 1: a screen lock**

On most Android phones: **Settings › Security** (or **Security and privacy**, or **Lock screen**) **› Screen lock › PIN**. Type a PIN, press OK, then type it again to confirm.

| Weak PIN: easy to guess | Strong PIN |
|---|---|
| 1234, 0000, 1111 | At least 6 numbers only you know |
| Your year of birth, like 1998 | Not your birthday or phone number |
| 2580 (straight down the keypad) | Easy for you to remember, hard for others to guess |
:::

:::illustration
src: images/phone-screen-lock.webp
alt: Two phone screens: Settings with Security and privacy and Screen lock marked 1 and 2, and the PIN keypad with OK marked 3
:::

:::tip
Every phone puts this in a slightly different place. If you cannot find it, open Settings and type **screen lock** in the search box at the top.
:::

:::text
**Lock 2: 2-Step Verification**

Your Google account (Gmail, Drive, YouTube and your Android phone) has a password. **2-Step Verification** adds a second lock: when someone signs in on a new phone or computer, Google sends a code to your phone. Without that code, they cannot get in, even if they know your password.

Turn it on: **Settings › Google › Manage your Google Account › Security › 2-Step Verification › Get started**. Type your phone number, then type the code Google sends you by SMS.
:::

:::illustration
src: images/two-step-code.webp
alt: A phone showing 2-Step Verification in the Google Account Security page, and a second phone with the SMS code arriving at the top of the screen
:::

:::warning
**Never share a code.** A code sent to your phone, from Google, M-Pesa, your bank or WhatsApp, is the key to your account. Safaricom, Google and banks will **never** call or text you to ask for it. Anyone who asks for your code is a thief, even if they sound friendly or say it is urgent.
:::

:::try
type: phone-security-sim
instructions: This practice phone belongs to Achieng. Make it safe, just like you would on your own phone.
tasks:
  - id: lock
    text: "Open Settings and set a screen lock with a strong PIN (not 1234, not a birth year)."
    check: screen_lock_set
  - id: two-step
    text: "In Settings › Google, turn on 2-Step Verification. Use your phone number and the code that arrives by SMS."
    check: two_step_on
  - id: secret
    text: "A new message has arrived in Messages. Read it and do the safe thing."
    check: code_kept_secret
success: "Achieng's phone is locked, her Google account has a second lock, and the thief got nothing. Well done!"
:::

:::quiz
- q: Which PIN is the strongest?
  options: ["1234", "Your year of birth", "A 6-number PIN only you know"]
  answer: "A 6-number PIN only you know"
  why: Long, and not something others can guess, like a birthday or 1234.
- q: What does 2-Step Verification do?
  options: ["Asks for a code from your phone when someone signs in on a new device", "Makes your password shorter", "Turns your phone off at night"]
  answer: "Asks for a code from your phone when someone signs in on a new device"
  why: Even if a thief learns your password, they cannot get in without the code sent to your phone.
- q: Someone calls and says, "This is Safaricom. Read me the code we just sent you." What do you do?
  options: ["Read the code to them", "Hang up and never share the code", "Send the code by SMS instead"]
  answer: "Hang up and never share the code"
  why: Safaricom, Google and banks never ask for your code. Anyone who asks is a thief.
- q: "Why lock your phone screen?"
  options: ["So nobody can open your M-Pesa, chats and photos", "To save battery", "To make it faster"]
  answer: "So nobody can open your M-Pesa, chats and photos"
  why: "An unlocked phone opens everything."
- q: "You can't find the screen lock setting. What can you do?"
  options: ["Open Settings and search \"screen lock\"", "Give up", "Ask a stranger to do it"]
  answer: "Open Settings and search \"screen lock\""
  why: "Every phone puts it in a slightly different place."
- q: "Why is 2580 a weak PIN?"
  options: ["It goes straight down the keypad", "It has too many numbers", "It is too hard to remember"]
  answer: "It goes straight down the keypad"
  why: "Patterns on the keypad are easy to guess."
:::

:::tutor
Many learners use 1234 or their birth year as a PIN, and some have no screen lock at all. Ask them, kindly and privately, to check their own phone after the lesson.
Menus differ between phone brands (Samsung, Tecno, Infinix, itel): if a learner cannot find Screen lock, show them the search box at the top of Settings.
2-Step Verification needs a working phone number. Learners who share a phone with family should use their own number if they have one.
Stress the warning many times: never share a code, with anyone, ever. This one habit stops most M-Pesa and WhatsApp account thefts.
:::
