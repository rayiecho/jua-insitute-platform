# Web basics: new simulator and checks

This course needs **one new simulator**, `code-editor`. It also extends `file-explorer-sim` (new mode `website`) and `browser-sim` (new mode `github-pages`), and reuses `project`. Every business, phone number and price is an example.

## code-editor
A small in-browser editor: file tabs on the left or top, code on one side, and a **live preview** in a sandboxed iframe.

- **Preview:** updates about 500 ms after typing stops. There's a **console panel** under the preview, and a width switcher when `preview_widths` is set (for example 360 and 1024).
- **Sandbox:** the iframe has no network access, so it can't load outside URLs. `alert()`, `confirm()` and `prompt()` are replaced by a small message inside the preview. Clicking a `wa.me` or `tel:` link shows "This would open WhatsApp/the phone app" instead of leaving the page.
- **Files:** start from `start.files`. Images listed in `start.assets` (bread.jpg, shop.jpg, salon.jpg, logo.png) are Jua illustrations stored with the lesson. `readonly: true` = view only.
- **Editor:** basic syntax colouring and auto-indent, but no auto-closing tags (learners should type them). There is a "Reset" button.
- **Modes:** explore, html, html-css, html-css-js, js-console (a script.js tab plus the console only) and debug (the same as html-css-js, with a "bugs left" counter).
- **Saving:** work is saved to the learner's profile so they can continue on another device. A "Download as .zip" button lets them keep their files and upload them to GitHub.

### Checks (run on the current files and the rendered preview DOM)
| Check | Passes when |
|---|---|
| html_valid | every non-void tag that opens also closes, in the right order |
| html_has:<css selector>[,<selector>…] | `querySelector` finds each one in the preview DOM |
| html_count:<selector><op>N | `querySelectorAll(selector).length` meets =N / >=N. `main section[id] h2>=2` means at least 2 sections with an id inside main, each containing an h2 |
| html_text:<sel>!=<text> | that element's text is different from the given text |
| html_not_text:<sel>=<text> | no matching element's text contains the text (case-insensitive) |
| html_attr:<sel>[attr…] | an element matches. Extra syntax: `[alt>=4words]` = alt has at least 4 words; `[href^=a\|b]` = the href starts with a or b |
| labels_match_inputs>=N | at least N inputs have a `<label for>` that matches their id |
| jump_links_work | every `#id` link in the nav points to an existing id |
| headings_in_order | exactly one h1, it is the first heading, and no level is skipped going down |
| contrast_ok:<sel> | the computed colour and background meet a 4.5:1 contrast ratio |
| css_rule:<sel>{props} | a CSS rule for that selector sets each listed property. `a\|b` = either one; `prop=value`; `prop>=Npx`; `margin=*auto` = the margin contains auto; `{*}` = any property |
| css_media:min-width | a `@media (min-width: …)` rule exists and changes the layout |
| css_applied:<sel>{prop} | the computed style shows the rule really applies (the CSS file is linked and parses) |
| layout_stacks_at:W / no_horizontal_scroll:W | at width W the cards are stacked vertically / `scrollWidth <= clientWidth` |
| js_var:name=value[,…] | after running, the top-level variable has that value |
| js_has:<text> / js_has_comment | the script contains the text / a `//` or `/* */` comment |
| console_contains:<text> | console output includes the text |
| no_console_errors | there are no errors after loading the page and running the click checks |
| click_changes_text:#a->#b | simulate a click on #a; the text of #b changes and is not empty |
| click_toggles_class:#a->el.class | clicking twice adds, then removes, the class |
| calc_test:<input>-><expected> | put the value into the first number input, click the first button, and the result element's text contains the expected number (ignore commas and currency). `empty->message` = an empty input shows some text with no number |
| no_broken_links | every local href/src resolves to an existing file (case-sensitive) |
| accessibility_basic_pass | html[lang] + all images have alt + headings_in_order + contrast_ok:body |
| js_feature_works | the project has at least one event listener that changes the DOM when triggered, and no console errors |
| answer_matches:<value> | a typed or chosen answer (used in explore mode) |

## file-explorer-sim: new mode `website`
Uses the existing explorer, with renaming and making folders.

| Check | Passes when |
|---|---|
| file_exists:<path> | the file exists (case-sensitive) |
| no_broken_links | as in code-editor, using `html_refs` |

## browser-sim: new mode `github-pages`
A pretend GitHub with these screens: New repository, upload drag-and-drop, Commit, Settings → Pages, and a visit to `username.github.io`, which shows the uploaded site.

| Check | Passes when |
|---|---|
| repo_created:<name> | a public repository with that exact name exists |
| files_uploaded>=N | N files were uploaded |
| commit_made | a commit was made with a non-empty message |
| pages_enabled | Pages source = main branch, / (root) |
| site_visited | the learner opened the site URL in the simulator |
| site_url_submitted | (project) a URL ending in .github.io is pasted, or the simulator publish is completed |
