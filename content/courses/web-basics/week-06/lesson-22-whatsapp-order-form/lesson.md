---
id: "web-w06-l22"
course: "web-basics"
week: 6
order: 22
title: "Build an order form that sends to WhatsApp"
goal: "You will build a working order form that calculates a total and opens WhatsApp with the order ready to send."
duration_min: 15
status: "draft"
glossary:
  - en: "order"
    sw: "agizo"
  - en: "total"
    sw: "jumla"
  - en: "link"
    sw: "kiungo"
  - en: "customer"
    sw: "mteja"
---

:::video
script: video-script.md
:::

:::text
Many small businesses take orders on WhatsApp. Your page can prepare the order message for the customer.

**A WhatsApp link looks like this:**
`https://wa.me/2547XXXXXXXX?text=Hello`
- After `wa.me/` comes the business phone number **with the country code and no +** (Kenya 254, Rwanda 250).
- After `?text=` comes the message. Spaces and special characters must be made safe with `encodeURIComponent(...)`.

```js
const message = "Order from " + name + ": " + qty + " loaves. Total KSh " + total;
const link = "https://wa.me/254700000000?text=" + encodeURIComponent(message);
window.open(link);
```

**Your order form will:**
1. Let the customer choose a product from a list (`<select>`)
2. Read the quantity and calculate the **total**
3. Check the inputs (last lesson's if / else)
4. Open WhatsApp with the order message ready
:::

:::illustration
src: images/wa-order.webp
alt: "A phone showing a small shop order form and a WhatsApp message with the order"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A phone screen showing a simple gold-and-cream order form for a bakery, and next to it a chat bubble with the order summary, a happy shop owner in the background."
:::

:::warning
Use **example numbers** while you practise. When you build for a real business, use their number only with their permission.
:::

:::try
type: code-editor
mode: "html-css-js"
instructions: "Finish the order form: calculate the total, check the inputs, and build the WhatsApp link. Use the example number 254700000000."
start:
  files:
    index.html: "<!DOCTYPE html>\n<html>\n<head>\n  <meta charset=\"utf-8\">\n  <title>Order</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <h1>Jua Bakery: Order</h1>\n  <input id=\"name\" placeholder=\"Your name\">\n  <select id=\"product\">\n    <option value=\"60\">Bread loaf: KSh 60</option>\n    <option value=\"20\">Mandazi: KSh 20</option>\n    <option value=\"250\">Cake slice tray: KSh 250</option>\n  </select>\n  <input id=\"qty\" type=\"number\" placeholder=\"Quantity\">\n  <button id=\"order\">Send order on WhatsApp</button>\n  <p id=\"result\"></p>\n  <script src=\"script.js\"></script>\n</body>\n</html>\n"
    style.css: "body { font-family: Arial, sans-serif; padding: 16px; max-width: 480px; }\ninput, select, button { font-size: 18px; padding: 8px; margin: 6px 0; width: 100%; }\nbutton { background: #E8A93C; border: none; border-radius: 8px; }\n#result { font-weight: bold; margin-top: 12px; }\n"
    script.js: "document.getElementById(\"order\").addEventListener(\"click\", function () {\n  // 1. Read name, price (from #product) and quantity\n  // 2. Check the inputs\n  // 3. Calculate the total\n  // 4. Build the message and the wa.me link, then open it\n});\n"
  preview_widths: [360]
tasks:
  - id: "total"
    text: "Calculate total = price × quantity and show it in #result."
    check: "behaviour:total_shown"
  - id: "validate"
    text: "Stop with a helpful message if the name is empty or the quantity is less than 1."
    check: "behaviour:validation"
  - id: "link"
    text: "Build the wa.me link with encodeURIComponent and the example number."
    check: "uses:encodeURIComponent("
  - id: "open"
    text: "Click the button in the preview. The simulator shows the WhatsApp message that would open."
    check: "whatsapp_link_opened"
:::

:::quiz
- q: "In a wa.me link, how do you write a Kenyan number?"
  options: ["254 then the number, with no + and no leading 0", "+254 with spaces", "07XX with spaces"]
  answer: "254 then the number, with no + and no leading 0"
  why: "For example wa.me/254712345678."
- q: "Why use encodeURIComponent?"
  options: ["To make spaces and symbols safe in a link", "To make the text bigger", "To hide the message"]
  answer: "To make spaces and symbols safe in a link"
  why: "Links can't contain raw spaces."
- q: "Where does the price come from in this form?"
  options: ["The value of the selected option", "The page title", "The button colour"]
  answer: "The value of the selected option"
  why: "Each <option> stores its price in value."
:::

:::tutor
This lesson prepares learners for the Week 8 capstone: a one-page site for a local business. Encourage them to adapt the form to a real business they know (with permission for real numbers).
In the simulator, wa.me links don't really open WhatsApp; they show the message that would be sent.
:::
