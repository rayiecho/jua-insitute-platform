---
id: "gws-w03-l09"
course: "google-workspace"
week: 3
order: 9
title: "Sending your CV as a PDF"
goal: "You will download your CV as a PDF and send it by email, or share a view-only link."
duration_min: 15
status: "draft"
glossary:
  - en: "download"
    sw: "pakua"
  - en: "PDF"
    sw: "PDF"
  - en: "attachment"
    sw: "kiambatisho"
  - en: "link"
    sw: "kiungo"
---

:::video
script: video-script.md
:::

:::text
Employers usually want your CV as a **PDF**. A PDF looks the same on every phone and computer, and nobody can change it by mistake.

**To make a PDF:** in your CV, click **File** → **Download** → **PDF Document (.pdf)**. The PDF is saved on the computer, in **Downloads**.

**To send it:** in Gmail, write a short email and click the **paperclip** to attach **My CV.pdf**.

**Or share a link:** click **Share** → under General access choose **Anyone with the link** → **Viewer** → **Copy link**, and paste it into your email.
:::

:::tip
Give the PDF a clear name, like **Achieng Otieno CV.pdf**, so the employer can find it.
:::

:::warning
Use **Anyone with the link** only for files you are happy for others to see, like a CV. Never for chama money records.
:::

:::try
type: docs-sim
mode: "export"
instructions: "Send your CV to an example employer as a PDF."
start:
  document: "My CV"
tasks:
  - id: "download"
    text: "Download My CV as a PDF Document."
    check: "downloaded_as:pdf"
  - id: "email"
    text: "In the email practice, write to jobs@example.com with the subject Application: Shop assistant."
    uses: "email-sim"
    check: "email_to:jobs@example.com"
  - id: "attach"
    text: "Attach My CV.pdf to the email."
    check: "attachment_name:My CV.pdf"
  - id: "send"
    text: "Add a greeting, one sentence and a sign-off, then send."
    check: "email_sent_valid"
:::

:::quiz
- q: "Why send a CV as a PDF?"
  options: ["It looks the same everywhere and can't be changed by mistake", "It makes the CV free", "It adds pictures automatically"]
  answer: "It looks the same everywhere and can't be changed by mistake"
  why: "PDFs keep your layout neat on any device."
- q: "Where do you find Download as PDF?"
  options: ["File, then Download", "Insert, then Table", "The Share button"]
  answer: "File, then Download"
  why: "File, then Download, then PDF Document."
- q: "Where does the downloaded PDF go?"
  options: ["The Downloads folder on the computer", "The Recycle Bin", "The calendar"]
  answer: "The Downloads folder on the computer"
  why: "Downloads keeps files you save from the internet."
- q: "What does PDF keep the same on every phone and computer?"
  options: ["How the document looks", "Your password", "The file's colour"]
  answer: "How the document looks"
  why: "That's why CVs are sent as PDFs."
- q: "How do you send your CV PDF to an employer?"
  options: ["Attach it to an email", "Read it on the phone", "Post it on status"]
  answer: "Attach it to an email"
  why: "Use the paperclip in Gmail."
- q: "Which is a good CV file name?"
  options: ["Achieng Otieno CV.pdf", "Document1.pdf", "aaa.pdf"]
  answer: "Achieng Otieno CV.pdf"
  why: "The employer knows whose CV it is."
:::

:::tutor
After downloading, learners can't find the file. Show the Downloads folder, and the small download bar in the browser.
The subject contains a colon, so it is quoted in the file; learners just type it normally.
jobs@example.com is an example address; nothing is really sent.
:::
