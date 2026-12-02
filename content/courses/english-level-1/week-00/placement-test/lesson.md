---
id: "en1-w00-placement"
course: "english-level-1"
week: 0
order: -2
title: "Placement test: find your level"
goal: "You will find the right English level to start: 1, 2, 3 or 4."
duration_min: 20
status: "draft"
type: "assessment"
glossary:
  - en: "level"
    rw: "urwego"
    sw: "kiwango"
  - en: "test"
    rw: "isuzuma"
    sw: "mtihani"
---

:::text
Welcome to **Jua English**! There are **4 levels**:

| Level | Name | You can... |
|---|---|---|
| **1** | Beginner | greet people, talk about yourself, numbers, time, family, daily life |
| **2** | Elementary | talk about the past and plans, shop, travel, write short messages |
| **3** | Intermediate | explain opinions, write emails, take part in meetings and interviews |
| **4** | Upper intermediate | work and study in English, write reports, present and discuss |

This test finds where you should start. It has **3 parts**: 20 grammar questions, a short listening task, and one short piece of writing. It takes about 20 minutes.
:::

:::tip
Don't guess. If you don't know, choose "I don't know". That way we put you in the right level, not one that is too hard.
:::

:::quiz
- q: "What ___ your name?"
  options: ["is", "are", "be", "I don't know"]
  answer: "is"
  why: ""
  scored: "L1"
- q: "I ___ from Rwanda."
  options: ["am", "is", "are", "I don't know"]
  answer: "am"
  why: ""
  scored: "L1"
- q: "They ___ two children."
  options: ["have", "has", "having", "I don't know"]
  answer: "have"
  why: ""
  scored: "L1"
- q: "Which is a day of the week?"
  options: ["Tuesday", "June", "Morning", "I don't know"]
  answer: "Tuesday"
  why: ""
  scored: "L1"
- q: "He ___ football every Saturday."
  options: ["plays", "play", "playing", "I don't know"]
  answer: "plays"
  why: ""
  scored: "L1"
- q: "Yesterday I ___ to the market."
  options: ["went", "go", "goes", "I don't know"]
  answer: "went"
  why: ""
  scored: "L2"
- q: "Kigali is ___ than my village."
  options: ["bigger", "more big", "biggest", "I don't know"]
  answer: "bigger"
  why: ""
  scored: "L2"
- q: "Look! It ___ now."
  options: ["is raining", "rains", "rain", "I don't know"]
  answer: "is raining"
  why: ""
  scored: "L2"
- q: "I'm ___ to visit my aunt next week."
  options: ["going", "go", "went", "I don't know"]
  answer: "going"
  why: ""
  scored: "L2"
- q: "Did you ___ the bus?"
  options: ["catch", "caught", "catches", "I don't know"]
  answer: "catch"
  why: ""
  scored: "L2"
- q: "I have lived in Huye ___ 2019."
  options: ["since", "for", "from", "I don't know"]
  answer: "since"
  why: ""
  scored: "L3"
- q: "If it rains tomorrow, we ___ stay at home."
  options: ["will", "would", "are", "I don't know"]
  answer: "will"
  why: ""
  scored: "L3"
- q: "This is the woman ___ helped me."
  options: ["who", "which", "where", "I don't know"]
  answer: "who"
  why: ""
  scored: "L3"
- q: "You ___ wear a helmet on a moto. It's the law."
  options: ["must", "might", "could", "I don't know"]
  answer: "must"
  why: ""
  scored: "L3"
- q: "The school ___ built in 2015."
  options: ["was", "is", "has", "I don't know"]
  answer: "was"
  why: ""
  scored: "L3"
- q: "If I ___ more time, I would study medicine."
  options: ["had", "have", "will have", "I don't know"]
  answer: "had"
  why: ""
  scored: "L4"
- q: "By next year, she ___ her degree."
  options: ["will have finished", "finishes", "has finished", "I don't know"]
  answer: "will have finished"
  why: ""
  scored: "L4"
- q: "She said she ___ tired, so she went home early."
  options: ["was", "is being", "be", "I don't know"]
  answer: "was"
  why: ""
  scored: "L4"
- q: "___ the heavy rain, the meeting went ahead."
  options: ["Despite", "Although", "Because", "I don't know"]
  answer: "Despite"
  why: ""
  scored: "L4"
- q: "I wish I ___ to the meeting yesterday."
  options: ["had gone", "went", "go", "I don't know"]
  answer: "had gone"
  why: ""
  scored: "L4"
:::

:::try
type: listen-sim
mode: "placement"
instructions: "Listen to the short conversation. You can play it two times. Then answer."
audio_text: "A: Good morning. I'd like a ticket to Musanze, please. B: The next bus leaves at ten fifteen. It's four thousand francs. A: OK. Is there a later bus? I need to finish work first. B: Yes, there's one at two thirty this afternoon."
questions:
  - q: "Where does the woman want to go?"
    options: ["Musanze", "Huye", "Kigali"]
    answer: "Musanze"
    level: "L1"
  - q: "How much is the ticket?"
    options: ["4,000 francs", "400 francs", "14,000 francs"]
    answer: "4,000 francs"
    level: "L2"
  - q: "Why does she ask about a later bus?"
    options: ["She needs to finish work first", "The bus is too expensive", "She missed the bus"]
    answer: "She needs to finish work first"
    level: "L3"
tasks:
  - id: "listen"
    text: "Answer the 3 listening questions."
    check: "listening_answered"
:::

:::try
type: writing-box
mode: "placement"
instructions: "Write about yourself in 3 to 6 sentences: your name, where you live, what you do, and why you want to learn English."
min_words: 20
max_words: 120
tasks:
  - id: "write"
    text: "Write and submit your text. The AI tutor gives it a level from 1 to 4."
    check: "writing_scored"
:::

:::results
type: "placement"
rule: "Score each level's 5 grammar questions. The learner starts at the lowest level where they got fewer than 4 out of 5. If the writing or listening level is lower, start at that level instead. If all levels are 4 or more, start at Level 4."
show: ["Grammar score for each level (out of 5)", "Listening result", "Writing level", "Recommended starting level"]
message_template: "Your recommended starting level is Level {level}. You can move down a level any time if it feels too hard."
store: ["placement_level", "grammar_by_level", "listening_level", "writing_level"]
:::

:::tutor
The placement test is not graded pass or fail. Be encouraging: every level is a good place to start.
Only Level 1 is ready now. Learners placed at Level 2, 3 or 4 should be told their level and that it is coming soon. Offer Level 1 Weeks 5 and 6 (places, online communication) as useful practice meanwhile.
:::
