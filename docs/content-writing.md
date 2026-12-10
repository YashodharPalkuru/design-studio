# Writing for Monodot: labels, errors, empty states (English and हिंदी)

Short, plain, specific. Say what happened and what to do next. References: GOV.UK Design System (error messages, question pages), Material 3 writing, Atlassian content design, and the Government of India's guidance to use plain Hindi (सरल हिंदी) over Sanskritised terms.

## Rules (both languages)

1. **Sentence case** for every label, button and heading: "Add payment", not "Add Payment". (Buttons look uppercase in English because of CSS; write them in sentence case. Hindi is never uppercased.)
2. **Verbs on buttons.** Name the result: "Pay ₹1,500", "Save draft". Never "OK", "Submit", "Yes".
3. **One idea per sentence.** Under 15 words. No "please", no "successfully", no exclamation marks.
4. **Errors say how to fix it**, not what the user did wrong. No "invalid", "illegal", "failed to".
5. **Same words everywhere.** If the button says "Archive", the toast says "Archived", not "Moved".
6. **Numbers and dates the Indian way:** ₹1,50,000, 10 Dec 2026, DD/MM/YYYY, IST. Use `formatINR`, `formatDate`.
7. **Hindi:** use the words people speak. Keep common English words in Devanagari when Hindi speakers use them (मोबाइल नंबर, ऐप, लॉग इन, OTP). Use Western digits (0-9). Polite आप form; verbs as requests (लिखें, चुनें), not commands (लिखो).

## Labels

| Element | English | हिंदी | Note |
|---|---|---|---|
| Field label | Mobile number | मोबाइल नंबर | Noun, no colon |
| Optional | Email (optional) | ईमेल (वैकल्पिक) | Mark optional fields, not required ones |
| Hint | We send the receipt here | रसीद यहाँ भेजी जाएगी | Why we ask, or the format |
| Date format | DD/MM/YYYY | दिन/महीना/साल | Shown as a hint |
| Primary button | Pay ₹1,500 | ₹1,500 भुगतान करें | Verb + object |
| Secondary | Cancel | रद्द करें | |
| Destructive | Delete invoice | इनवॉइस हटाएँ | Name the thing |
| Search | Search invoices | इनवॉइस खोजें | Placeholder is not a label |
| Command palette | Type a command or search | कमांड लिखें या खोजें | |

## Error messages

Pattern: **what to do** + the rule. Show it next to the field and in the error summary (same words).

| Situation | Don't | English | हिंदी |
|---|---|---|---|
| Empty | Field is required | Enter your name | अपना नाम लिखें |
| Wrong format | Invalid phone | Enter a 10-digit mobile number, like 98765 43210 | 10 अंकों का मोबाइल नंबर लिखें, जैसे 98765 43210 |
| Out of range | Amount exceeds limit | Amount must be ₹2,00,000 or less | रक़म ₹2,00,000 या उससे कम होनी चाहिए |
| Not a date | Invalid date | Enter a real date, like 31/03/2027 | सही तारीख़ लिखें, जैसे 31/03/2027 |
| Date order | Invalid range | End date must be on or after the start date | आख़िरी तारीख़ शुरू की तारीख़ से पहले नहीं हो सकती |
| Server/network | Error 500 | Could not save. Check your connection and try again | सेव नहीं हो सका। इंटरनेट देखें और फिर कोशिश करें |
| Summary title | Errors found | There is a problem | कुछ ठीक करना है |

## Empty states

Pattern: **title** (what is empty) + **body** (why, or what appears here) + **one action**.

| Case | Title | Body | Action |
|---|---|---|---|
| First use | No invoices yet / अभी कोई इनवॉइस नहीं | Invoices you create appear here / आपके बनाए इनवॉइस यहाँ दिखेंगे | Create invoice / इनवॉइस बनाएँ |
| No results | No matching rows / कोई मिलता-जुलता नतीजा नहीं | Try fewer words or clear the filters / कम शब्द लिखें या फ़िल्टर हटाएँ | Clear filters / फ़िल्टर हटाएँ |
| Error | Could not load invoices / इनवॉइस लोड नहीं हो सके | Check your connection / इंटरनेट देखें | Try again / फिर कोशिश करें |
| All done | You're all caught up / सब देख लिया | — | — |

## Toasts and snackbars

Past tense, 1 line, the object first: "Invoice archived" / "इनवॉइस आर्काइव हुआ". Action is one verb: "Undo" / "वापस लें". Errors that need action go in an `Alert` or the form, not a toast that disappears.

## Component defaults

Monodot ships English strings with props to replace them (`emptyText`, `summaryTitle`, `searchLabel`, ...). Date components have built-in Hindi (`locale="hi"`). Set `lang="hi"` on the page or region so screen readers use a Hindi voice.
