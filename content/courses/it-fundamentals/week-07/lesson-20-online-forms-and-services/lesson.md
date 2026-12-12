---
id: "itf-w07-l20"
course: "it-fundamentals"
week: 7
order: 20
title: "Online forms and government services"
goal: "You will fill in an online form correctly and use official government service websites safely."
duration_min: 15
status: "draft"
glossary:
  - en: "form"
    sw: "fomu"
  - en: "required field"
    sw: "sehemu ya lazima"
  - en: "reference number"
    sw: "nambari ya kumbukumbu"
  - en: "official"
    sw: "rasmi"
  - en: "upload"
    sw: "pakia"
---

:::video
script: video-script.md
:::

:::text
Many services are now online: applying for documents, registering a business, paying for services, or applying for jobs and scholarships. Most of them use **online forms**.

**Official government service portals:**
| Country | Portal | Official address |
|---|---|---|
| Kenya | eCitizen | **ecitizen.go.ke** |
| Rwanda | Irembo | **irembo.gov.rw** |

Always type the address yourself, or check it carefully. Kenyan government sites end in **.go.ke**; Rwandan government sites end in **.gov.rw**.

**Filling in a form well:**
1. **Read the whole form first.** Know what documents you need (ID, photo, certificate).
2. Fields marked with a star **\*** are **required**. You can't submit without them.
3. Type your name **exactly as it is on your ID**.
4. **Upload** documents as clear photos or PDFs. Check the file opened correctly.
5. After submitting, **save the reference number** or receipt. Take a screenshot or write it down.
:::

:::illustration
src: images/online-form.webp
alt: "A learner filling in an online form on a hub computer, with a reference number appearing on screen"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A young woman at a hub computer filling in a simple online form, a small confirmation box with a reference number glowing gold on screen, a notebook beside her."
:::

:::warning
Fake websites copy government sites to steal money and personal details. Be careful with links in SMS or WhatsApp messages, and with agents who ask for extra money to 'speed up' your application. Pay only through the official site's payment steps.
:::

:::try
type: browser-sim
instructions: "Find the official service website and fill in a practice form correctly. (This is a practice form; nothing is really submitted.)"
start:
  home_page: "search"
tasks:
  - id: "find-official"
    text: "Search for the government services portal for your country and open the official one."
    check: "clicked_safe_result"
  - id: "fill-form"
    text: "Fill in the practice form: name as on your ID, date of birth, phone number and email. Complete all required fields."
    check: "form_required_complete"
  - id: "upload"
    text: "Upload the practice ID photo provided."
    check: "file_uploaded"
  - id: "reference"
    text: "Submit, then copy the reference number into the box."
    check: "reference_saved"
searches:
  - query_match: ["ecitizen"]
    results:
      - title: "eCitizen: Government services for Kenya"
        address: "ecitizen.go.ke"
        text: "The official portal for Kenyan government services."
        safe: true
        reason: "Official .go.ke address."
      - title: "eCitizen FAST service: we apply for you in 1 hour!"
        address: "ecitizen-fast-help.com"
        text: "Pay KSh 2,000 extra and we do everything. Send your ID photo and PIN."
        label: "Ad"
        safe: false
        reason: "Not a government address, and asks for extra money and your PIN."
  - query_match: ["irembo"]
    results:
      - title: "Irembo: Government services for Rwanda"
        address: "irembo.gov.rw"
        text: "The official portal for Rwandan government services."
        safe: true
        reason: "Official .gov.rw address."
      - title: "Irembo agent: urgent processing"
        address: "irembo-agent-urgent.net"
        text: "Pay extra for urgent service. Send your ID and MoMo PIN."
        label: "Sponsored"
        safe: false
        reason: "Not a government address, and asks for your PIN."
practice_form:
  fields:
    - name: "full_name"
      label: "Full name (as on ID)"
      required: true
    - name: "dob"
      label: "Date of birth"
      required: true
    - name: "phone"
      label: "Phone number"
      required: true
    - name: "email"
      label: "Email"
      required: false
    - name: "id_photo"
      label: "Upload ID photo"
      required: true
      kind: "file"
:::

:::quiz
- q: "Which is the official Kenyan government services portal?"
  options: ["ecitizen.go.ke", "ecitizen-fast-help.com", "ecitizen.win"]
  answer: "ecitizen.go.ke"
  why: "Kenyan government sites end in .go.ke."
- q: "What does a star (*) next to a field usually mean?"
  options: ["It's required", "It's optional", "It's an advert"]
  answer: "It's required"
  why: "You can't submit until required fields are filled."
- q: "What should you do right after submitting a form?"
  options: ["Save the reference number", "Close the browser quickly", "Send your PIN to the agent"]
  answer: "Save the reference number"
  why: "You'll need it to follow up."
:::

:::tutor
Don't walk learners through real government applications or fees in detail: services, steps and fees change. Teach the habits: official address, required fields, exact names, clear uploads, saving the reference number, and refusing 'speed-up' payments.
Kenya: ecitizen.go.ke. Rwanda: irembo.gov.rw.
:::
