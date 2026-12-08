# Consent form: voice recordings for testing (eval-consent-v1)

*Print two copies: one for the volunteer, one for Jua's locked file. Read it aloud in the volunteer's language if they prefer. Only adults (18 or over) may volunteer.*

---

**Jua Institute: help us test our voice tutor**

We are checking how well computers understand Kenyan and Rwandan voices, so that the Jua tutor understands you better. We are asking you to read about **20 short sentences** aloud. This takes about 10 minutes.

**What we record:** only you reading the sentences we give you. Please do **not** say your name, phone number or anything private.

**How we use it:** only inside Jua, to measure how well speech recognition works (and, later, maybe to train a small model that understands local accents better). Your recordings are **never** published, sold or shared outside Jua. They are **not** sent to Mozilla Common Voice. This is separate from "Give Your Voice".

**Where they are kept:** on Jua's own computers, in a locked folder that only the people running the test can open. Your recordings are labelled with a code, not your name. This paper is the only place your name and the code are together.

**How long:** until the test work ends, and never more than 3 years. Then we delete them.

**Your choice:** this is voluntary. Saying no changes nothing about your courses, marks, access or any scholarship. You can **stop at any time**, and you can **withdraw later**: tell a facilitator or email info@juainstitute.tech, and we delete your recordings within 7 days. Recordings already used in a test result that shows only totals (for example "8% of words wrong") cannot be taken out of that total, but the recordings themselves are deleted.

**The law:** we follow Kenya's Data Protection Act, 2019 and Rwanda's Law No. 058/2021 on the protection of personal data and privacy.

---

Volunteer code (filled in by staff): ____________ Languages read: ☐ English ☐ Kiswahili ☐ Dholuo ☐ Kinyarwanda

☐ I am 18 or older.
☐ I understand what is recorded and how it is used, and I agree.

Name: ______________________ Signature: ____________ Date: ___________

Staff name: ______________________ Signature: ____________

---

*Staff: after signing, add a row in the `voice_eval_consents` table (volunteer code, date, form version `eval-consent-v1`, languages, 18+ confirmed, number of clips, your email). If the volunteer withdraws, set `withdrawn_at` and delete their clips the same day. No clip may be used unless its volunteer's row exists and is not withdrawn.*
