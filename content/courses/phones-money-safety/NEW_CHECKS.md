# Phones, money and safety online: new simulators and checks

This course needs **two new simulators**, `phone-sim` and `money-sim`. It also reuses `spot-the-scam` and `project`. Every amount, name, phone number and business number is an example. No real money moves, and no real PIN is ever typed.

## Country
`money-sim` reads the learner's country from Q1 of the starting test (`country_from_profile: true`):
- **Kenya:** M-Pesa wording, KSh, Till/Paybill.
- **Rwanda:** MTN MoMo wording, RWF, MoMo Pay. If a lesson sets `balance_rw`, use it. Otherwise scale KES amounts ×10 for RWF.
- **Another / none:** use the Kenya version.

## phone-sim (modes: basics, settings, play-store, whatsapp, camera, data, security, two-step, privacy)
A pretend Android phone. Use ordinary Android menu names.

| Check | Passes when |
|---|---|
| phone_unlocked | the lock screen is swiped open |
| app_opened:<App> | that app is opened |
| notifications_opened | the notification shade is pulled down |
| toggle_used:<Name> | that quick-settings toggle is switched |
| pinch_zoom_used | a pinch gesture is made on a photo |
| settings_opened:<Page> | that Settings page is opened |
| videos_deleted>=N / apps_uninstalled>=N | count reached |
| battery_saver_on / brightness_lowered / data_saver_on | setting changed |
| search_done / details_viewed>=N / app_installed:<App> / app_reported:<App> | Play Store actions |
| voice_note_sent / group_created:<Name> / group_muted / status_posted | WhatsApp actions |
| group_privacy:my_contacts / privacy_setting:<key>=<value> | privacy value set |
| whatsapp_autodownload_off / updates_wifi_only | setting changed |
| photo_taken_focused / document_scanned / sent_as_document | camera and sharing actions |
| screen_lock_set | a PIN, pattern or fingerprint lock is set |
| money_pin_strong | practice PIN is not 1234/0000/repeated/sequential/a year 1950–2015 |
| pins_different | screen lock ≠ money PIN |
| password_strong | ≥12 characters |
| two_step_on:<WhatsApp/Google> / recovery_email_added:<App> | two-step steps finished |
| posts_classified_correctly | every post marked safe/unsafe correctly |

## money-sim (modes: send, agent, records, business, close-day, chama, scammed)
A pretend mobile money menu that sends confirmation SMS with a made-up transaction code and new balance.

| Check | Passes when |
|---|---|
| money_sent_to:<Name> / name_checked | money sent to the right person after the receiver's name screen was viewed |
| withdrawal_done / cash_counted | withdrawal at the pretend agent, then cash counted |
| messages_classified_correctly | official vs fake messages sorted correctly |
| mini_statement_opened / record_rows>=N | statement opened; record rows added |
| payment_verified:<Customer> / goods_withheld:<Customer> | goods given only when the official message arrived |
| day_closed | closing record saved |
| contribution_list_made / list_shared | chama list built and posted in the group |
| steps_ordered_correctly | call care → change PIN → keep messages → report → warn |
| customer_care_called / pin_changed / screenshot_taken | scam response actions |

## Shared
- **answer_matches:<value>**: the learner's typed or chosen answer equals the value. Ignore commas, spaces and case. `transaction_code` and `new_balance` mean the values the simulator itself generated.
- **answer_given:<value>**: any answer chosen (for opinion steps).
