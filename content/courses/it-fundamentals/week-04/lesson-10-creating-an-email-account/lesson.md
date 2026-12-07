---
id: itf-w04-l10
course: it-fundamentals
week: 4
order: 10
title: Creating an email account
goal: You will explain what email is, choose a good email address, and create an email account safely.
duration_min: 15
status: draft
glossary:
  - en: email
    sw: barua pepe
  - en: email address
    sw: anwani ya barua pepe
  - en: account
    sw: akaunti
  - en: inbox
    sw: kisanduku cha barua
  - en: sign in
    sw: ingia
---

:::video
script: video-script.md
:::

:::text
**Email** is a letter you send over the internet. It arrives in seconds, anywhere in the world, and it is free.

You need email to apply for jobs and scholarships, open accounts on websites, get school results and talk to businesses.

Every email account has an **email address**, like a postal address. For example:

**achieng.otieno@gmail.com**

- **achieng.otieno** is the name you choose.
- **@** is said "at".
- **gmail.com** is the email company.
:::

:::illustration
src: images/new-email.webp
alt: A learner smiling at the screen as a new email arrives in their inbox
prompt: Generated scene in the Jua house style. A young learner at a hub computer smiling as an envelope icon with a gold glow arrives on the screen. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::text
**Choose a good email address**

You will use it for jobs and school, so keep it serious and simple.

- **Good:** achieng.otieno, otieno.achieng2026, achieng.ogwedhi
- **Not good:** sweetgirl254, bigboss_money, achieng123xyz

**Creating the account (Gmail, step by step)**

1. Open the browser and go to **gmail.com**. Click **Create account**.
2. Type your **first name** and **last name**.
3. Type your **date of birth**.
4. Choose your **email address**.
5. Create a **strong password**, like you learned in lesson 9.
6. Add your **phone number** so you can get your account back if you forget the password.
7. Read and accept the rules. Your **inbox** opens!
:::

:::illustration
src: images/create-account-form.webp
alt: The create account form with the name, email address and password boxes highlighted
prompt: Real screenshot from a hub computer of the Gmail "Create account" steps (name, email address and password pages). Highlight the name boxes, the email address box and the password box with numbered gold circles 1, 2, 3. Blur any personal details.
:::

:::tip
Write your email address in your exercise book. Do **not** write your password there. Keep it in your head.
:::

:::warning
If you are under 18, ask a parent or guardian before creating an account. Never create an account using someone else's name.
:::

:::try
type: email-sim
mode: create-account
instructions: "Create your practice email account. This is practice only: do not use a password you really use."
form:
  fields: ["First name", "Last name", "Date of birth", "Email address", "Password", "Phone number"]
checks:
  - id: good-address
    rule: "address has no rude, joking or money words and contains part of the learner's name"
    feedback_fail: "Choose a serious address with your name, for example achieng.otieno."
  - id: strong-password
    rule: "password has at least 12 characters and is not the learner's name, birthday or phone number"
    feedback_fail: "Make it longer and harder to guess. Try a short sentence, like MyGoatEats3Mangoes!"
  - id: phone-added
    rule: "phone number field is filled"
    feedback_fail: "Add a phone number so you can recover your account."
success: "Your practice inbox is ready. Welcome to email!"
:::

:::quiz
- q: Which is the best email address for a job application?
  options: ["achieng.otieno@gmail.com", "sweetgirl254@gmail.com", "bigboss_money@gmail.com"]
  answer: "achieng.otieno@gmail.com"
  why: A serious address with your name looks professional.
- q: How do you say the symbol @ in an email address?
  options: ["at", "and", "dot"]
  answer: "at"
  why: achieng.otieno@gmail.com is read "achieng dot otieno at gmail dot com".
- q: Why should you add your phone number to your email account?
  options: ["To get your account back if you forget your password", "To receive free airtime", "To make your inbox bigger"]
  answer: "To get your account back if you forget your password"
  why: The email company sends a code to your phone to help you recover your account.
- q: "In achieng.otieno@gmail.com, what is gmail.com?"
  options: ["The email company", "The person's name", "The password"]
  answer: "The email company"
  why: "The part after @ is the company."
- q: "Why do you need an email address?"
  options: ["To apply for jobs and scholarships and open accounts", "To charge your phone", "To type faster"]
  answer: "To apply for jobs and scholarships and open accounts"
  why: "Email arrives in seconds, anywhere, for free."
- q: "Where do you start making a Gmail account?"
  options: ["gmail.com → Create account", "In Calculator", "In the Recycle Bin"]
  answer: "gmail.com → Create account"
  why: "Then type your name and date of birth."
- q: "What makes a strong email password?"
  options: ["A long sentence only you know", "Your name", "123456"]
  answer: "A long sentence only you know"
  why: "Long is strong."
- q: "Why add your phone number to your email account?"
  options: ["To get back in if you forget your password", "To get more spam", "To pay less"]
  answer: "To get back in if you forget your password"
  why: "Recovery keeps your account safe."
- q: "Which is NOT a good email address for jobs?"
  options: ["bigboss_money", "achieng.otieno", "otieno.achieng2026"]
  answer: "bigboss_money"
  why: "Keep it serious and simple."
- q: "Where do you check new emails in Gmail?"
  options: ["The Inbox", "The Trash", "The Recycle Bin"]
  answer: "The Inbox"
  why: "New emails arrive in the Inbox."
:::

:::tutor
At the hub, decide in advance whether learners create real accounts (with a parent's consent for under-18s) or only practise in the simulator. Gmail needs a phone number to verify, and some learners may not have one.
Help learners write the address correctly in their book; the dot and the @ are easy to miss.
Never let learners save passwords in the hub browser. Show them how to sign out at the end of each session.
:::
