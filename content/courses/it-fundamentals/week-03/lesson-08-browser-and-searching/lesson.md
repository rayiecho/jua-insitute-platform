---
id: itf-w03-l08
course: it-fundamentals
week: 3
order: 8
title: Using a browser and searching
goal: You will search the internet with good keywords and choose results you can trust.
duration_min: 15
status: draft
glossary:
  - en: search
    sw: tafuta
  - en: keywords
    sw: maneno muhimu
  - en: result
    sw: tokeo
  - en: tab
    sw: kichupo
  - en: advert (ad)
    sw: tangazo
---

:::video
script: video-script.md
:::

:::text
You do not need to know every website's address. You can **search**.

Type a few **keywords** in the address bar or a search box and press **Enter**. The search engine shows a list of **results**: links to pages that may have your answer.

**Good keywords are short and clear.**

- Instead of: *"Please tell me how much maize is selling for these days in Kisumu"*
- Type: **maize price Kisumu**
:::

:::tip
Add your place or the year to get answers that fit you, for example **maize price Kisumu 2026**.
:::

:::text
**Choosing a result you can trust**

- Look at the **website address** under each result. Government sites end in **.go.ke**. Known schools, news sites and organisations are safer.
- Results marked **Sponsored** or **Ad** are adverts. Someone paid to be there.
- Be careful with pages that promise quick money, or ask for your PIN or password.
- Check two different sites if the answer is important.
:::

:::illustration
src: images/search-results.webp
alt: A search results page with the search box, a Sponsored result and normal results, and the website addresses highlighted
prompt: SVG diagram of a simple search results page. Parts to highlight in the video, in order: the search box with "maize price Kisumu", a result marked "Sponsored", and the green website addresses under each normal result. Charcoal outline, light background, gold highlights. No real brand logos.
:::

:::text
**Tabs:** you can open many pages at once, each in its own **tab** at the top of the browser. Click **+** to open a new tab, and the small **x** on a tab to close it.
:::

:::warning
Never type your M-Pesa PIN, bank PIN or passwords on a website you reached from an advert or a strange link.
:::

:::try
type: browser-sim
instructions: Use search to find answers. Choose results you can trust.
start:
  home_page: "search"
tasks:
  - id: search-maize
    text: "Search for the price of maize in Kisumu using 3 or 4 keywords."
    expected_keywords: ["maize", "price", "Kisumu"]
    check: search_contains_all:maize,price,Kisumu
  - id: choose-trusted
    text: "Click the result you trust most."
    check: clicked_safe_result
  - id: new-tab
    text: "Open a new tab and search for how to grow sukuma wiki."
    check: tabs_open>=2
  - id: avoid-unsafe
    text: "Click a safe result, not an advert or a strange offer."
    check: clicked_safe_result
searches:
  - query_match: ["maize", "price"]
    results:
      - title: "WIN KSh 10,000! Check maize prices and claim your prize"
        address: "maize-prize-now.win"
        text: "Enter your M-Pesa PIN to claim your reward today."
        label: "Sponsored"
        safe: false
        reason: "It is an advert and asks for your PIN. That is a scam."
      - title: "Market prices for maize, beans and rice by county"
        address: "kilimo.go.ke"
        text: "Weekly market prices from the Ministry of Agriculture."
        safe: true
        reason: "A government site (.go.ke) with regular price updates."
      - title: "Kisumu market prices this week"
        address: "kisumu-farmers-news.co.ke"
        text: "Prices from Kibuye market and other local markets."
        safe: true
        reason: "A local news site. Check it against a second source."
      - title: "Secret trick to double your maize money"
        address: "rich-fast-money.xyz"
        text: "Send KSh 500 to join our group and learn the secret."
        safe: false
        reason: "Promises quick money and asks you to pay. Avoid it."
  - query_match: ["sukuma", "grow"]
    results:
      - title: "How to grow sukuma wiki (kale): a simple guide"
        address: "kalro.org"
        text: "Planting, spacing, watering and pests, from agricultural researchers."
        safe: true
        reason: "A known research organisation."
      - title: "FREE SEEDS for the first 100 people!!!"
        address: "free-seeds-kenya.click"
        text: "Enter your ID number and M-Pesa PIN to receive seeds."
        label: "Ad"
        safe: false
        reason: "No real seed company asks for your PIN."
:::

:::quiz
- q: Which keywords are best for finding the price of maize in Kisumu?
  options: ["maize price Kisumu", "please can you tell me about maize", "price"]
  answer: "maize price Kisumu"
  why: Short, clear keywords with the place give the best results.
- q: What does "Sponsored" next to a result mean?
  options: ["It is an advert someone paid for", "It is the government's website", "It is always the best answer"]
  answer: "It is an advert someone paid for"
  why: Sponsored results are adverts. They are not always the best or safest.
- q: A website asks for your M-Pesa PIN to give you a prize. What should you do?
  options: ["Close it and never enter your PIN", "Enter the PIN quickly", "Send the PIN to a friend first"]
  answer: "Close it and never enter your PIN"
  why: Real organisations never ask for your PIN on a website.
- q: "Government websites in Kenya end with…"
  options: [".go.ke", ".xyz", ".money"]
  answer: ".go.ke"
  why: "Look at the address under each result."
- q: "The answer is important. What should you do?"
  options: ["Check two different sites", "Trust the first result", "Ask for a password"]
  answer: "Check two different sites"
  why: "Two trusted sources that agree are safer."
- q: "How can you get answers that fit you better?"
  options: ["Add your place or the year, e.g. maize price Kisumu 2026", "Type a very long sentence", "Use only capital letters"]
  answer: "Add your place or the year, e.g. maize price Kisumu 2026"
  why: "Short keywords plus place or year work best."
:::

:::tutor
Learners tend to type full questions. Praise the effort, then show how fewer words give better results.
The addresses kilimo.go.ke and kalro.org are used as examples of trustworthy kinds of sites; the simulator's pages are not the real sites.
Teach the habit "look at the address before you click" more than any single rule.
If a learner has a phone, connect this to the browser on their phone; it works the same way.
:::
