---
id: itf-w03-l07
course: it-fundamentals
week: 3
order: 7
title: What is the internet?
goal: You will explain what the internet is, what a website is, and open your first website.
duration_min: 15
status: draft
glossary:
  - en: internet
    sw: mtandao
  - en: website
    sw: tovuti
  - en: browser
    sw: kivinjari
  - en: link
    sw: kiungo
  - en: online
    sw: mtandaoni
---

:::video
script: video-script.md
:::

:::text
The **internet** is millions of computers and phones around the world, joined together so they can share information.

They connect through cables under the ground and the sea, phone towers and satellites. When you send an M-Pesa message or a WhatsApp photo, it travels across the internet in seconds.

A **website** is a set of pages on the internet, made by a person, a business or the government. Every website has an **address**, like a postal address. For example: **juainstitute.tech**.

To visit a website, you use an app called a **browser**, such as **Chrome** or **Edge**.
:::

:::illustration
src: images/connected-village.webp
alt: A village with a phone tower and a satellite, with lines connecting homes, a school and a market to the wider world
prompt: Generated scene in the Jua house style. A rural Kenyan village with a phone tower, a small satellite dish on the hub roof, and glowing gold lines connecting homes, a school, a market stall and the Jua hub to a globe in the sky. Warm flat illustration, soft gold and charcoal palette, no text, no brand logos.
:::

:::text
**What you can do on the internet**

- **Learn:** lessons, videos and news
- **Talk:** email, messages and video calls
- **Work and trade:** find jobs, check market prices, sell your goods
- **Get services:** government services on eCitizen, banking and M-Pesa
:::

:::tip
You already use the internet! WhatsApp, Facebook and M-Pesa all work through it. A computer just gives you a bigger screen and more tools.
:::

:::illustration
src: images/browser-parts.webp
alt: A browser window with the address bar, back button and page area labelled
prompt: SVG diagram of a simple browser window. Parts to label in code and highlight one by one in the video: the address bar (top), the back button (top left), and the page area (middle). Charcoal outline, light background, gold highlight colour.
:::

:::try
type: browser-sim
instructions: "Open your first website. Do the steps below one at a time: open the browser, type the address juainstitute.tech and press Enter, then click a link on the page. Each step turns green when it is done."
start:
  home_page: "blank"
tasks:
  - id: open-browser
    text: "Double-click the browser icon to open it."
    check: browser_open
  - id: type-address
    text: "Click the address bar, type juainstitute.tech and press Enter."
    address: "juainstitute.tech"
    check: page_loaded:juainstitute.tech
  - id: click-link
    text: "On the Jua page, click the link called Our hub."
    check: page_loaded:juainstitute.tech/hub
  - id: go-back
    text: "Click the Back button to return to the first page."
    check: page_loaded:juainstitute.tech
pages:
  - address: "juainstitute.tech"
    title: "Jua Institute"
    text: "Learning that reaches every village. Click a link below to learn more."
    links: ["Our hub", "Programs"]
  - address: "juainstitute.tech/hub"
    title: "Our hub in Ogwedhi"
    text: "Our first hub has computers and an AI tutor. Learners come every day."
    links: []
:::

:::quiz
- q: What is the internet?
  options: ["Computers and phones around the world joined together", "A program for typing letters", "A part of the keyboard"]
  answer: "Computers and phones around the world joined together"
  why: The internet connects devices everywhere so they can share information.
- q: Which app do you use to visit a website?
  options: ["A browser, like Chrome", "Calculator", "Notepad"]
  answer: "A browser, like Chrome"
  why: Browsers open websites.
- q: Where do you type a website's address?
  options: ["In the address bar", "In the Recycle Bin", "On the taskbar"]
  answer: "In the address bar"
  why: The address bar is the long box at the top of the browser.
- q: "How does information travel across the internet?"
  options: ["Through cables, phone towers and satellites", "Only by post", "Only through the monitor"]
  answer: "Through cables, phone towers and satellites"
  why: "Millions of devices are joined together."
- q: "Which of these is a website address?"
  options: ["juainstitute.tech", "Ctrl + S", "My first note"]
  answer: "juainstitute.tech"
  why: "Every website has an address."
- q: "Where can you get government services online in Kenya?"
  options: ["eCitizen", "Notepad", "The Recycle Bin"]
  answer: "eCitizen"
  why: "Many government services are on eCitizen."
:::

:::tutor
Many learners already use the internet on phones but think "the internet" means only Facebook or WhatsApp. Build on what they know.
Explain links simply: words or pictures you click to go to another page. The pointer becomes a small hand over a link.
If the hub internet is slow, explain that the internet needs a connection, like water needs a pipe; when the pipe is small, things come slowly.
:::
