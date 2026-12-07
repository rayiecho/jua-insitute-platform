---
id: itf-w02-l04
course: it-fundamentals
week: 2
order: 4
title: The desktop, windows and apps
goal: You will open an app, use its window buttons, and switch between apps.
duration_min: 15
status: draft
glossary:
  - en: desktop
    sw: eneo-kazi
  - en: icon
    sw: ikoni
  - en: app (program)
    sw: programu
  - en: window
    sw: dirisha
  - en: open
    sw: fungua
  - en: close
    sw: funga
---

:::video
script: video-script.md
:::

:::text
When the computer starts, you see the **desktop**. It is like the top of a real desk, where you keep the things you use most.

On the desktop you will find:

1. **Icons:** small pictures. Each one opens an app, a folder or a file.
2. **Taskbar:** the bar along the bottom of the screen.
3. **Start button:** at the left (or middle) of the taskbar. Click it to see all your apps.

An **app** (or program) is a tool on the computer. For example, **Calculator** does sums and **Notepad** lets you write.
:::

:::illustration
src: images/desktop-labelled.webp
alt: A Windows desktop with icons, the taskbar and the Start button labelled
prompt: Real screenshot from a hub computer. Show the clean desktop with 4 to 5 icons (This PC, Recycle Bin, Documents, Calculator, Notepad) and the taskbar. Labels for Icons, Taskbar and Start button are added in code.
:::

:::text
**Every app opens in a window.** At the top right of each window are three buttons:

| Button | Name | What it does |
|---|---|---|
| **—** | Minimise | Hides the window in the taskbar. It is still open. |
| **□** | Maximise | Makes the window fill the whole screen. |
| **X** | Close | Closes the app. |

To bring back a hidden window, click its icon on the **taskbar**.
:::

:::illustration
src: images/window-buttons.webp
alt: The top right corner of a window showing the minimise, maximise and close buttons
prompt: SVG diagram of the top right corner of a window with three buttons: minimise (—), maximise (□) and close (X). Each button can be highlighted in gold for the video. Charcoal outline, light background, labels added in code.
:::

:::tip
You can open more than one app at a time. Each open app shows on the taskbar, so you can jump between them with one click.
:::

:::warning
Before you click **X** to close an app, save your work. You will learn how to save in lesson 6.
:::

:::try
type: file-explorer-sim
mode: desktop
instructions: Follow the steps. The computer will tell you when each step is done.
start:
  desktop_icons: ["This PC", "Recycle Bin", "Documents", "Calculator", "Notepad"]
  open_windows: []
tasks:
  - id: open-calculator
    text: "Open Calculator by double-clicking its icon."
    check: window_open:Calculator
  - id: minimise-calculator
    text: "Minimise the Calculator window."
    check: window_minimised:Calculator
  - id: open-notepad-start
    text: "Click Start and open Notepad."
    check: window_open:Notepad
  - id: maximise-notepad
    text: "Maximise the Notepad window."
    check: window_maximised:Notepad
  - id: switch-to-calculator
    text: "Use the taskbar to bring Calculator back."
    check: window_focused:Calculator
  - id: close-all
    text: "Close both apps with the X button."
    check: no_windows_open
:::

:::quiz
- q: Where can you see all the apps on the computer?
  options: ["In the Start menu", "In the Recycle Bin", "On the keyboard"]
  answer: "In the Start menu"
  why: Click the Start button to see all apps.
- q: You minimised a window. How do you bring it back?
  options: ["Click its icon on the taskbar", "Turn the computer off and on", "Press the space bar"]
  answer: "Click its icon on the taskbar"
  why: A minimised window is hidden in the taskbar, still open.
- q: Which button closes an app?
  options: ["X", "—", "□"]
  answer: "X"
  why: X closes the app. The dash (—) only hides it.
- q: "Which window button makes the window fill the whole screen?"
  options: ["Maximise (□)", "Minimise (—)", "Close (X)"]
  answer: "Maximise (□)"
  why: "Minimise hides it; Close shuts the app."
- q: "What is the bar along the bottom of the screen called?"
  options: ["The taskbar", "The address bar", "The space bar"]
  answer: "The taskbar"
  why: "It holds the Start button and open apps."
- q: "Which app does sums?"
  options: ["Calculator", "Notepad", "File Explorer"]
  answer: "Calculator"
  why: "Notepad is for writing; File Explorer is for files."
:::

:::tutor
Learners often confuse minimise with close and think the app is gone. Show them the icon on the taskbar.
The Start button is in the middle of the taskbar on Windows 11 and on the left on Windows 10. Point to the right place on the hub computers.
Comparison that works: the desktop is like the top of a table; apps are tools you take out and put away.
:::
