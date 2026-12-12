---
id: "itf-w07-l21"
course: "it-fundamentals"
week: 7
order: 21
title: "Applying for jobs online"
goal: "You will recognise genuine job adverts, avoid job scams, and send a clear job application email with your CV attached."
duration_min: 15
status: "draft"
glossary:
  - en: "job advert"
    sw: "tangazo la kazi"
  - en: "application"
    sw: "maombi"
  - en: "CV"
    sw: "wasifu (CV)"
  - en: "attachment"
    sw: "kiambatisho"
  - en: "deadline"
    sw: "tarehe ya mwisho"
---

:::video
script: video-script.md
:::

:::text
Many jobs, internships and opportunities are advertised online: on company websites, job sites, LinkedIn and organisation pages.

**A genuine job advert usually has:**
- the organisation's name and a real contact (email or website)
- what the job involves and who should apply
- how to apply and a **deadline**

**Warning signs of a job scam:**
- You must **pay** a fee to apply, for training, or for a uniform
- Very high pay for very little work
- Only a phone number, no organisation or address
- They ask for your **PIN** or ask you to send money

**Never pay to get a job.**

**A good application email:**
- **Subject:** the job title and your name, e.g. *Application: Shop Assistant – Achieng Otieno*
- **Greeting:** *Dear Hiring Manager,*
- **2–4 short sentences:** the job you're applying for, one or two skills, and that your CV is attached
- **Closing:** *Kind regards,* your full name and phone number
- **Attach your CV** (as a PDF if you can), and check it's attached before you click Send
:::

:::illustration
src: images/job-email.webp
alt: "A learner sending a job application email with a CV attached"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young man at a hub computer smiling as he clicks Send on an email, a small document icon attached, a printed CV beside the keyboard."
:::

:::warning
Real employers do not ask you to pay to apply, to be interviewed, or to start work. If someone asks for money, stop and report it.
:::

:::try
type: email-sim
instructions: "First decide which job adverts are real. Then send an application email for the real one, with your CV attached."
inbox:
  - from: "Mama Grace Supermarket <jobs@mamagrace.co.ke>"
    subject: "Shop assistant needed – apply by 30 March"
    body: "We are hiring a shop assistant in Muhoroni. Basic computer skills needed. Email your CV to jobs@mamagrace.co.ke by 30 March."
    answer: "real"
  - from: "Agent Kevin <0712XXXXXX>"
    subject: "URGENT JOBS ABROAD!!! KSh 150,000 per month"
    body: "No experience needed. Send KSh 3,000 registration fee to secure your place today."
    answer: "scam"
attachments_available: ["My_CV.pdf"]
tasks:
  - id: "sort"
    text: "Mark each advert as real or scam."
    check: "adverts_sorted_correctly"
  - id: "subject"
    text: "Write a clear subject with the job title and your name."
    check: "subject_contains:Application"
  - id: "body"
    text: "Write a short, polite email (greeting, 2–4 sentences, closing with your name and phone)."
    check: "email_checked"
  - id: "attach"
    text: "Attach My_CV.pdf and send to the real employer."
    check: "sent_with_attachment:My_CV.pdf"
:::

:::quiz
- q: "A 'job' asks you to pay KSh 3,000 to register. What is it most likely to be?"
  options: ["A scam", "A normal job", "A government job"]
  answer: "A scam"
  why: "Never pay to get a job."
- q: "Which is the best subject line for a job application?"
  options: ["Application: Shop Assistant – Achieng Otieno", "hello", "Please read!!!"]
  answer: "Application: Shop Assistant – Achieng Otieno"
  why: "It tells the employer exactly what the email is."
- q: "What should you check before clicking Send?"
  options: ["That your CV is attached", "That your email is very long", "That you used capital letters everywhere"]
  answer: "That your CV is attached"
  why: "A missing attachment is a very common mistake."
:::

:::tutor
Connect this lesson with the Google Workspace CV lesson if the learner is taking both programmes.
Job adverts in the simulator are examples. Don't recommend specific job websites as guaranteed safe; teach the warning signs instead.
:::
