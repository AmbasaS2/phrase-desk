# 🔤 Phrase Desk

[English](#english) | [한국어](#한국어)

# English

**Install Phrase Desk**

In SillyTavern, select **Install extension** in extension management, paste the address below, install, and reload.

```txt
https://github.com/AmbasaS2/phrase-desk
```

## Who is this extension for? ✍️(◔◡◔)

- 🌐 Anyone who wants to read foreign-language RP in translation
- 📝 Anyone who wants to study with translations that preserve the character's voice, or with the original and translation side by side
- 📚 Anyone who wants to collect favorite expressions and use them in quizzes or answer practice

**Translate foreign-language RP, collect your favorite expressions, and make your very own study sheets!**

Phrase Desk comes with a bunch of tools for language learning.<br />
Message and paragraph translation, numbered translation notes, blurred meanings, input correction, a phrase notebook, quizzes, AI answer practice, and more...

## ⚡ Quick start

**Just once:** Extension management → Phrase Desk → Translation settings → Choose an engine, study language, translation language, and display mode

**Everyday use:** Roleplay → 🌐 beside a message → Read the translation<br />
That's all you need if you only want translations!

**When you feel like studying:** Select an original expression → Aa → Save expression → Phrase Notebook → Quiz or AI answer practice

<img src="assets/readme/notion/en/n01.webp" alt="Translation and study at a glance" width="640" />

---

> Screenshots show the English interface with sample data, using French source text and English translations.

## 📖 User guide

## 1. How do you want to use it?

**Who cares about translation quality? Just make it fast!**

Quick Google Translation + auto-translate character messages only + Translation only

**Gotta keep that character's voice!**

Connection profile + Dialogue bilingual + blur meanings or numbered notes

**I want to read the original alongside every translation!**

Connection profile + Full bilingual + blur meanings or numbered notes

> These combinations are starting points for translation and study.<br />
> You can set the **Study Language** (saving expressions, answer practice, composer translation, input correction) separately from the **Translation / Explanation Language** (message translation, meanings, explanations).<br />
> The translation and explanation language follows SillyTavern's language by default, but you can choose another language.<br />
> The interface automatically follows SillyTavern's UI language.<br />
> You can choose languages other than English, too. Translation quality depends on the languages supported by the selected model or Google Translation.

---

## 2. Translation engine and automatic translation

The connection profile, translation engine, automatic translation, display mode, token limit, and language options are grouped under **Translation settings**.<br />
This section opens when the page loads, and you can collapse or expand it while using the extension.

Blur, notes, input correction, the composer Aa button, and reasoning block translation are in **Advanced settings**.<br />
The three translation prompts and the chat translation cache and debug log controls are in the same section.<br />
Advanced settings is collapsed by default.

<img src="assets/readme/notion/en/n02-v1648.svg" alt="Translation settings layout example" width="640" />

#### Translation engine

**Connection profile**

Uses your selected connection and model.<br />
It can take recent context, character voice, and translation prompts into account, so it works well for RP translation.

When the reference budget is full, it distributes character information across description, personality, scenario, and dialogue examples, and prioritizes the latest user message and recent replies. The total reference limits and translation instructions stay the same.

If a new translation response contains extreme repeated letters not supported by the source, Phrase Desk warns and keeps the previous display instead of saving the broken response. It does not retry automatically. Previously saved translations remain unchanged.

Pros: You can get a more natural, idiomatic translation.<br />
Cons: Translation takes time. And money.

**Quick Google Translation**

Quickly look up the meaning without a model API.<br />
Translation prompts do not apply.

Quick Google Translation does not send ordinary messages one sentence at a time.<br />
Very long text is split into larger chunks based on request size, then joined for display.<br />
With a connection profile, very long chat messages can also be translated in chunks while preserving translation units.<br />
That may require multiple API requests.

Pros: Free.<br />
Fast.<br />
Great for checking literal meanings.<br />
Cons: Wait, what does that even mean?

#### Reasoning block translation (optional)

Enable **Reasoning block translation** at the bottom of the checkbox list in Advanced settings.<br />
It is off by default. Turning it on does not automatically translate older messages.

- The message body is translated and displayed first. Phrase Desk then translates the available reasoning block separately, even if the block is collapsed.
- The reasoning block uses the selected translation engine and target language. Connection-profile translation uses a short dedicated prompt and the configured maximum output tokens. It does not send the body translation prompts or character reference data.
- Reasoning translations are cached per swipe, source text, and language. Toggle an existing message back to its translated view to translate its uncached reasoning block, or long-press its globe to retranslate both.
- The composer Aa switches saved reasoning translations without a new API request. The original reasoning and expanded/collapsed state are preserved.

> A separate reasoning translation request can increase token usage.<br />
> A reasoning translation failure does not undo the body translation.

#### Automatic translation

**Off**

Translate manually whenever you want.

**Character only**

Automatically translate new character messages.

**User only**

Automatically translate new user messages.

**Both**

Automatically translate new user and character messages.

> When automatic translation is enabled with a connection profile, every applicable new message triggers a model API request.

---

## 3. Choose how translations are displayed

**Translation only**

Displays the entire message in your chosen translation language.

<img src="assets/readme/notion/en/n03.webp" alt="Translation only" width="640" />

**Full bilingual**

Displays the original and its translation together.

<img src="assets/readme/notion/en/n04.webp" alt="Full bilingual" width="640" />

**Dialogue bilingual**

Translates the narration and displays only quoted dialogue in both the original and the translation.

<img src="assets/readme/notion/en/n05.webp" alt="Dialogue bilingual" width="640" />

With **Full bilingual**, you can also choose how the original and translation are paired.

- Sentence by sentence, side by side
- Sentence by sentence, one below the other
- Line by line
- Paragraph by paragraph
- The full original separately after the translation

> Dialogue bilingual mode uses quotation marks in the original.<br />
> Translated text uses straight double quotation marks (`"`) in place of curly double quotation marks; the stored original remains unchanged.<br />
> Explicit bracketed fields in custom information panels keep their source labels and delimiters while readable values are translated.<br />
> Phrase Desk aligns the original and translation as accurately as possible.<br />
> If an accurate match is not possible, it may display a cleaned-up translation instead.

---

## 4. Translate messages

<img src="assets/readme/notion/en/n06.webp" alt="Message translation button" width="640" />

**🌐 Tap once**

Translates the message.<br />
If it has already been translated, switches between the original and the translation.

**🌐 Long-press**

Translates again from the preserved original instead of using the saved translation.<br />
Tap the globe again during translation to cancel.<br />
Your previous translation is retained if the new request fails or is canceled.

The translation is saved to **the message's current swipe**.<br />
If you switch to another reply and then return, the translation saved for that reply reappears.

Editing the original clears the existing translation for that reply.<br />
Retranslation always starts from the preserved original, not the translation displayed on screen.

#### Quick Reply commands

`/pd-translate-last`

Translates the last message in the current chat.<br />
If a translation already exists for the current engine and mode, translates it again.

`/pd-translate-all`

Translates the messages currently loaded on screen, in order.

`/pd-translate-all force=true`

Retranslates all currently loaded messages without using saved translations.

> Translate all works on **messages currently loaded on screen**.<br />
> Messages hidden from the prompt are included so you can see their translations when you unhide them, but older messages that have not yet been loaded are not included.

---

## 5. Study with blurred meanings and numbered notes

<img src="assets/readme/notion/en/n07.webp" alt="Reading tools" width="640" />

When using Full bilingual for studying, you can choose the following tools.<br />
Turn them on or off in Advanced settings.

**🙈 Blur meanings**

Blurs the translations.<br />
Tap to reveal a meaning, then tap again to hide it.

<img src="assets/readme/notion/en/n08.webp" alt="Blurred meanings" width="640" />

**Numbered notes**

Leaves only the numbers in the text and collects the meanings in a list below.<br />
Tap a number to open its meaning in a popup.

<img src="assets/readme/notion/en/n09.webp" alt="Numbered note popup" width="640" />

<img src="assets/readme/notion/en/n10.webp" alt="Notes collapsed" width="640" />

*Notes collapsed*

<img src="assets/readme/notion/en/n11.webp" alt="Notes expanded" width="640" />

*Notes expanded*

Hover over a note number to preview the meaning.<br />
The notes list below can be collapsed or expanded.

When both blur and notes are enabled, the meanings in the notes are blurred too.

---

## 6. Composer translation and correction

<img src="assets/readme/notion/en/n12.webp" alt="Composer translation and Aa" width="640" />

The `🌐` next to the composer works separately from the globe beside a chat message.

**Tap once**

Translates the original text in the composer into the selected study language.

**Tap again**

Switches between the original composer text and its translation.

**Long-press**

Retranslates the current input from the beginning.

Composer translation uses its own input translation prompt, separate from chat translation, and returns text in the chosen study language.<br />
Quick Google Translation does not use prompts.

#### Correct input before sending

<img src="assets/readme/notion/en/n13-v1648.svg" alt="Enable input correction in Advanced settings" width="640" />

Turn this on in Advanced settings to open a window with the following information before sending a message written in your study language.

- Your original text
- A more natural suggested version
- A short explanation of what was changed, in your chosen translation and explanation language

<img src="assets/readme/notion/en/n14.webp" alt="Input correction" width="640" />

**Send original**

Sends the sentence as you wrote it.

**Send suggestion**

Replaces your sentence with the corrected version and sends it.

**Save expression**

Adds the suggested sentence to your Phrase Notebook.<br />
Your original text is saved as context, and the correction reason is saved as an explanation.

**Cancel**

Returns to the composer without sending anything.

Short greetings, slash commands, and sentences containing many characters outside the study language's script may skip correction.<br />
Saving a correction to your notebook does not make another API request.

---

## 7. Translation prompt settings

When translating with a connection profile, open **Advanced settings** to set separate prompts for input translation, output translation, and the current character.

<img src="assets/readme/notion/en/n15-v1648.svg" alt="Advanced settings with reasoning block translation, cache deletion and debug logs" width="640" />

**Input translation prompt**

Rules for translating the text you write in the composer into your study language.<br />
It is managed independently of the output translation prompt.

**Output translation prompt**

Common rules for translating chat messages into your chosen translation language.<br />
Save your preferred writing style or translation rules as a custom prompt.

**Current character prompt**

Write rules for names, gender, forms of address, voice, and proper nouns that apply only to the current character.<br />
These rules apply to both input and output translation and take precedence over conflicting reference terminology.<br />
If the character has an original work, you could even ask the translator to keep that work's particular flavor.

> All three prompts apply **only to connection-profile translation**.<br />
> Quick Google Translation does not use them.

**Managing input and output prompts**

- Input and output each have one read-only default prompt and a separate list of custom prompts.<br />If you want to change the default prompt, save it as a new prompt, give it a name, and edit it.
- Selecting a prompt in the dropdown or editing its text alone does not apply it to translation.<br />Use the disk-shaped save button to save the selected prompt and its contents.
- You can rename or delete custom prompts, and export or import them as JSON.<br />Input and output use separate JSON formats.
- Click the expand icon for any of the three prompts to edit it in a larger SillyTavern popup.<br />The same save rules apply in the expanded view.

Input and output remember their last saved selections independently.<br />
Changing a prompt does not erase existing translations.<br />
Long-press the `🌐` beside a message to translate it again with the new rules.

The current character prompt is **saved automatically**, by **character name** rather than by chat room.

> Character cards with exactly the same name share the same character prompt.<br />
> If you rename a character, the prompt field for the new name may appear empty.

---

**Ready to really get studying? 📚**

Collect expressions you love from your RP and make your own Phrase Notebook!<br />
Use your saved expressions for quizzes or AI answer practice.

## 8. Saving expressions and using the Phrase Notebook

<img src="assets/readme/notion/en/n16-v1648.svg" alt="Selection Aa aligned below the selected phrase" width="640" />

Select an original expression in the chat, and a compact theme-colored `Aa` appears below the last selected line, with its right edge aligned to the selection where space allows.<br />Tap it to open expression actions and dismiss the system selection menu.<br />
Choose **Save expression** or **Explore expression**.

Saving an expression does not call the model API.

Explore expression sends one request to the AI in your selected connection profile for the contextual meaning, nuance, and grammar.<br />
Review the explanation and edit what you want to keep. Saving it does not send another model request.

Tap the `Aa` next to the composer to temporarily show the originals of translated messages currently loaded on screen.<br />
Tap again to restore their previous translations without another API request.

When an exact saved sentence correspondence is available, Phrase Desk keeps your reading position near that sentence.<br />
Otherwise, it restores the paragraph or relative message position.

Hold the composer `Aa` to open the quick menu.

**Quick menu**

<img src="assets/readme/notion/en/n17-v1648.svg" alt="Quick menu opened by holding the composer Aa" width="640" />

- Open Phrase Desk
- Save expression
- Find repeated expressions
- Vocabulary quiz
- AI answer practice
- Study history

#### Ways to save expressions

**Select and save**

Adds the selected expression and its current context.

**Add vocabulary manually**

Adds the expression, meaning, context, tags, and memo you enter yourself.

**Save from input correction**

Adds the suggested sentence, original context, and correction explanation.

**Save from recurring expressions**

Adds the selected candidates and the learning information prepared by the AI.

#### Phrase Notebook

<img src="assets/readme/notion/en/n18.webp" alt="Phrase Notebook" width="640" />

*Phrase Notebook*

<img src="assets/readme/notion/en/note-card-detail.webp" alt="Close-up of an expression card and its controls" width="640" />

*Expression card and search/menu close-up*

Each saved card can contain an **expression, meaning, context, context translation, tags, memo, and source character**.<br />
You can also favorite, search, edit, copy, and delete cards.

Click the three-line button next to the search field to open a menu directly below it without pushing the list down.<br />
It includes manual vocabulary entry, AI vocabulary enrichment, recurring expression search, quizzes, AI answer practice, and study history.

On wider screens, select an expression status on the left. On narrow screens, choose a status or favorites below the search field.<br />
You can also filter by language, and each page displays up to 50 cards.<br />
Search and counts use the entire notebook.

Click **Context** on a card to open it individually, or **Expand all contexts** to view all contexts on the current page together.<br />
Click again to collapse them.

Context and Details sit on one line when collapsed.<br />
Narrow screens use the available height without omitting saved meanings or details.<br />
Use the slider-shaped settings button next to the calendar at the top right to set the app font size (11 to 18 px), expression collection level, quiz difficulty, and question count.

**○ New**

Expressions whose learning status has not been changed yet.

**◐ Learning**

Expressions you are currently learning.

**◆ Difficult**

Expressions marked for another look.

**● Mastered**

Expressions you have finished learning.

Explanations, alternative expressions, grammar, and vocabulary are tucked into **Details** on each card.

The expression language and the language used for its meaning and explanations are saved on the card, but are not repeated in the list.<br />
You can view or change them in the save or edit window, and the notebook's language filter remains available.<br />
Changing language information alone does not automatically translate the content.<br />
Quizzes, AI answer practice, and AI vocabulary enrichment use cards that match the selected study and translation language combination.

---

## 9. AI vocabulary enrichment and recurring expressions

<img src="assets/readme/notion/en/n19.webp" alt="AI vocabulary enrichment" width="640" />

<img src="assets/readme/notion/en/n20.webp" alt="Find repeated expressions" width="640" />

**AI vocabulary enrichment**

Looks at up to 20 cards at a time and fills only missing **meanings, tags, context translations, explanations, alternative expressions, grammar, and vocabulary**.<br /><br />
It does not overwrite existing contents or user-written memos.<br />
If there are no empty fields to fill, it does not send an API request.

**Find repeated expressions**

Looks at the 10 most recent character messages in the current chat and finds up to 10 expressions worth saving in your selected study language.<br /><br />
Choose from absolute beginner, easy, intermediate, hard, and expert.<br />
Once the candidates appear, select only the rows you want to save to the notebook.

> Recurring expression search is not a tool for analyzing a single selected sentence.<br />
> It looks for recurring expression habits, grammar, and chunks of idioms in recent character messages.

---

## 10. Vocabulary quizzes and AI answer practice

<img src="assets/readme/notion/en/n21.webp" alt="Study menu" width="640" />

#### Vocabulary quiz

<img src="assets/readme/notion/en/n22.webp" alt="Vocabulary quiz" width="640" />

Choose the difficulty and number of questions to make a quiz from your saved expressions.<br />
Choose 5, 10, 15, 20, or 30 questions. The quiz never contains more questions than you have saved expressions.

**Absolute beginner**

Choose a saved expression's meaning from two options.

**Easy**

Choose the expression or its meaning from three options, in both directions.

**Intermediate**

Answer four-choice questions on meaning, expression recall, and blanks in saved contexts.

**Hard**

Complete four-choice context blanks and reorder expressions of 3 to 6 words.<br />
Reordering questions include a meaning hint.

**Expert**

Reorder expressions of 4 to 8 words to fill blanks in saved contexts.<br />
There is no meaning hint.

Quizzes are generated and graded from saved expressions without a model API.<br />
The number of choices and question types depend on the selected difficulty.<br />
If you do not have enough expressions or contexts, Phrase Desk tells you what is missing instead of forcing incomplete questions.

#### AI answer practice

<img src="assets/readme/notion/en/n23.webp" alt="AI answer practice" width="640" />

1. Pick one target expression from your saved expressions.
2. The current character asks a question in your chosen study language that gives you a chance to use the target expression in your answer.
3. Answer in one or two sentences using the target expression.
4. The AI checks whether you used the expression, as well as your grammar and naturalness.
5. If you forgot the expression or the sentence sounds awkward, answer the same question again.

> **Study history** contains quiz records, incorrect-answer notes, and answer practice records.<br />
> You can retry only incorrect answers or delete individual records.

---

## 11. Learning calendar

See how consistently you have studied in the learning calendar.<br />
Click the calendar button at the top of your Phrase Notebook.

<img src="assets/readme/notion/en/n24.webp" alt="Learning calendar" width="640" />

*It's just a sample screenshot. I promise I study more regularly than this...*

---

## When does Phrase Desk use the API?

**Uses the model API**

- Message and composer translation with a connection profile
- Reasoning block translation with a connection profile (only when enabled and a new translation is needed)
- Input correction before sending
- Explore expression (one request per selected expression, none when saving)
- AI vocabulary enrichment
- Generating candidates for recurring expressions (one request)
- Generating questions and checking answers for AI answer practice

**Does not use the model API**

- Quick Google Translation
- Switching saved translations with Aa
- Saving expressions manually
- Saving correction results
- Submitting, taking, and grading vocabulary quizzes

---

## Storage and backup

**Message translations**

Saved to the current swipe of each chat message.<br />
Reasoning block translations are stored separately from the body translation.<br />
They do not expire automatically.<br />
If the chat is deleted, its translations are deleted along with it.

**Input, output, and character prompts**

Saved in Phrase Desk's extension settings.<br />
Input and output each keep multiple custom prompts and their last saved selection. The current character prompt is saved automatically by name.

**Phrase Notebook, quiz, and practice records**

Available across the same server and user account.<br />
You see the same notebook even if you change characters.<br />
Learning data is stored separately in the server's per-user `files/phrase-desk-learning-v1.json`.<br />
Existing learning data is migrated after backup and verification.<br />
The learning file is loaded when you first open the Phrase Notebook or use a learning feature that needs saved expressions.<br />
You can use the same data on PC and mobile with the same account, and reload to see changes made on another device.<br />
Concurrent edits are not merged automatically; save conflicts are checked.

**Debug logs**

Click the **Debug logs** button at the bottom of Advanced settings if something goes wrong.

It opens in a separate SillyTavern popup without expanding the settings panel.

Filter by level or refresh the list. Copy logs copies all records, even when a filter is active.

Up to 200 records are kept in memory and cleared on page reload. Chat text, prompts and API keys are not logged.


Phrase Desk does not create separate translation copies in browser local storage or IndexedDB.<br />
The server learning-data file is separate from the translation cache.<br />
Avoid editing on multiple devices at the same time.<br />
SillyTavern's file API does not provide atomic conditional saves across devices.<br />
If browser storage is available, a per-browser recovery file named `phrase-desk-learning-recovery-<browser-id>.json` is retained on the server. If a save is overwritten, you can recover it by importing the notebook file.

#### Backup and deletion

- **Export notebook:** Save your Phrase Notebook, quiz, and practice records as JSON.
- **Import notebook:** Load exported learning materials again.
- **Clear this chat's translation cache** (Advanced settings): Deletes the saved body and reasoning block translations for all swipes in the current chat.
- **Reset Phrase Desk:** Deletes the Phrase Notebook, quizzes, incorrect-answer notes, practice records, and learning calendar.<br />Translation settings, prompts, and message translations remain.

> **The notebook export does not contain translation settings, translation prompts, or message translation caches.**<br />
> It backs up learning materials only.

---

<details>
<summary>Things to check if something goes wrong</summary>

- If you do not like a translation, long-press the `🌐` beside the message or composer to translate again from the original.
- If input, output, or character prompts do not apply, check whether **Connection profile** is selected as the translation engine and whether the input and output prompt selections and contents have been saved with the disk button.<br />Quick Google Translation does not use prompts.
- If a connection-profile translation does not start, check that the selected profile still exists.
- In **Advanced settings**, **Debug logs** shows the recent translation engine, processing time, text length, and whether a request failed. You can copy these logs.<br />The original text and translation themselves are not logged.

</details>

---

# 한국어

**Phrase Desk 프레이즈 데스크 설치하기**

SillyTavern의 확장 관리에서 **Install extension**을 선택하고 아래 주소를 붙여넣은 뒤 설치하고 새로고침하세요.

```txt
https://github.com/AmbasaS2/phrase-desk
```

## 이 확장, 누가 쓰면 좋을까? ✍️(◔◡◔)

- 🌐 외국어 RP를 번역해 읽고 싶은 사람
- 📝 캐릭터의 말투를 살린 번역문이나 원문과 번역 병기로 공부하고 싶은 사람
- 📚 마음에 드는 표현을 저장하고 쪽지 시험이나 답변 연습에 활용하고 싶은 사람


**외국어 RP를 번역해 읽고, 마음에 드는 표현을 모아 나만의 학습지로 만들자!**

외국어 공부에 도움이 될 여러 기능을 담았습니다.<br />메시지 문단 번역, 번역문 주석과 블러 처리, 입력 교정, 표현 노트, 쪽지 시험과 AI 답변 연습 등등...

## ⚡ 간단 사용 설명

**처음 한 번:** 확장 관리 → Phrase Desk → 번역 설정에서 번역 엔진, 학습 언어, 번역 언어, 표시 방식 선택

**평소에는:** 롤플 → 메시지 옆 🌐 → 번역 읽기<br />번역만 쓰실 분은 여기까지!

**공부하고 싶을 때:** 원문 표현 드래그 → Aa → 표현 저장 → 표현 노트 → 쪽지 시험과 답변 연습

<img src="assets/readme/notion/ko/n01.webp" alt="Phrase Desk 화면 예시" width="640" />

---

## 📖 사용 설명서

## 1. 어떻게 사용하고 싶나요?

번역 품질은 관심 없다.<br />빨리!

구글 간편 번역 + 캐릭터만 자동 번역 + 번역문만

**말투를 살려야지**

연결 프로필 선택 + 대사만 원문과 번역 병기 + 뜻 블러 또는 주석

**영어 원문을 매번 교차해서 읽고 싶어**

연결 프로필 + 전체 원문과 번역 병기 + 뜻 블러 또는 주석

위 조합은 영한 번역을 사용하는 시작 예시입니다.<br />**학습 언어**(표현 저장, 답변 연습, 입력창 번역, 입력 교정)와 **번역 및 설명 언어**(메시지 번역, 뜻, 해설)를 따로 지정할 수 있습니다.<br />번역 및 설명 언어는 기본적으로 SillyTavern 언어를 따르며 따로 바꿀 수도 있습니다.<br />화면 언어는 SillyTavern 설정을 자동으로 따릅니다.<br />영어뿐 아니라 다른 언어도 지정할 수 있으며, 번역 품질은 모델 또는 구글 번역의 지원 범위에 따라 달라집니다.

---

## 2. 번역 엔진과 자동 번역 설정

연결 프로필, 번역 엔진, 자동 번역, 표시 방식, 토큰 한도와 언어 설정은 **번역 설정**에 모여 있습니다.<br />페이지를 불러올 때 펼쳐져 있으며, 사용 중에는 접거나 펼칠 수 있습니다.

블러, 주석, 입력 교정, 입력창 Aa 표시, 추론 블록 번역과 세 프롬프트는 기본적으로 접혀 있는 **고급 설정**에 있습니다.<br />
채팅 번역 캐시 삭제와 디버그 로그는 고급 설정 맨 아래에 있습니다.

<img src="assets/readme/notion/ko/n02-v1648.svg" alt="번역 설정 구성 예시" width="640" />

*번역 설정 화면*

#### 번역 엔진


**연결 프로필**

선택한 연결과 모델을 사용합니다.<br />최근 문맥, 캐릭터 말투와 번역 프롬프트를 참고할 수 있어 RP 번역에 적합합니다.

참고 자료가 길면 캐릭터 설명, 성격, 상황, 대화 예시에 분량을 배분하고 최근 사용자 메시지와 최신 대화를 우선 참고합니다. 기존 참고 자료의 총분량 제한과 번역 지침은 유지합니다.

새 번역 응답에 원문에 없는 극단적인 문자 반복이 발생하면 경고하고 기존 표시를 유지합니다. 잘못된 응답을 저장하거나 자동 재번역하지 않습니다. 이미 저장된 번역은 그대로 유지합니다.

장점: 의역된 번역문을 받을 수 있다.<br />단점: 번역에 시간이 들고 돈도 들고.

**구글 간편 번역**

모델 API를 사용하지 않고 빠르게 뜻을 확인합니다.<br />번역 프롬프트는 적용되지 않습니다.

구글 간편 번역은 일반적인 길이의 메시지를 문장마다 따로 보내지 않습니다.<br />아주 긴 글은 요청 크기에 맞춰 큰 덩어리로 나눈 뒤 합쳐서 표시합니다.<br />연결 프로필도 아주 긴 채팅 메시지는 번역 단위를 보존하면서 나눠 번역할 수 있습니다.<br />이 경우 API 요청이 여러 번 발생할 수 있습니다.

장점: 공짜다.<br />빠르다.<br />단어의 원뜻을 알기 좋다.<br />단점: 뭔 소리지?

#### 추론 블록 번역 (선택)

고급 설정의 체크박스 목록 맨 아래에서 **추론 블록 번역**을 켤 수 있습니다.<br />
기본값은 꺼짐입니다. 설정을 켜는 것만으로 이전 메시지를 자동 번역하지 않습니다.

- 본문을 먼저 번역해 표시한 뒤 추론 블록을 별도로 번역합니다.<br />추론 블록이 접혀 있어도 번역 요청은 발생합니다.
- 선택한 번역 엔진과 언어를 사용합니다.<br />연결 프로필은 짧은 전용 프롬프트와 설정한 최대 출력 토큰을 사용하며, 본문 번역 프롬프트나 캐릭터 참고 자료는 보내지 않습니다.
- 스와이프, 추론 블록 원문, 번역 언어별로 번역본을 저장합니다.<br />기존 메시지의 지구본으로 번역본을 다시 표시하면 저장되지 않은 추론 블록만 번역합니다. 지구본을 길게 누르면 둘 다 재번역합니다.
- 입력창 Aa로 저장된 추론 블록 번역도 전환할 수 있습니다.<br />원문과 펼침/접힘 상태는 유지됩니다.

> 추론 블록을 별도로 번역하므로 토큰 사용량이 늘어날 수 있습니다.<br />
> 추론 블록 번역에 실패해도 본문 번역은 유지됩니다.

#### 자동 번역


**꺼짐**

원할 때만 직접 번역합니다.

**캐릭터만**

새 캐릭터 메시지만 자동 번역합니다.

**유저만**

새 유저 메시지만 자동 번역합니다.

**둘 다**

새 유저 메시지와 캐릭터 메시지를 모두 자동 번역합니다.

연결 프로필에서 자동 번역을 켜면 새 메시지가 올 때마다 모델 API 요청이 발생합니다.

---

## 3. 번역 표시 방식 고르기


**번역문만**

메시지 전체를 선택한 번역 언어로 표시합니다.

<img src="assets/readme/notion/ko/n03.webp" alt="Phrase Desk 화면 예시" width="640" />

**전체 원문과 번역 병기**

원문과 선택한 언어의 번역을 함께 표시합니다.

<img src="assets/readme/notion/ko/n04.webp" alt="Phrase Desk 화면 예시" width="640" />

**대사만 원문과 번역 병기**

서술은 선택한 언어로 번역하고, 따옴표 안 대사만 원문과 번역을 함께 표시합니다.

<img src="assets/readme/notion/ko/n05.webp" alt="Phrase Desk 화면 예시" width="640" />

**전체 원문과 번역 병기**에서는 병기 단위를 더 정할 수 있습니다.

- 문장마다 옆으로
- 문장마다 아래로
- 줄마다
- 문단마다
- 번역문 뒤에 원문을 통째로 분리

대사만 원문과 번역 병기는 원문에 있는 따옴표를 기준으로 합니다.<br />번역문에서는 굽은 큰따옴표를 직선 큰따옴표(`"`)로 표시하며 저장된 원문은 그대로 유지합니다.<br />원문과 번역을 최대한 정확하게 맞춰 표시합니다.<br />정확하게 맞추기 어렵다면 받은 번역을 정리해서 번역문으로 표시할 수 있습니다.

---

## 4. 메시지 번역하기

<img src="assets/readme/notion/ko/n06.webp" alt="Phrase Desk 화면 예시" width="640" />


**`🌐` 한 번 누르기**

해당 메시지를 번역합니다.<br />이미 번역되어 있다면 원문과 번역문을 전환합니다.

**`🌐` 길게 누르기**

저장된 번역을 사용하지 않고, 보존된 원문에서 처음부터 다시 번역합니다.<br />번역 중에 지구본을 다시 누르면 취소할 수 있습니다.<br />재번역에 실패하거나 취소해도 기존 번역은 유지됩니다.

번역 결과는 **그 메시지의 현재 스와이프**에 저장됩니다.<br />다른 응답으로 스와이프했다가 돌아오면 해당 응답에 저장된 번역이 다시 나타납니다.

원문을 수정하면 해당 응답의 기존 번역은 초기화됩니다.<br />재번역은 화면에 보이는 번역문이 아니라 보존된 원문을 기준으로 진행합니다.

#### 빠른 답장용 명령어

`/pd-translate-last`

현재 채팅의 마지막 메시지를 번역합니다.<br />이미 현재 엔진과 모드의 번역이 있다면 새로 재번역합니다.

`/pd-translate-all`

현재 화면에 불러와진 메시지를 순서대로 번역합니다.

`/pd-translate-all force=true`

저장된 번역을 사용하지 않고 현재 화면의 메시지를 전부 새로 번역합니다.

전체 번역은 **현재 화면에 불러와진 메시지**를 대상으로 합니다.<br />프롬프트에서 숨긴 메시지도 숨김 해제 후 번역을 볼 수 있도록 포함하지만, 아직 화면에 불러오지 않은 일반 과거 메시지는 포함되지 않습니다.

---

## 5. 뜻 블러와 주석으로 공부하기

<img src="assets/readme/notion/ko/n07.webp" alt="Phrase Desk 화면 예시" width="640" />

전체 원문과 번역 병기를 공부용으로 사용할 때 아래 기능을 선택할 수 있습니다.<br />고급 설정에서 켜고 끌 수 있습니다.


**뜻 블러**

번역문을 흐리게 가립니다.<br />누르면 뜻이 보이고, 다시 누르면 다시 가려집니다.

<img src="assets/readme/notion/ko/n08.webp" alt="Phrase Desk 화면 예시" width="640" />


**주석으로 보기**

본문에는 번호만 남기고 뜻은 아래 주석 목록에 모읍니다.<br />번호를 누르면 뜻이 팝업으로 열립니다.

<img src="assets/readme/notion/ko/n09.webp" alt="Phrase Desk 화면 예시" width="640" />

<img src="assets/readme/notion/ko/n10.webp" alt="주석 접은 모습" width="640" />

*주석 접은 모습*

<img src="assets/readme/notion/ko/n11.webp" alt="주석 펼친 모습" width="640" />

*주석 펼친 모습*

주석 번호에 마우스를 올리면 뜻을 미리 볼 수 있고, <br />아래 주석 목록은 접고 펼칠 수 있습니다.

블러와 주석을 함께 켜면 주석의 뜻도 가려집니다.

---

## 6. 입력창 번역과 교정

<img src="assets/readme/notion/ko/n12.webp" alt="Phrase Desk 화면 예시" width="640" />

입력창 옆 `🌐`은 메시지 옆 지구본과 별도로 작동합니다.


**한 번 누르기**

입력창의 원문을 현재 선택한 학습 언어로 번역합니다.

**다시 누르기**

입력창의 원문과 번역문을 전환합니다.

**길게 누르기**

현재 입력문을 처음부터 다시 번역합니다.

입력창 번역은 채팅 번역과 분리된 입력 번역 프롬프트를 사용하며, 선택한 학습 언어의 번역문을 반환합니다.<br />구글 간편 번역에는 프롬프트가 적용되지 않습니다.

#### 보내기 전 입력 교정

<img src="assets/readme/notion/ko/n13-v1648.svg" alt="고급 설정에서 입력 교정 켜기" width="640" />

고급 설정에서 이 기능을 켜면 학습 언어로 쓴 메시지를 보내기 전에 아래 내용을 보여 주는 창이 열립니다.

- 내가 쓴 원문
- 더 자연스럽게 다듬은 추천문
- 무엇을 고쳤는지 선택한 번역 및 설명 언어로 알려주는 짧은 해설

<img src="assets/readme/notion/ko/n14.webp" alt="Phrase Desk 화면 예시" width="640" />


**원문 그대로 보내기**

내가 쓴 문장을 수정하지 않고 보냅니다.

**추천문으로 보내기**

교정된 문장으로 바꿔 보냅니다.

**표현 저장**

추천문을 표현 노트에 넣습니다.<br />원문은 문맥, 교정 이유는 설명으로 남습니다.

**취소**

아무것도 보내지 않고 입력창으로 돌아갑니다.

짧은 인사, 슬래시 명령어, 학습 언어의 문자와 다른 문자가 많이 섞인 문장은 교정을 건너뛸 수 있습니다.<br />교정 결과를 노트에 저장할 때는 새 API 요청을 보내지 않습니다.

---

## 7. 번역 프롬프트 설정

연결 프로필로 번역할 때 적용할 규칙은 **고급 설정**을 펼쳐 입력 번역, 출력 번역, 현재 캐릭터 전용 프롬프트로 나누어 적을 수 있습니다.

<img src="assets/readme/notion/ko/n15-v1648.svg" alt="고급 설정과 추론 블록 번역, 캐시 삭제 및 디버그 로그" width="640" />

*고급 설정 화면*


**입력 번역 프롬프트**

내가 입력창에 작성한 글을 학습 언어로 번역할 때 적용하는 규칙입니다.<br />출력 번역 프롬프트와 독립적으로 관리합니다.

**출력 번역 프롬프트**

채팅 메시지를 선택한 번역 언어로 옮길 때 적용하는 공통 규칙입니다.<br />원하는 문체나 번역 규칙을 커스텀 프롬프트로 저장해 사용하면 됩니다.

**현재 캐릭터 전용 프롬프트**

현재 캐릭터에게만 필요한 이름, 성별, 호칭, 말투, 고유명사 규칙을 적습니다.<br />
입력과 출력 번역에 모두 적용되며 참고 자료의 용어와 충돌하면 이 규칙을 우선합니다.<br />원작이 있는 경우 원작의 맛을 살리라는 프롬프트를 넣어도 좋습니다.

세 프롬프트는 **연결 프로필 번역에만** 적용됩니다.<br />구글 간편 번역에서는 사용하지 않습니다.


**입력 및 출력 프롬프트 관리**

- 입력과 출력에는 각각 읽기 전용 기본 프롬프트 하나와 독립된 커스텀 목록이 있습니다.<br />기본 프롬프트를 바꾸고 싶다면 새 프롬프트로 저장해 이름을 붙인 후 수정하세요.
- 드롭다운에서 고르거나 내용을 편집한 것만으로는 실제 번역에 반영되지 않습니다.<br />디스켓 저장 버튼을 눌러 선택한 프롬프트와 내용을 저장하세요.
- 커스텀 프롬프트는 이름을 바꾸거나 삭제할 수 있고, JSON으로 내보내거나 가져올 수 있습니다.<br />입력과 출력 JSON 형식은 서로 구분됩니다.
- 세 프롬프트의 크게 보기 아이콘을 누르면 SillyTavern 기본 팝업에서 더 넓게 편집할 수 있습니다.<br />크게 보기에서도 저장 방법은 같습니다.

입력과 출력은 마지막으로 저장한 선택을 각각 기억합니다.<br />프롬프트를 바꿔도 기존 번역은 지워지지 않습니다.<br />새 규칙으로 다시 번역하고 싶다면 메시지 옆 `🌐`을 길게 누르세요.

현재 캐릭터 전용 프롬프트는 **자동 저장**되며, 채팅방별이 아니라 **캐릭터 이름별**로 저장됩니다.

이름이 완전히 같은 캐릭터 카드를 여러 장 사용하면 같은 전용 프롬프트를 공유합니다.<br />캐릭터 이름을 바꾸면 새 이름의 프롬프트 칸은 비어 보일 수 있습니다.

---


**이제 본격적으로 공부해 볼까요?**

RP에서 마음에 드는 표현을 모아 나만의 표현 노트를 만들어 보세요!<br />저장한 표현으로 쪽지 시험을 보거나 AI 답변 연습을 할 수 있습니다.

## 8. 표현 저장과 표현 노트

<img src="assets/readme/notion/ko/n16-v1648.svg" alt="선택한 원문 아래에 오른쪽을 맞춘 Aa 버튼" width="640" />

채팅에서 원문 표현을 드래그하면 선택한 마지막 줄 아래에 작은 테마색 `Aa`가 나타납니다. 공간이 허용되는 범위에서 선택 영역과 버튼의 오른쪽 끝을 맞춥니다.<br />Aa를 누르면 시스템 선택 메뉴를 닫고 표현 작업 메뉴를 엽니다.<br />여기서 **표현 저장**과 **표현 알아보기**를 고를 수 있습니다.

표현 저장은 모델 API를 호출하지 않습니다.

표현 알아보기는 연결 프로필의 AI에 한 번 요청해 문맥에 맞는 뜻, 뉘앙스, 문법을 설명받습니다.<br />해설을 확인한 뒤 저장할 내용을 수정할 수 있고, 저장할 때 추가 모델 요청은 없습니다.

입력창 옆 `Aa`를 짧게 누르면 현재 화면에 불러온 번역 메시지를 원문으로 잠시 볼 수 있습니다.<br />
다시 누르면 추가 API 요청 없이 이전 번역 표시가 복원됩니다.

원문과 번역문의 문장 대응 정보가 정확히 일치하면 읽던 문장 근처를 유지합니다.<br />
그렇지 않으면 문단 또는 메시지 내 위치를 기준으로 복원합니다.

입력창 `Aa`를 길게 누르면 빠른 메뉴가 열립니다.


**빠른 메뉴**

<img src="assets/readme/notion/ko/n17-v1648.svg" alt="입력창 Aa를 길게 눌러 여는 빠른 메뉴" width="640" />

- Phrase Desk 열기
- 표현 저장
- 반복 표현 찾기
- 쪽지 시험
- AI 답변 연습
- 이전 학습지

#### 표현을 저장하는 경로


**드래그 후 저장**

선택한 표현과 현재 문맥을 함께 넣습니다.

**어휘 직접 추가**

직접 작성한 표현, 뜻, 문맥, 태그, 메모를 넣습니다.

**입력 교정에서 저장**

추천문, 원문 문맥, 교정 설명을 넣습니다.

**반복 표현 찾기에서 저장**

선택한 후보와 AI가 정리한 학습 정보를 넣습니다.

#### 표현 노트

<img src="assets/readme/notion/ko/n18.webp" alt="표현 노트" width="640" />

*표현 노트*

<img src="assets/readme/notion/ko/note-card-detail.webp" alt="표현 카드와 검색 메뉴 확대 보기" width="640" />

*표현 카드와 검색 메뉴 확대 보기*

저장한 카드에는 **표현, 뜻, 문맥, 문맥 번역, 태그, 메모, 출처 캐릭터**를 기록할 수 있습니다.<br />즐겨찾기, 검색, 수정, 복사와 삭제도 가능합니다.

검색창 옆 삼선 버튼을 누르면 목록을 밀지 않고 바로 아래에 메뉴가 열립니다.<br />어휘 직접 추가, AI 어휘 교정, 반복 표현 찾기, 쪽지 시험, AI 답변 연습, 이전 학습지를 열 수 있습니다.

넓은 화면에서는 왼쪽의 표현 상태를 누르고, 좁은 화면에서는 검색창 아래에서 상태나 즐겨찾기를 고릅니다.<br />언어도 함께 고를 수 있고, 한 페이지에는 최대 50개가 표시됩니다.<br />검색과 개수 표시는 전체 노트를 기준으로 동작합니다.

카드의 **문맥 보기**를 눌러 하나씩 확인하거나 <br />**문맥 모두 펼치기**로 현재 페이지의 문맥을 한꺼번에 볼 수 있습니다.<br />다시 누르면 모두 접힙니다.

문맥 보기와 더 알아보기는 접혀 있을 때 한 줄로 배치됩니다.<br />좁은 화면에서는 사용 가능한 높이를 활용하며, 저장된 뜻이나 상세 내용을 생략하지 않습니다.<br />오른쪽 위 달력 옆 슬라이더 모양 설정 버튼에서는 앱 글씨 크기(11~18px), 수집할 표현 수준, 쪽지 시험 난이도와 문제 수를 정합니다.


**○ 새 표현**

아직 학습 상태를 바꾸지 않은 표현입니다.

**◐ 외우는 중**

현재 익히고 있는 표현입니다.

**◆ 어려움**

따로 표시해 다시 볼 표현입니다.

**● 외움**

학습을 마친 표현입니다.

설명, 다른 표현, 문법, 단어는 각 카드의 **더 알아보기** 안에 접혀 표시됩니다.

표현의 언어와 뜻 및 설명에 쓰는 언어는 카드에 저장되지만 목록에는 반복 표시하지 않습니다.<br />저장 및 수정 창에서 확인하고 변경할 수 있으며, 노트의 언어 필터도 그대로 사용할 수 있습니다.<br />언어 정보만 수정해도 내용이 자동으로 번역되지는 않습니다.<br />시험, AI 답변 연습, AI 어휘 교정은 현재 선택한 학습 언어와 번역 언어의 조합에 맞는 카드를 대상으로 합니다.

---

## 9. AI 어휘 교정과 반복 표현 찾기

<img src="assets/readme/notion/ko/n19.webp" alt="Phrase Desk 화면 예시" width="640" />

<img src="assets/readme/notion/ko/n20.webp" alt="Phrase Desk 화면 예시" width="640" />


**AI 어휘 교정**

한 번에 최대 20개의 카드를 살펴보고 비어 있는 **뜻, 태그, 문맥 번역, 설명, 다른 표현, 문법, 단어**만 채웁니다.<br /><br />이미 적힌 내용과 사용자가 작성한 메모는 덮어쓰지 않습니다.<br />채울 빈칸이 없으면 API 요청을 보내지 않습니다.

**반복 표현 찾기**

현재 채팅에서 최근 캐릭터 메시지 10개를 살펴보고, 선택한 학습 언어로 저장할 만한 표현을 최대 10개 찾습니다.<br /><br />난이도는 초보, 쉬움, 기본, 어려움, 고수로 조절합니다.<br />후보가 나오면 필요한 행만 골라 노트에 저장합니다.

반복 표현 찾기는 드래그한 한 문장을 분석하는 기능이 아닙니다.<br />최근 캐릭터 발화에서 반복되는 표현 습관과 문법, 숙어 덩어리를 찾습니다.

---

## 10. 쪽지 시험과 AI 답변 연습

<img src="assets/readme/notion/ko/n21.webp" alt="Phrase Desk 화면 예시" width="640" />

#### 쪽지 시험

<img src="assets/readme/notion/ko/n22.webp" alt="Phrase Desk 화면 예시" width="640" />

난이도와 문제 수를 정해 저장한 표현으로 시험을 만듭니다.<br />문제 수는 5, 10, 15, 20, 30개 중에서 고르며, 저장한 표현 수보다 많이 출제되지는 않습니다.


**초보**

저장한 표현의 뜻을 2개 중에서 고릅니다.

**쉬움**

표현과 뜻을 양방향 3지선다로 풉니다.

**기본**

뜻 이해, 표현 회상, 저장한 문맥의 빈칸을 4지선다로 풉니다.

**어려움**

저장 문맥 빈칸 4지선다와 3~6단어 표현 순서 문제를 풉니다.<br />순서 문제에는 뜻 힌트가 있습니다.

**고수**

저장 문맥의 빈칸에 맞는 4~8단어 표현 순서를 맞춥니다.<br />뜻 힌트는 표시하지 않습니다.

시험은 모델 API 없이 저장한 표현으로 생성하고 채점합니다.<br />선택한 난이도에 따라 선택지 개수와 문제 형식이 달라집니다.<br />필요한 표현이나 문맥이 부족하면 불완전한 문제를 억지로 만들지 않고 부족한 조건을 안내합니다.

#### AI 답변 연습

<img src="assets/readme/notion/ko/n23.webp" alt="Phrase Desk 화면 예시" width="640" />

1. 저장한 표현 중 목표 표현을 하나 고릅니다.
2. 현재 캐릭터가 선택한 학습 언어로 목표 표현을 답변에 직접 써 볼 수 있는 질문을 만듭니다.
3. 목표 표현을 넣어 한두 문장으로 답합니다.
4. AI가 표현을 사용했는지, 문법과 문장이 자연스러운지 확인합니다.
5. 표현을 빼먹거나 문장이 어색하면 같은 질문에 다시 답할 수 있습니다.

**이전 학습지**에서는 시험 기록, 오답노트, 답변 연습 기록을 확인합니다.<br />오답만 다시 출제하거나 필요한 기록만 개별 삭제할 수 있습니다.

---

## 11. 학습 달력

얼마나 꾸준히 공부했는지 학습 달력에서 확인할 수 있습니다.<br />표현 노트 상단의 달력 버튼을 눌러 보세요.

<img src="assets/readme/notion/ko/n24.webp" alt="예시 캡처일 뿐 저는 실제로 더 꾸준히 공부하고 있습니다..." width="640" />

*예시 캡처일 뿐 저는 실제로 더 꾸준히 공부하고 있습니다...*

---

## API가 사용되는 순간


**모델 API를 사용하는 기능**

- 연결 프로필로 메시지와 입력창 번역
- 연결 프로필로 추론 블록 번역 (기능을 켰고 새 번역이 필요한 경우)
- 보내기 전 입력 교정
- 표현 알아보기(선택한 표현당 한 번, 저장 시 추가 요청 없음)
- AI 어휘 교정
- 반복 표현 찾기의 후보 생성(한 번)
- AI 답변 연습의 질문 생성과 답변 교정

**모델 API를 사용하지 않는 기능**

- 구글 간편 번역
- Aa로 저장된 원문과 번역문 전환
- 직접 표현 저장
- 교정 결과 저장
- 쪽지 시험 제출, 풀이와 채점

---

## 저장과 백업


**메시지 번역**

각 채팅 메시지의 현재 스와이프에 저장됩니다.<br />
추론 블록 번역은 본문 번역과 별도로 저장됩니다.<br />
기간이 지나도 자동으로 삭제되지 않습니다.<br />
채팅이 사라지면 번역도 함께 사라집니다.

**입력, 출력, 캐릭터별 프롬프트**

Phrase Desk 확장 설정에 저장됩니다.<br />입력과 출력은 각각 여러 커스텀 프롬프트와 마지막 저장 선택을 유지하고, 현재 캐릭터 전용 프롬프트는 이름별로 자동 저장됩니다.

**표현 노트, 시험, 연습 기록**

같은 서버에 같은 사용자로 접속하면 공용으로 사용할 수 있습니다.<br />캐릭터를 바꿔도 같은 노트를 봅니다.<br />학습 데이터는 서버 사용자별 `files/phrase-desk-learning-v1.json`에 따로 저장합니다.<br />기존 학습 데이터는 백업과 검증 후 이전됩니다.<br />표현 노트를 처음 열거나 저장된 표현이 필요한 학습 기능을 처음 사용할 때 학습 파일을 불러옵니다.<br />PC와 모바일에서도 같은 사용자로 접속하면 사용할 수 있고, 다른 기기에서 수정한 내용은 새로고침 후 불러옵니다.<br />동시 수정은 자동 병합하지 않으며 저장 충돌을 확인합니다.

**디버그 로그**

고급 설정 맨 아래에 있는 **디버그 로그** 버튼을 눌러주세요.

설정창 안에서 펼쳐지지 않고 실리태번의 별도 팝업으로 열립니다.

일반, 경고, 오류 중 필요한 기록을 골라 보세요.<br />
새로고침으로 최신 기록을 확인하고, 로그 복사로 전체 기록을 공유할 수 있습니다.

최대 200건만 페이지 메모리에 남으며 새로고침하면 사라집니다.<br />
대화 원문, 프롬프트, API 키는 기록하지 않습니다.


Phrase Desk는 브라우저 로컬 저장소나 IndexedDB에 별도의 번역 사본을 만들지 않습니다.<br />학습 데이터의 서버 파일은 번역 캐시와 별개입니다.<br />여러 기기에서 동시에 수정하는 것은 피하세요.<br />SillyTavern 파일 API에는 기기 간 원자적 조건부 저장 기능이 없습니다.<br />브라우저 저장소를 사용할 수 있으면 브라우저별 복구용 `phrase-desk-learning-recovery-&lt;browser-id&gt;.json`을 서버에 보관하므로 저장이 덮어써졌을 때 노트 가져오기로 복구할 수 있습니다.

#### 백업과 삭제

- **노트 내보내기:** 표현 노트와 시험 및 연습 기록을 JSON으로 저장합니다.
- **노트 가져오기:** 내보낸 학습 자료를 다시 불러옵니다.
- **이 채팅방 번역 캐시 삭제** (고급 설정): 현재 채팅의 모든 응답 스와이프에 저장된 본문과 추론 블록 번역을 삭제합니다.
- **Phrase Desk 초기화:** 표현 노트, 시험, 오답, 연습 기록과 학습 달력을 삭제합니다.<br />번역 설정, 프롬프트, 메시지 번역은 유지됩니다.

**노트 내보내기 파일에는 번역 설정, 번역 프롬프트, 메시지 번역 캐시가 들어가지 않습니다.**<br />학습 자료만 백업합니다.

---

<details>
<summary>문제가 생기면 확인할 것</summary>

- 번역 결과가 마음에 들지 않으면 메시지나 입력창의 `🌐`을 길게 눌러 원문부터 다시 번역합니다.
- 입력, 출력, 캐릭터 프롬프트가 적용되지 않는다면 번역 엔진이 **연결 프로필**인지, 입력 및 출력 프롬프트의 선택과 내용을 디스켓으로 저장했는지 확인하세요.<br />구글 간편 번역은 프롬프트를 사용하지 않습니다.
- 연결 프로필 번역이 시작되지 않으면 선택했던 프로필이 아직 존재하는지 확인합니다.
- 고급 설정의 **디버그 로그**에서 최근 번역 엔진, 처리 시간, 텍스트 길이와 실패 여부를 확인하고 복사할 수 있습니다.<br />로그에는 번역 원문이나 번역문 자체를 남기지 않습니다.

</details>

---

Copyright © 2026 AmbasaS2<br />Licensed under the GNU Affero General Public License v3.0. See [LICENSE](LICENSE).
