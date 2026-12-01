# New simulator checks used in Google Workspace

Checks from the brief (folder_exists, file_in_folder, shared_with, has_heading, has_bold, bullet_count,
comment_count, cell_equals, formula_contains, sorted_by, chart_exists, slide_count, slide_title,
question_count, has_type, required_count, event_exists, guest_invited, reminder_set) and from
IT Fundamentals (email_sent_valid) are not repeated here.

| Check | Simulator | Meaning |
|---|---|---|
| signed_in / signed_out | drive-sim (account) | The practice account is signed in / signed out |
| password_not_saved | drive-sim (account) | Learner chose "Never" when asked to save the password |
| app_opened:X | drive-sim (account) | App X opened from the Google apps menu |
| file_exists:X | drive-sim | A file named X exists in Drive |
| general_access:FILE=restricted | drive-sim | General access of FILE is Restricted |
| search_found:X | drive-sim | A Drive search returned file X |
| doc_exists / doc_title:X | docs-sim | A document exists / is titled X |
| line_count>=N, word_count>=N, paragraph_count>=N, sentence_count>=N | docs-sim | Text length checks |
| autosave_seen | docs-sim | Learner clicked/hovered the "Saved to Drive" status |
| heading_count>=N | docs-sim | Number of headings (any level) |
| font_size_at_least:TEXT=N | docs-sim | TEXT has font size N or larger |
| no_spelling_errors | docs-sim | No words flagged by spell check |
| contains:TEXT / contains_number | docs-sim | Document contains TEXT / at least one number |
| mode:suggesting | docs-sim | Document is in Suggesting mode |
| suggestion_count>=N / suggestion_accepted | docs-sim | Suggestions made / a suggestion accepted |
| table_exists:CxR / table_filled_rows>=N | docs-sim | Table of C columns x R rows exists / N rows filled |
| image_count>=N | docs-sim | Number of images in the document |
| downloaded_as:pdf | docs-sim (export) | File, Download, PDF was used |
| doc_contains_chart | docs-sim | A chart was inserted from Sheets |
| email_to:ADDR / attachment_name:FILE | email-sim | Email addressed to ADDR / has attachment FILE |
| search_results>=N | email-sim (inbox) | A mail search returned N or more emails |
| label_count:LABEL>=N | email-sim (inbox) | N or more emails carry LABEL |
| reply_all_used | email-sim (inbox) | Reply all was used |
| attachment_from_drive:FILE | email-sim | FILE attached using the Drive icon |
| sheet_title:X | sheets-sim | Spreadsheet is titled X |
| selected:CELL | sheets-sim | CELL is the selected cell |
| number_format:RANGE=KES | sheets-sim | RANGE uses Kenyan Shilling currency format |
| bold_row:N | sheets-sim | Every filled cell in row N is bold |
| column_fits:COL | sheets-sim | Column width fits its longest value |
| frozen_rows:N | sheets-sim | N rows are frozen |
| filter_on:COL=VALUE / visible_rows=N | sheets-sim | A filter shows only VALUE in COL / N data rows visible |
| chart_title:X | sheets-sim | A chart has title X |
| conditional_format:RANGE | sheets-sim | A conditional formatting rule exists on RANGE |
| version_history_opened / version_restored | sheets-sim (collaborate) | Version history opened / an older version restored |
| pivot_exists / pivot_value:ROW=N / pivot_columns:FIELD | sheets-sim | Pivot table exists / ROW total equals N / FIELD is in Columns |
| answer_given:A[,B] | any | Learner typed or picked the expected answer(s) in the question box |
| presentation_title:X | slides-sim | Presentation is titled X |
| slide_bullets:N>=M | slides-sim | Slide N has M or more bullet points |
| slide_has_image:N | slides-sim | Slide N contains an image |
| theme_applied | slides-sim | A theme was chosen |
| speaker_notes_count>=N / speaker_notes_contains:N=TEXT | slides-sim (present) | N slides have notes / slide N's notes contain TEXT |
| presenter_view_opened / slideshow_completed | slides-sim (present) | Presenter view opened / all slides shown, then Esc |
| event_time:EVENT=ISO | calendar-sim | EVENT starts at the given date-time |
| event_location:EVENT=TEXT | calendar-sim | EVENT location is TEXT |
| event_repeats:EVENT=monthly | calendar-sim | EVENT repeats monthly |
| event_description_contains:EVENT=TEXT | calendar-sim | EVENT description contains TEXT |
| event_attachment:FILE | calendar-sim | A Drive file is attached to the event |
| guest_list_viewed | calendar-sim | Learner opened the guest answers |
| form_title:X | forms-sim | Form is titled X |
| form_previewed / link_copied / responses_viewed | forms-sim | Preview opened / share link copied / Responses tab opened |
| responses_linked_to_sheet | forms-sim | Responses linked to a new spreadsheet |
