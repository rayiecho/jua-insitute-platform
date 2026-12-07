---
id: itf-w04-l11
course: it-fundamentals
week: 4
order: 11
title: Writing and sending an email
goal: You will write and send a clear, polite email with a subject, greeting, message and sign-off, and reply to an email.
duration_min: 15
status: draft
glossary:
  - en: subject
    sw: kichwa cha barua
  - en: send
    sw: tuma
  - en: reply
    sw: jibu
  - en: attachment
    sw: kiambatisho
  - en: greeting
    sw: salamu
---

:::video
script: video-script.md
:::

:::text
A good email is like a good letter: clear, short and polite.

**The five parts of a good email**

| Part | Example |
|---|---|
| **To** | buyer@kisumufreshmarket.co.ke |
| **Subject** | Avocados for sale: 200 pieces |
| **Greeting** | Dear Mr. Ouma, |
| **Message** | I am a farmer in Ogwedhi. I have 200 ripe avocados for sale at KSh 15 each. I can deliver to Kisumu on Friday. |
| **Sign-off** | Kind regards, Achieng Otieno, 07XX XXX XXX |
:::

:::illustration
src: images/email-to-buyer.webp
alt: A learner at the hub writing an email about avocados for sale, with a basket of avocados beside the computer
prompt: Generated scene in the Jua house style. A young farmer-learner at a hub computer typing an email, a basket of ripe avocados on the table beside them, an envelope icon flying from the screen towards a small market building. Warm flat illustration, soft gold and charcoal palette, no readable text, no brand logos.
:::

:::tip
The subject is the first thing people see. Make it say what the email is about, so it gets opened.
:::

:::text
**Sending:** check the address carefully, read your email once, then click **Send**.

**Replying:** open the email and click **Reply**. Your answer goes back to the person who wrote to you. The subject stays the same.

**Attachments:** to send a file, like your CV or a photo, click the **paperclip** and choose the file from its folder.
:::

:::illustration
src: images/compose-window.webp
alt: The new email window with the To, Subject, message area, paperclip and Send button highlighted
prompt: Real screenshot from a hub computer of the email "New message" window. Highlight with numbered gold circles: 1 To, 2 Subject, 3 the message area, 4 the paperclip (attach), 5 Send. Use a practice account; blur any personal details.
:::

:::warning
Check the **To** address twice before you click Send. One wrong letter sends your email to a stranger.
:::

:::try
type: email-sim
mode: compose
instructions: You grow avocados in Ogwedhi. Write to Mr. Ouma, a buyer at Kisumu Fresh Market, offering to sell him 200 avocados.
task:
  to: "buyer@kisumufreshmarket.co.ke"
  context: "200 ripe avocados, KSh 15 each, delivery to Kisumu on Friday"
must_include:
  - id: to
    rule: "To field equals buyer@kisumufreshmarket.co.ke"
    feedback_fail: "Check the To address. It must be exactly buyer@kisumufreshmarket.co.ke"
  - id: subject
    rule: "subject is filled and mentions avocados"
    feedback_fail: "Add a subject that says what the email is about, like: Avocados for sale"
  - id: greeting
    rule: "message starts with a greeting such as Dear, Hello or Good morning"
    feedback_fail: "Start with a polite greeting, like: Dear Mr. Ouma,"
  - id: message
    rule: "message mentions the quantity, the price and the delivery day"
    feedback_fail: "Say how many avocados, the price, and when you can deliver."
  - id: sign-off
    rule: "message ends with a sign-off and the learner's name"
    feedback_fail: "End with a sign-off and your name, like: Kind regards, Achieng"
then:
  reply_task:
    incoming:
      from: "buyer@kisumufreshmarket.co.ke"
      subject: "Re: Avocados for sale"
      text: "Dear Achieng, thank you. I will take all 200. Can you deliver by 10am on Friday? Mr. Ouma"
    instructions: "Reply to Mr. Ouma and confirm the delivery time."
    check: reply_sent_with_greeting_and_signoff
success: "Your email is sent! Mr. Ouma has replied, and you answered like a professional."
:::

:::quiz
- q: Which is the best subject for an email offering avocados to a buyer?
  options: ["Avocados for sale: 200 pieces", "Hello", "Please read"]
  answer: "Avocados for sale: 200 pieces"
  why: A clear subject tells the buyer what the email is about before they open it.
- q: Which is a polite way to start an email to a buyer?
  options: ["Dear Mr. Ouma,", "Hey you", "Buy my avocados"]
  answer: "Dear Mr. Ouma,"
  why: A polite greeting with the person's name makes a good first impression.
- q: How do you send a file, like your CV, with an email?
  options: ["Click the paperclip and choose the file", "Type the file name in the subject", "Press Ctrl + S"]
  answer: "Click the paperclip and choose the file"
  why: The paperclip adds an attachment to your email.
- q: "When you click Reply, what happens to the subject?"
  options: ["It stays the same", "It is deleted", "It becomes your name"]
  answer: "It stays the same"
  why: "Your answer goes back to the person who wrote."
- q: "What should you check before clicking Send?"
  options: ["The To address", "The colour of the screen", "The time"]
  answer: "The To address"
  why: "A wrong address sends your email to the wrong person."
- q: "What makes a good email?"
  options: ["Clear, short and polite", "Very long, all in capitals", "No subject and no greeting"]
  answer: "Clear, short and polite"
  why: "Like a good letter."
- q: "Which is a good subject for applying for a job?"
  options: ["Application: Shop assistant", "Hi", "(no subject)"]
  answer: "Application: Shop assistant"
  why: "The subject says what the email is about."
- q: "Which sign-off is polite?"
  options: ["Kind regards, Achieng Otieno", "Bye!!!", "Reply fast"]
  answer: "Kind regards, Achieng Otieno"
  why: "Add your name and phone number."
- q: "Where do emails you sent go?"
  options: ["The Sent folder", "Spam", "The desktop"]
  answer: "The Sent folder"
  why: "You can check what you sent."
- q: "You forgot to attach your CV. What do you do?"
  options: ["Send a short new email with the CV attached", "Do nothing", "Send the CV as a photo of the screen"]
  answer: "Send a short new email with the CV attached"
  why: "Say sorry briefly and attach it."
:::

:::tutor
Learners often write the whole message in the subject line, or skip the greeting. Point to the five parts in the table.
Encourage short paragraphs and full sentences, not SMS-style spelling ("pliz", "u").
The buyer address in the simulator is invented; make sure learners do not send real emails to it.
Connect to real life: ask learners who they might email for real, such as a school, a buyer or a job.
:::
