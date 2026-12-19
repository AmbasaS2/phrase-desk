# Phrase Desk changelog

## 1.6.63

- Blur paired dialogue across SillyTavern quote and emphasis elements, preserving inline formatting when revealing or redecorating. No translation, request, or cache changes.

- Keep unaffected bilingual pairs when a response has out-of-marker prose, or an individual mismatched fallback anchor. Preserve the whole sanitized first response; only ambiguous spans become separated.
- Retain successful long-message chunks and unchanged source spans for failed chunks; never save an all-failed request as translated. Google empty responses can use its existing route fallback. Preserve refusal-like dialogue in input translation.
- Keep unmatched source dialogue separately, retain translated status-field values without duplicate live panels, and accept legitimate proper names and exact machine values.
- Keep language/script and repeated-letter findings diagnostic only; preserve structurally matched units, intact cached anchors, harmless spacing around protected literals, and translated input/reasoning headings.
- Skip stamped current views without reparsing or rerendering; do not reanalyze cached quality. Materialize stale mounted views separately from globe hydration within their own frame budget, without chat-open saves or new model requests.

- Keep verified full-bilingual groups in the selected sentence, line, or paragraph layout when another group is incomplete. Use smaller verified groups inside a damaged line or paragraph, preserving unaligned original and translated spans separately.
- Require exact source coordinates, ordered fallback anchors and protected-boundary evidence before matching a group; do not invent alignments, drop model text, or make additional requests. Explicit separated mode and fully unaligned fallback remain unchanged.

## 1.6.62

- Keep both the original and the complete sanitized translation in every full-bilingual display when unit alignment cannot be trusted. Fall back to the separated layout rather than hiding the original or inventing sentence pairs.
- Preserve verified pairs for complete records and the existing translation-only/dialogue modes. Previously saved canonical translations can be displayed again without retranslation; no extra API requests, prompt changes, or relaxed format validation.

## 1.6.61

- Preserve established Korean speech levels and forms of address for the same speaker and listener unless the source or explicit character rules support a change. Use cached dialogue together with nearby original attribution, not as proof of a relationship.
- Look back up to twelve messages for matched Korean dialogue excerpts with a capped 1,200-character reference, while keeping the three-message original scene window unchanged. Existing translations and custom prompts remain intact; no additional API requests.

## 1.6.58

- Let the built-in Korean style follow the speaker’s own way of addressing the listener. Explicit character rules take priority and social conventions help when the scene offers few clues. Saved translations remain unchanged until retranslated.

## 1.6.57

- Improve Korean translation of dialogue that switches languages and preserve fractional quantities in their original units. Retranslate a message to apply the updated built-in style to a saved translation.

## 1.6.56

- Rework the built-in Korean chat style around the relationship between the actual speaker and listener. Read earlier translations as wording hints, leaving character rules and the protected output format intact.
- Keep existing custom prompts, other target languages, stored translations and display modes unchanged. Retranslate an existing message to apply the new style.

## 1.6.54

- Group chat translation mode, bilingual style and brackets on one responsive row, and move the maximum output token field below the language controls. No translation or cache behavior changes.

## 1.6.53

- Choose square brackets, curly braces or parentheses for bilingual translation display. Existing canonical translations can be re-displayed without another API request; original source and protected formatting stay unchanged.

## 1.6.50

- Open debug logs in a native SillyTavern popup instead of expanding the settings panel.

## 1.6.49

- Add bounded, on-demand diagnostic logs with filtering, copy and clear.
- Keep raw conversation and API data out of diagnostics.

## 1.6.48 - 2026-12-08: Reasoning block terminology

- Align the translation checkbox, help text, failure notice, five UI languages, and README with SillyTavern's Reasoning Block terminology.
- Wording only; preserve setting IDs, saved values, prompts, requests, caches, and display behavior.

## 1.6.47 - 2026-12-08: Reasoning translation terminology

- Use formal reasoning translation terminology consistently in the checkbox, accessible label, help text, failure notice, five UI languages, and README.
- Wording only; preserve setting IDs, defaults, saved values, translation prompts, requests, cache and display behavior.

## 1.6.46 - 2026-12-08: Advanced settings organization

- Move the optional thinking box translation checkbox and its inline help to the end of the Advanced settings checkbox group. Keep its default off and preserve existing setting values.
- Move the existing chat translation cache deletion and debug log buttons, including the debug log panel, inside the bottom of the Advanced settings disclosure. Leave the saved-phrase count in its existing footer.
- Layout-only change: no changes to translation, cache deletion, logging, request handling, or event registrations.

## 1.6.45 - 2026-12-08: Optional thinking box translation

- Add an unchecked-by-default thinking box translation setting with inline help in Translation settings. When enabled, translate the saved native reasoning separately from a successfully displayed message translation, using the selected engine, language and existing output token limit (connection profiles).
- Cache by active swipe, reasoning source and target language; reuse saved translations without a request. An explicit force retranslation may refresh reasoning. Enabling the setting alone never translates previous messages. Failures and cancellation preserve the body and previous reasoning cache.
- Preserve native reasoning, native display overrides, the header and open/closed state. Restore original reasoning alongside message/globe or composer Aa previews. Lazily render cached reasoning on opening its box; use existing render/hydration hooks and one opt-in native toggle event, plus native reasoning edit/delete events. No new observer, polling, recurring timer, or body translation requests.
- Clear reasoning caches with the existing chat cache reset. Regression checks use a simulated DOM and request harness; real SillyTavern integration and mobile devices are not verified.

## 1.6.44 - 2026-12-08: Sentence-aware Aa reading position

- When toggling the composer Aa original preview, use the existing canonical sentence/unit correspondence and exact readable-text matches in the first visible message to restore the same sentence at the reading position. Prefer the visible translated counterpart when restoring translations.
- Keep the existing paragraph/body-progress fallback for incomplete, legacy, ambiguous, or unmatched translations and keep bottom-pinned chats at the bottom. Retain original preview nodes, translation data, and the existing bounded post-decoration correction.
- Run only during an explicit Aa toggle. No new observers, scroll listeners, timers, API requests, cache writes, or message rendering. Native browser/device integration remains unverified.

## 1.6.43 - 2026-12-08: Right-align selection Aa beneath text

- Align the right edge of the existing 30 x 24px selection Aa with the right edge of the last visible selected line. Keep the button below the selection wherever space allows, with viewport clamping and an above-selection fallback only when the lower edge is too close.
- Preserve button appearance, menu actions, selection handling and translation behavior. No CSS changes, additional events, timers, observers or requests.
- UI geometry assertions cover the reported right-edge alignment, multiline selections and viewport constraints. Native-device behavior remains unverified.

## 1.6.42 - 2026-12-08: Compact Aa beside selected text

- Replace the distant chat-corner selection Aa with a compact 30 x 24px button near the last visible selected line. Prefer the lower-right of that line, with nearby side or above placement only when necessary. Restore 12px normal-weight text and 6px corners.
- Retain theme colors, the existing expression actions, native selection until Aa is tapped, and the unchanged selection events/debounce. No added listeners, timers, observers or API calls.
- Geometry and UI assertions cover multiline selection, selection near viewport edges, and offscreen selection. Native iOS/Android menu overlap still requires device verification.

## 1.6.41 - 2026-12-08: Selection Aa corner button

- Show the selection-only Aa in the visible chat's lower-right corner, above the composer. Move to the upper-right corner when a selection near the bottom has sufficient clearance there. Use a theme-colored, rounded, 44px touch target with a subtle shadow.
- Keep native text selection available until Aa is tapped, then dismiss the native selection menu and open the existing expression actions using the captured payload. Preserve the composer Aa and all translation and learning behavior.
- Reuse the existing selection events and debounce. No new observers, recurring timers, render hooks, or API requests. Geometry and UI regression checks cover mobile and desktop bounds, but native iOS/Android device behavior is not verified.

## 1.6.40 - 2026-12-08: Required character translation rules

- Present saved character-specific translation rules as instructions rather than reference data in both connection-profile translation paths. Place the rules after recent context and explicitly preserve source names, aliases, and sense-specific mappings.
- Keep language, source fidelity, format protection, existing translations, Google translation, and user presets unchanged. No extra AI requests, retries, timers, observers, or rendering.
- Prompt-construction checks passed; live model adherence has not been verified.

## 1.6.39 - 2026-12-07: Compact translation markers

- Shorten PDU markers sent in eligible single-request AI chat translations and restore the existing canonical format locally before parsing. Preserve source text, formatting anchors, bilingual displays, and existing translation records.
- Retain the existing protocol for split requests, single-unit or unsupported plans, and reserved marker collisions. Keep Google and input translation, prompts, and reference budgets unchanged. No extra AI calls, retries, observers, timers, or rendering hooks.
- Regression suite: 189/189 passed.

## 1.6.38 - 2026-12-07: Nested emphasis and selection readability

- Protect a terminal italic phrase inside a bold paragraph without splitting off its last closing asterisk. Preserve the original source and existing saved translation records.
- If a new connection-profile chat response contains extreme repeated letters absent at comparable scale in the source, warn and keep the previous display instead of saving the broken response. No automatic retries or additional model requests. Normal elongation remains unchanged.
- Improve the floating selection Aa with the existing theme control surface, semibold text, and a clearer pressed/focused border. Remove its shadow without changing size, position or behavior.
- Keep translation prompts, PDU wire format, reference budgets, input translation and user presets unchanged. No new observers, recurring timers or render hooks.
-

## 1.6.37 - 2026-12-07: Better translation reference allocation

- Keep existing 1,800-character character and 2,400-character recent-context budgets. Redistribute long character references across description, personality, scenario, and dialogue examples. Prioritize the latest complete user message and recent replies where they fit, preserving chronological order and legacy handling when the user message alone exceeds the budget.
- Leave short references, existing translation instructions, input translation, presets, and saved translations intact. No new AI requests, observers, render events, or recurring timers.
- Update Aa scroll and pointer regression fixtures to cover current reading-position preservation and quick-menu behavior. No Aa runtime changes.
-

## 1.6.34 — 2026-12-06 · Translate character names in info panels

- Translate names in nested multiline info values according to the selected translation prompt, while retaining their colon separators, outer field labels, and kaomoji.
- Keep 1.6.33 and older stored records valid. No additional observers, events, renders, timers or translation requests.

## 1.6.33 — 2026-12-06 · Preserve custom information fields

- Preserve explicit bracketed field labels, delimiters, date/time values and named multiline entries in custom info panels; translate readable values using the existing canonical assembler.
- Restore recognizable damaged field shells between valid translation markers without discarding unrelated prose. Keep previously saved records compatible; retranslate an already broken message to apply the fix.
- No new observers, event handlers, timers, renders, or translation requests.

## 1.6.32 — 2026-12-06 · Straight translation quotation marks

- Display curly double quotation marks as straight double quotes in translated chat prose and composer translation, with either translation engine. Preserve original text, canonical records, single quotes, and literal code/tag markup.
- No new API requests, observers, timers, or cache migration.

## 1.6.31 — 2026-12-04 · Preserve translation display after editing

- Round the composer globe and Aa hover/press backgrounds to 6px (2026-12-05), without changing button dimensions, hover colors, glyph scaling, touch handling or JavaScript. Keep version 1.6.31.
- Restore the existing translation when the native editor closes without changing the source. If Aa original preview is active, keep it until the next Aa tap.
- Reuse the existing message-update and edit-focus paths; do not add observers, timers, API requests or translation-cache writes for this fix.
- Preserve the current reading position (or bottom position) on either Aa display swap; retain the existing message nodes, preview state and version 1.6.31. No additional observers, timers, requests or saves.

## 1.6.30 — 2026-12-04 · Aa original preview

- Tap composer Aa to preview originals of currently loaded translated messages; tap again to restore the previous display. Hold for the existing quick menu.
- No translation requests, chat saves, new observers or recurring timers for the preview. Compact the quick menu width.

## 1.6.29 — 2026-12-02 · Remove redundant notebook language labels

- Omit the repeated language pair from expression cards. Retain source character and tags without an unnecessary leading separator or empty metadata row.
- Preserve stored language metadata, the language filter and Save/Edit controls.
- Update notebook guide images and add regression assertions.
-

## 1.6.28 — 2026-12-02 · Compact notebook recovery

- Reconstruct from the 1.6.24 baseline, selectively retaining notebook actions, lazy learning storage, bounded rendering, translation target protection and context reuse. Keep established translation context and restore the earlier enrichment/practice prompt wording.
- Reduce notebook header, control and card spacing; align closed context and study-detail disclosures in one row. Preserve all saved meanings, context, actions and font-size preferences.
- Use the available mobile viewport height and keep the notebook above extension launchers while preserving the study-modal layer.
- Handle completed IME composition in notebook search.
- Update the notebook guide and add viewport/stacking/compact-layout regression coverage.
-

## 1.6.27 — 2026-12-02 · Notebook polish and translation context recovery

- Preserve the compact notebook layout, anchored menu, lazy learning-file loading, full-collection search and bounded card rendering.
- Equalize the notebook calendar and favorite icon sizes without increasing control footprints.
- Restore the established translation context handling from 1.6.24, removing the additional fixed per-field, per-message and previous-output truncation introduced in 1.6.25. Keep context reuse and stale-response protection.
- Preserve existing prompts, saved translations, learning data and storage formats.
- Align both language guides with the current menu, settings and API behavior.
-

## 1.6.26 — 2026-12-02 · Notebook layout

- Match the notebook dimensions, header, card spacing, search controls, and dropdown to the approved design. The filter sidebar switches to a compact selector according to the notebook's width.
- Restore the visible study-state labels and symbols. Keep the full menu reachable when the keyboard reduces the available height.

## 1.6.25 — 2026-12-02 · Notebook and roleplay translation quality

- Add a themed notebook toolbar, anchored collection and study menu, status counts, language filters, and collapsible note contexts.
- Read the learning file when a study action first needs it. Reuse one notebook event handler per event type and avoid rebuilding the list for favorite or status changes that leave the active results in place.
- Render up to 50 notebook cards per page while keeping search, filters, and totals across the full collection. Reuse language display names within each render.
- Limit roleplay references to recent excerpts and keep character voice examples available alongside long descriptions. Keep the existing built-in prompt wording and user presets.
- Reject late translation results for a changed language, engine, message, or swipe. Keep the saved translation visible when a fresh request fails or is cancelled.
- Clarify the expression explanation and answer practice prompts. Accept common tag and alternative formats when completing missing vocabulary fields.
- Rollback commit `a19c36cb3152aad5ef90e1b4ce2ad823a53939d5` (1.6.24).

## 1.6.24 — 2026-12-02 · Align information controls and language fields

- Show basic settings help immediately after its heading and before the control. Both language selectors share the same grid row in either disclosure state; keep the custom language fields inside the basic settings section.
- Reduce the information glyph to 11px and its footprint to 14px so the heading is no taller than an ordinary setting label.
- Keep the existing local disclosure handlers, translation settings, localization and all toast messages unchanged.
-

## 1.6.23 — 2026-12-02 · Finalize four toast messages

- Refine the empty-input, input-retranslation, missing-expression and empty-answer notifications in all five supported locales.
- Preserve all notification conditions, automatic-translation notifications and functional behavior.
-

## 1.6.22 — 2026-12-02 · Refine two error and warning messages

- Update the connection-service-unavailable and partial-translation notifications in all five supported locales.
- Retain the custom-language-name warning, notification conditions and all existing translation behavior.
-

## 1.6.21 — 2026-12-02 · Refine toast messages

- Update the nine requested translation and correction messages, preserving both automatic-translation notifications and the existing error/warning conditions.
- Stop showing success notifications for the four automatically saved learning settings (font size, collection level, quiz level and quiz count). The original save calls remain unchanged.
- Update the corresponding keys in all five UI locale catalogs. No changes to translation, rendering, storage or observer behavior.
-

## 1.6.20 — 2026-12-02 · Compact settings and input-button feedback

- Put the translation engine first, followed by the profile/auto-translation and chat/bilingual-style rows; keep the token limit and language controls below.
- Use inline information disclosures for engine, token, language and preset help; retain all existing help text, prompt controls and localization.
- Enlarge the globe and Aa glyphs on pointer hover or touch press without changing the fixed button footprint or busy spinner.
- Reuse the existing input pointer handlers for touch/pen feedback; Aa never enters the globe's long-press translation path. No new observer, timer, document listener, chat rendering or settings persistence.

## 1.6.19 — 2026-12-02 · Expand translation settings on page load

- Start basic translation settings expanded on every page load. Manual disclosure toggles affect only the current UI and do not save settings; advanced settings still start collapsed.
-

## 1.6.18 — 2026-12-01 · Refresh connection profile choices on access

- Read the current SillyTavern profile list when opening the settings or accessing the selector. Update only its options when necessary; no observer, polling, settings write or chat re-render is triggered by refresh.
- Preserve a missing saved profile ID instead of silently clearing it.
-

## 1.6.17 — 2026-12-01 · Keep notebook language choices current

- Update the open notebook's language choices when notes are added, edited, deleted, or imported. Keep the current filter while its language still has notes.
- Rollback baseline `c8c68c5ccbd5ca598c7ab8abec5ab9f9d30d23b9` (1.6.16).

## 1.6.16 — 2026-11-30 · Check the source before offering study expressions

- Require an occurrence in the recent character messages before showing a candidate in Find Repeated Expressions. A one-time match still qualifies as Study Worthy. The model can describe grammar and variable slots in the explanation fields.
-

## 1.6.15 — 2026-11-30 · Translation command help localization

- Use consistent source keys for the message and chat translation command help across all five languages.

## 1.6.14 — 2026-11-30 · Async work and data safety

- Protect composer translation and correction from stale drafts/chat changes, retain the empty-composer original recovery behavior, and prevent duplicate correction sends. Stop stale batch jobs and resume deferred automatic translations from existing completion paths without adding observers or polling.
- Scope blur reveal state to chat, message, swipe and expression; distinguish Phrase Desk-owned display fields from other extensions; parse chat HTML in inert templates. Release reset locks on success and failure; ignore closed/stale AI study dialogs and adjust open dialogs on viewport changes only.
- Serialize same-origin learning writes where Web Locks is available, recheck the revision before upload, and keep a bounded per-browser recovery snapshot. Cross-device compare-and-swap is unavailable in the native ST file API; simultaneous writes can still race, but snapshots are independently recoverable.
-

## 1.6.13 — 2026-11-30 · Interface localization fixes

- Restore the current settings template's missing locale key in all five catalogs while preserving the current two prompt-editor controls and all setting IDs. Add missing expression-menu, storage, partial-translation and study-level UI strings; localize the no-character label and slash-command help metadata. Keep slash-command return contracts, prompts, saved expressions, translations and learning data unchanged.
- Recognize underscore-separated locale aliases; unsupported UI languages still fall back to English. Add catalog and current settings-render regression coverage.
-

## 1.6.12 — 2026-11-27 · Polite Korean storage and reset notices

- Reword three learning-storage and reset error notices in polite Korean; add matching entries for all five UI locales. Keep learning data, error handling, prompts, examples and existing translations unchanged.
-

## 1.6.10 — 2026-11-25 · Chat rendering and delayed-work safety

- Coalesce bilingual decoration into bounded frames and skip unchanged rendered bodies using message/display provenance and DOM node identity. Hydrate only actual mounted translated messages when blur/notes are enabled; preserve blur reveal and expanded notes on duplicate events. Blur toggles no longer replace message HTML.
- Reuse the existing metadata observer and hydration queue. Remove redundant direct-update (0/120 ms), chat-open (250 ms), and MESSAGE_UPDATED (40 ms) globe recovery paths; preserve late metadata recovery and streaming-body exclusion.
- Pin delayed decoration, auto translation, edit restoration, and in-flight translation results to the chat generation, exact message, swipe and source as appropriate. Coalesce auto jobs and stop edit retries after successful restoration or cancellation; protect text already typed before a late retry.
- Preserve translation prompts, engines, language options, learning storage, saved-data shape and the 140/520 ms committed-translation stabilization. No added MutationObserver, ResizeObserver or periodic timer. ST 1.18.0's extension manager requires a reload; no lifecycle redesign.
-

## 1.6.9 — 2026-11-24 · Basic translation settings callout

- Group the existing connection, translation mode, engine, token limit and language controls into a matching Translation settings callout. Keep custom language fields and helper text inside, and advanced settings/cache controls outside.
- Start expanded for new/existing users without a saved preference. Save the user's explicit collapse/expand choice as a single boolean via the existing SillyTavern extension-settings path; restore it at startup. Advanced settings remain collapsed by default.
- Preserve existing fields, event handlers, prompt editors, translation logic and learning storage. Validation: 120 Node.js tests and five Chromium viewport fixtures passed, including disclosure restoration and existing prompt controls; also verified the extension-settings save/reload round trip in the settings harness. Installed-theme confirmation remains pending.
-

## 1.6.8 — 2026-11-24 · Theme-aware advanced settings callout

- Wrap the existing advanced settings disclosure and its entire body in a compact, theme-aware card. Add the sliders icon, full-width clickable heading, right-aligned chevron, subtle background, and open-state divider.
- Keep default collapse, all settings, preset controls, native editor popup, and stored data unchanged.
-

## 1.6.7 — 2026-11-24 · Consolidate advanced settings and prompt controls

- Replace the extra-options heading and separate prompt disclosure with one Advanced settings group, collapsed by default. Opening it displays all four options and all three prompt editors directly, with no nested disclosure. Basic settings and cache controls stay outside.
- Place expand before export in both preset toolbars, preserving the three aligned action columns below. Place character prompt expand at the right of its heading and restore the textarea's normal width and padding.
- Keep the native expanded-editor popup, preset saving, character autosave, translations and stored data unchanged.
-

## 1.6.6 — 2026-11-24 · Compact prompt controls and native expanded editor

- Put the disclosure chevron immediately after the Translation Prompts title; align both preset-action rows to the same three equal-width and equal-height columns.
- Position each expand button inside its own textarea's top-right corner, reserving room for text and scrollbar without adding an extra row.
- Use SillyTavern's native Popup and theme-owned text field/close button, with a content-fitting height and bounded scrollable editor instead of a nearly full-screen custom modal. Preserve read-only defaults, manual preset saving, character autosave and stale-target protection.
-

## 1.6.5 — 2026-11-24 · Group translation prompts in one disclosure

- Replace the three independent disclosure rows with one collapsed-by-default Translation Prompts header (down/up chevron). All three original editors, preset controls, help and save indicators are inside the same group.
- Move each large-editor button from the heading into a compact right-aligned toolbar immediately above its own textarea; no editor controls remain visible when the group is collapsed.
- Keep the existing large-editor behavior, read-only defaults, manual preset saving, character autosave and stale-target guards. No prompt content or storage changes.
-

## 1.6.4 — 2026-11-24 · Collapsible translation prompts and expanded editor

- Input, output and character-specific prompt sections collapse independently using their title or chevron. Each header also provides a large editor button, including while collapsed. Existing fields, preset toolbars, help and save indicators are retained.
- Expanded editing uses the original field's input handlers. Built-in prompts remain read-only; input/output drafts retain explicit Save/Save As behavior, and character prompts retain autosave. A stale preset or character cannot be overwritten from an old expanded editor. No prompt content or saved-data schema changes.
- The large editor uses the visible viewport, responds to keyboard/viewport resizing, and keeps a close button and a scrollable text area. All five existing UI locale catalogs include the new labels.
-

## 1.6.3 — 2026-11-20 · Native-size extension settings title

- Removed the Phrase Desk-specific drawer-title markup class and three layers of forced size, line-height, inheritance, and display rules. The settings header now uses the same native bold title element as other SillyTavern extension drawers.
- Preserved the existing chevron icon styling, expanded settings controls, translation features, language assets, learning storage, and all other styles.
- Added targeted header regression tests and updated the version assertion. All 108 Node.js regression tests passed; final text size in the installed SillyTavern theme awaits visual confirmation.
-

## 1.6.2 — 2026-11-20 · Server-file Phrase Notebook and study-history storage

- Storage-only migration: five potentially growing learning arrays (notebook, quizHistory, practiceHistory, hiddenWrongNotes, recentPracticeNoteIds) now persist in /user/files/phrase-desk-learning-v1.json via SillyTavern's built-in per-user /api/files endpoints. Normal settings, custom prompts, and per-message translation caches keep their original format/location. No CSS or other feature change.
- On first successful migration, save a separately verified phrase-desk-learning-legacy-*.json file BEFORE creating the new store; upload and read the new file back and verify all fields before removing the old arrays from settings.json. The old backup remains for recovery, including after normal learning reset.
- Startup loads the verified file before registering notebook actions; missing/corrupt/conflicting data blocks study edits instead of silently starting an empty notebook or overwriting the old settings copy. Saves check the current revision and warn instead of overwriting a version changed by another device. This is conflict detection, NOT automatic merging or transactional server locking.
- Notebook saves, quizzes, AI practice, hidden wrong answers, import, export, reset and calendar now use the separate store. In-flight edits coalesce pending snapshots without rewriting whole SillyTavern settings. Imports/reset commit and verify the file before replacing in-memory data; failed file writes never fall back to storing arrays in settings.json.
- Node.js regression checks include original features, large notebook migration, verification, interrupted/restarted migration, device conflict, import/reset, and server-write failure. Real installed SillyTavern and browser performance remain unverified.
-

## 2026-11-18 UI follow-up — separate input/output prompt libraries (v1.6.1 unchanged)

- Added **Input Translation Prompt** directly above the existing **Output Translation Prompt**, with matching compact SillyTavern theme-style buttons (Save, Save as New, separate JSON Export/Import, Delete, same name/confirmation dialogs). Dropdown defaults are explicitly named **입력 번역 기본 프롬프트** / **출력 번역 기본 프롬프트** in Korean and translated for en/ja/fr/es.
- Introduced one read-only, independently authored input default. The input translation builder now uses only the selected input prompt and the existing input technical contract. It **no longer prepends the output literary prompt**. User-message content, prior assistant reply and current-character terminology/register references are still handled as before; input translation remains directed to the study language.
- Input library persists `inputTranslationPresets`, `activeInputTranslationPresetId`, `inputTranslationPrompt`, and `inputTranslationPresetVersion` in the existing SillyTavern user settings. Old output prompt data and its selected preset remain untouched. The input JSON format is `phrase-desk-input-translation-prompt`, separated from the existing output JSON schema. Saved input/output selections restore independently on refresh/restart.
- Output default literary text, PDU/PD_FMT contracts, character-prompt auto-save, translation caches, learning features, other settings and the separate lean-prompt experiment remain unchanged.
- Runtime version and `manifest.json` stay **1.6.1** by user instruction.


## 2026-11-17 UI follow-up — compact prompt name dialogs (v1.6.1 unchanged)

- Fixed the overlarge **Save as New** name window and prompt confirmation windows. The generic Phrase Desk modal previously imposed a 720px viewport width, 18px heading, 34px minimum input height, and oversized padding on these short dialogs.
- Added a prompt-dialog-only class/viewport width cap of 400px, reduced title to 13px, input height to 26px, buttons to 24px, and padding to 14px 16px. Colors and border use the active SillyTavern theme; shadow removed. Other Phrase Desk modals remain unchanged.
- Isolated Node.js 22 regression suite: **53/53 passed**. Chromium simulation with the user's provided iRiver Fog Gray Highlighter theme CSS at 320/390/507/1024px showed compact layout without horizontal overflow; simulated CSS is not a live SillyTavern verification.
- Runtime and manifest both remain **1.6.1**. Roll back to `b7b6775782825408cfcb6e2975092f38a0452f52` if the prompt dialog becomes inaccessible. Never remove user prompts/settings/chats during rollback.


## 2026-11-17 UI follow-up — compact theme-style prompt controls (v1.6.1 unchanged)

- Fixed the oversized five-button prompt toolbar: removed forced 34×32px icon sizing and used SillyTavern's header/action button classes with theme-like minimum-content sizing.
- Matched the prompt selector to SillyTavern's theme selector (`margin0` instead of `text_pole`). Reduced only this prompt manager's textarea from eight to five initial rows, its minimum height from 140px to 96px, and its font size to 12px; tightened the surrounding gaps. The textarea remains vertically resizable.
- Hid redundant built-in-prompt status text while preserving unsaved/error state feedback. Existing character-specific prompt editor and all other extension settings remain untouched.
- Verified Node.js 22 regression suite 49/49, syntax checks and unchanged `index.js`/`manifest.json` versions (1.6.1). No live user-theme/mobile render was possible; visual confirmation is still needed.
- Roll back to `aac6277f84e2fef92619d923c1e0bc75b8f0ae51` if prompt controls become cramped or unreadable. Keep user prompt settings and chat data.


## 2026-11-17 UI follow-up — theme-style prompt manager (v1.6.1 unchanged)

- Replaced the 1.6.1 six-button preset manager with compact SillyTavern-style controls: header Export JSON / Import JSON / Delete, selector row Save (disk) / Save as New, and the full prompt editor below. Removed the old explanatory warning text and obsolete native browser prompt dialogs.
- **Save** now commits both the selected prompt and edited text. Selecting a different prompt or typing alone does not affect the active translation prompt or last saved selection. Save as New creates a named copy from the displayed text, including unsaved edits, through an in-page modal. Deletion and discarding unsaved changes use in-page confirmation dialogs.
- JSON export/import operates on one named prompt with the versioned `phrase-desk-translation-prompt` format; import validates the file, preserves existing prompts, and gives duplicates a unique numbered name.
- Existing saved prompts, character-specific auto-save, translation caches, PDU/PD_FMT contracts, study data and built-in literary default remain untouched. No third-party translation flavor prompt is bundled, and the separate lean-prompt experiment is not included.
- Rollback to the pre-UI-follow-up 1.6.1 code baseline `f52e71fcec88e73647ceb64229489b1f1b1ceb10` if needed; preserve user settings, stored custom prompts and chat data.


## 1.6.1 — 2026-11-17 · Named translation prompt library

- Package exactly one built-in literary translation prompt. It is read-only in settings; users may duplicate it, create named custom prompts, rename, delete, and explicitly Save edited text. No bundled third-party flavor prompts are included.
- The selected custom/default prompt is recorded immediately in SillyTavern user settings and restored after refresh or restart. Unsaved edits never enter the AI prompt; switching presets with a draft requires confirmation.
- Existing saved full translation prompts are migrated without rewriting their contents into a selected custom entry named **기존 전체 프롬프트**. The previous `translationPrompt` setting is preserved for compatibility and rollback.
- Current-character auto-save, PDU/PD_FMT alignment, bilingual layouts, per-swipe caches, Google translation, saved notes and learning data remain unchanged. Switching prompts does not clear caches or trigger API calls.
- Added a small responsive editor and localized controls in ko/en/ja/fr/es; updated English and Korean instructions.
- Baseline: `733506e4ab28f394976e7a1b913f57cbca0325d9` (main before this feature). Roll back only extension code if the new prompt manager misbehaves; keep SillyTavern user settings and chat data so saved custom prompts remain available after reinstalling the new release.


## 2026-11-13 UI follow-up — prompt auto-save indicators

- Added small localized **Saving… / Auto-saved ✓** indicators beneath both the global translation prompt and current-character prompt editors. Existing 700 ms debounced and blur/explicit save behavior is unchanged; no extra save button, observers, or timers.
- The global reset remains aligned at the bottom right. Indicators update after settings-saving routines run and show an error if a synchronous save fails. Labels are localized in Korean, English, Japanese, French, and Spanish.
- Verified 24 Node tests and 13 mocked-browser scenarios including Korean/English status transitions, per-character prompt isolation, reset layout and phone-sized viewports. This does not verify disk persistence on the user's installed SillyTavern version.
- Previous baseline: `17b8e44412b20aea3ffb178c294cd9f697934413`. If the prompt status UI or settings auto-save regresses, revert this update without deleting user prompts, notes, or chats.

## 2026-11-13 UI follow-up — expression explanation and save review

- Reorganized **Explore Expression** into a clear expression header and individual meaning, nuance, grammar, example, and alternative cards. Long text scrolls independently of the always-visible bottom Save Expression action.
- When opened from an AI explanation, the existing note-save form now shows editable AI explanation, grammar, and alternatives, while keeping its existing meaning, context, tags, and memo fields. Only the user's final edits are saved; no extra AI calls.
- Styling is scoped to the explanation modal and conditional AI review section. Other modals, composer Aa, translation, PDU, per-swipe cache, user data, and character prompts are untouched.
- Localized the new save-review labels in Korean, English, Japanese, French, and Spanish. Verified 21 Node regression tests, 13 headless-browser scenarios across desktop/mobile locales, long-content scrolling with a fixed footer, and AI-to-save edits without extra requests. Previous baseline: `e8bdf7f46aacc71909a38a8de559a528f8d857ef`. Roll back to this commit if the explanation layout or review input behaves unexpectedly; preserve notes/chats.

## 2026-11-13 follow-up — On-demand expression explanation

- Selected text's floating `Aa` now offers **Save Expression** and **Explore Expression**. The input-box Aa quick menu is unchanged.
- Explore uses one explicit Connection Profile AI request for contextual meaning, nuance, grammar, examples, and alternatives. Saving its result uses the existing notebook without another request. A non-JSON answer is displayed instead of discarded or retried automatically.
- Korean, English, Japanese, French, and Spanish UI labels were added. Translation alignment, cache, message contents, study-data migration, and character assets are unchanged.
- Pre-feature

## 1.6.0 — 2026-11-13

### Changes

- Translate human-readable source spans in any script, including mixed-language passages. Fix Latin/Hangul-only source filters that excluded Japanese, Chinese, Cyrillic, Arabic, and other scripts. Recognize French guillemets in dialogue.
- Add independent study and translation/explanation languages, including custom language names. The output language defaults to the SillyTavern locale. Google Translation requires a supported language code for custom languages.
- Apply study language to expression collection, enrichment, local quizzes, AI answer practice, composer translation, and input correction. Preserve English collection levels; use general levels and Unicode-aware segmentation for other languages.
- Add the fourth settings checkbox, **Show the input-box Aa button**. Selection Aa, the translation button, and the wand-menu entry remain available.
- Expose the full literary/style prompt with a confirmed **Restore default prompt** action. Preserve old user preferences and character prompts. PDU/PD_FMT alignment and output contracts stay internal.
- Localize static interface strings into Korean, English, Japanese, French, and Spanish; other interface locales fall back to English. User text, character names, and editable prompts are not UI-translated.

### Data and compatibility

Existing notes and study histories retain their exact content and receive legacy English/Korean language metadata once. New notes store their language pair. Study pools and history limits are separated by language pair. Import/export preserves language metadata and unknown note fields.

Translation caches are separated by target language and original/swipe. Switching target languages restores only a matching cache, or shows the original without sending a paid request. Source edits invalidate only that swipe. Prompt edits leave existing cached results intact; long-press the translation button to request a fresh translation. Alignment failure continues to show the usable received translation rather than discard a paid result or silently retry.

### Verification

- Node.js 22.22.1: 16 automated tests passed, including the existing collection-level, deterministic-quiz, and spacing regressions plus new multilingual/prompt/cache/data/locale tests.
- Headless Chrome with a mocked SillyTavern context and deterministic provider responses: 13 browser scenarios passed. Included desktop 1280px/mobile 375px in ko/en/ja/fr/es and German-to-English UI fallback, prompt reset/cancel, Aa reinjection, settings persistence calls, custom languages, note-language controls, and modal layout.
- The browser translation scenario verified mixed French/Japanese source handling, Korean/French cached views, no extra requests on language restoration, safe blur, swipe isolation, and source-edit invalidation.
- JavaScript syntax, matching manifest/runtime versions, locale key/placeholder/HTML parity, UTF-8, and Git whitespace checks passed.

This is **not** a live test of the user's installed SillyTavern version, real phone/browser, real model translation quality, or Google network service. The installed SillyTavern version was not available. Model language coverage and quality depend on the chosen provider. Unspaced-word exercises require browser Intl.Segmenter support. Ambiguous source brackets remain readable rather than being misidentified as translated footnotes.

### Changed files and rollback

Runtime: `index.js`, `pd-language.js`, `pd-i18n.js`, `pd-safe-utils.js`, `style.css`, `manifest.json`, and `i18n/*.json`. Documentation and regression tests accompany the change; unrelated extensions, character assets, and host installation files were not changed.

Pre-update baseline: **v1.5.5**, commit `9b236123ccd570a1c296f1c2902d82e713bac1e3` (main). Roll back the extension code to that commit if startup, original/swipe preservation, or translation display regresses. Do not delete user settings or chat files to roll back. Export learning data first: v1.5.5 does not understand the new language filtering, so keep the v1.6 backup when reverting code.
