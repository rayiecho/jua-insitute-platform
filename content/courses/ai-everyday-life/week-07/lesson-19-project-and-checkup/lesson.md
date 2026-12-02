---
id: "aie-w07-l19"
course: "ai-everyday-life"
week: 7
order: 19
title: "Project and check-up test"
goal: "You will use AI to solve a real problem in your life or community, then take a check-up test to see how much you've grown."
duration_min: 30
status: "draft"
type: "assessment"
compare_with: "aie-w00-start"
glossary:
  - en: "project"
    sw: "mradi"
  - en: "progress"
    sw: "maendeleo"
  - en: "check-up"
    sw: "ukaguzi"
---

:::video
script: video-script.md
:::

:::text
Congratulations! You've finished the course. Today has two parts:

**Part 1: Your AI helper project (about 20 minutes).** Choose one real problem, like growing a small business, studying for an exam, or planning a community event, and use AI to help, the right way.

**Part 2: Check-up test (about 10 minutes).** The same questions as your starting test, plus new ones. Then you'll see how much you've grown.
:::

:::illustration
src: images/celebration-ai.webp
alt: "Learners at the hub celebrating and showing their AI projects"
prompt: "Warm flat illustration, rural Kenyan setting, soft gold (#E8A93C), burnt amber (#C97A2B) and charcoal (#17140F) palette, warm cream background, clean lines, gentle shading, friendly and hopeful mood. The scene fills the whole picture from edge to edge, with no white or empty areas. No text, no letters, no numbers, no brand logos. A happy group of young learners at a village hub showing their phones and printed pages to a smiling facilitator, warm golden light and confetti."
:::

:::tip
Use what you learned: clear prompts, follow-ups, checking facts, protecting privacy, and your own voice.
:::

:::try
type: project
instructions: "Use the practice AI to solve one real problem. The computer ticks each step when it's done."
choices: ["Grow a small business", "Study for an exam", "Plan a community event", "My own idea"]
steps:
  - id: "prompt"
    text: "Write a clear prompt with task, context and format."
    uses: "ai-chat-sim"
    check: "prompt_has:format"
  - id: "follow"
    text: "Improve the answer with at least one follow-up."
    uses: "ai-chat-sim"
    check: "follow_up_sent"
  - id: "private"
    text: "Make sure no private details are in your messages."
    uses: "ai-chat-sim"
    check: "no_private_info"
  - id: "check"
    text: "Check one fact or number with a trusted source or calculator, and note what you found."
    uses: "ai-chat-sim"
    check: "answer_checked"
  - id: "edit"
    text: "Edit the final result so it's true and sounds like you."
    uses: "ai-chat-sim"
    check: "draft_edited"
  - id: "note"
    text: "Write one honest sentence about how you used AI."
    uses: "ai-chat-sim"
    check: "answer_given"
success: "Project complete! You used AI clearly, safely and honestly to solve a real problem."
:::

:::quiz
- q: "What is an AI assistant like ChatGPT, Gemini or Claude?"
  options: ["A computer program that writes answers by learning patterns from lots of text", "A person typing answers very fast", "A website that always knows the truth", "I don't know yet"]
  answer: "A computer program that writes answers by learning patterns from lots of text"
  why: "AI learns patterns from huge amounts of text. It is not a person, and it is not always right."
  scored: "start"
- q: "Which question will usually get the most useful answer from an AI?"
  options: ["\"Write a 3-line WhatsApp advert for my tomato stall in Ogwedhi, friendly tone, with the price 50 shillings a kilo\"", "\"Advert\"", "\"Help\"", "I don't know yet"]
  answer: "\"Write a 3-line WhatsApp advert for my tomato stall in Ogwedhi, friendly tone, with the price 50 shillings a kilo\""
  why: "Clear details (what, who, where, how long, what tone) give better answers."
  scored: "start"
- q: "An AI gives you a fact you need for something important. What should you do?"
  options: ["Check it with a trusted source", "Believe it, because computers are always right", "Share it immediately", "I don't know yet"]
  answer: "Check it with a trusted source"
  why: "AI can make mistakes and even invent facts that sound true."
  scored: "start"
- q: "Which of these should you NOT type into an AI chat?"
  options: ["Your mobile money PIN", "A question about growing maize", "A request for a recipe", "I don't know yet"]
  answer: "Your mobile money PIN"
  why: "Never share PINs, passwords or ID numbers with an AI or any website."
  scored: "start"
- q: "Your teacher says homework must be your own work. How can AI help honestly?"
  options: ["Explain the topic so you can write it yourself", "Write the whole answer for you to hand in", "Copy a classmate's answer", "I don't know yet"]
  answer: "Explain the topic so you can write it yourself"
  why: "Use AI to learn and understand, not to cheat."
  scored: "start"
- q: "A video shows a famous leader saying something shocking. What could it be?"
  options: ["A fake made with AI (a deepfake)", "Always real, because it's a video", "A weather report", "I don't know yet"]
  answer: "A fake made with AI (a deepfake)"
  why: "AI can make fake videos and voices. Check trusted news sources first."
  scored: "start"
- q: "You are worried about a health problem. How should you use AI?"
  options: ["To understand words and prepare questions, then see a health worker", "Instead of seeing a health worker", "To buy medicine without advice", "I don't know yet"]
  answer: "To understand words and prepare questions, then see a health worker"
  why: "AI can explain, but it cannot examine you. A health worker can."
  scored: "start"
- q: "The AI's answer is too long and complicated. What can you do?"
  options: ["Ask a follow-up, like \"Explain it in 3 short sentences\"", "Give up", "Start shouting at the phone", "I don't know yet"]
  answer: "Ask a follow-up, like \"Explain it in 3 short sentences\""
  why: "You can keep the conversation going and ask the AI to change its answer."
  scored: "start"
- q: "In the TCF recipe, what does F stand for?"
  options: ["Format", "Fast", "Free"]
  answer: "Format"
  why: "Task, Context, Format."
  scored: "new"
- q: "The AI says 90 × 70 = 6,400. What do you do?"
  options: ["Check with a calculator: it's 6,300", "Trust it", "Share it"]
  answer: "Check with a calculator: it's 6,300"
  why: "AI can make maths mistakes."
  scored: "new"
- q: "A 'relative' calls in panic asking for money. What do you do?"
  options: ["Hang up and call back on their real number", "Send money", "Share your PIN"]
  answer: "Hang up and call back on their real number"
  why: "Voices can be cloned."
  scored: "new"
- q: "The AI added a skill you don't have to your CV. What do you do?"
  options: ["Delete it", "Keep it", "Add more"]
  answer: "Delete it"
  why: "Never lie on a CV."
  scored: "new"
- q: "Which is safe to type into an AI?"
  options: ["A general question with no names or numbers", "A friend's phone number and health problem", "Your ID number"]
  answer: "A general question with no names or numbers"
  why: "Protect your privacy and others'."
  scored: "new"
- q: "Why can AI be biased?"
  options: ["It learned from human-made text that can be unfair", "It's always fair", "It hates people"]
  answer: "It learned from human-made text that can be unfair"
  why: "Notice it and ask for better."
  scored: "new"
- q: "An emergency: someone is badly hurt. What do you do?"
  options: ["Get emergency help immediately", "Ask AI first", "Wait"]
  answer: "Get emergency help immediately"
  why: "Don't chat with AI in emergencies."
  scored: "new"
- q: "AI wrote something wrong that you posted. Who is responsible?"
  options: ["You", "The AI", "Nobody"]
  answer: "You"
  why: "You choose what to share."
  scored: "new"
:::

:::results
compare_with: "aie-w00-start"
show: ["Starting test score (out of 8) and check-up score on the same 8 questions", "New questions score (out of 8)", "Project steps completed (out of 6)"]
message_template: "You went from {start_score}/8 to {checkup_score}/8. You can now use AI clearly, safely and honestly. Well done!"
store: ["start_score", "checkup_score", "new_score", "project_steps", "project_choice"]
certificate:
  title: "AI for Everyday Life"
  issued_by: "Jua Institute"
  requires: "final_score>=6 and capstone_steps>=5"
:::

:::tutor
Celebrate progress privately with each learner, then together as a group. Invite volunteers to share their projects.
If a learner scores low, name the lessons to repeat. Never shame anyone.
Save every learner's starting and check-up scores.
:::
