# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Primary (confirmed):** the author and their colleagues — UMFT medical students/candidates studying anatomy and physiology from multiple-choice question banks ("grile").
- **Future (confirmed intent):** other people preparing for medical school admission. The product must be able to grow to strangers without looking like a private tool.
- Device mix: not confirmed. *Inferred:* both phone (short sessions) and laptop (long sessions, answer-sheet mode); design for both.

## Product Purpose
Practice tests built from the official question bank, by chapter and question range, with immediate or end-of-test feedback, an exam-style answer sheet, pause/resume, personal "trap" questions, comments on mistakes, and statistics over time. Success = the student knows exactly which questions they still get wrong and drills them until they don't.

## Positioning
Built by a student for the exact UMFT question bank, with the scoring rule the exam uses (any wrong pick = 0, partial credit otherwise) and an answer-sheet mode that mirrors the real exam form.

## Operating Context
- Question banks per chapter in `date/cap*.js` (Romanian text, 5 options A–E, single or multiple correct, some with images in `img/`).
- Modes: immediate feedback, result at end, answer sheet (questions left, bubbles right).
- Data lives in localStorage; optional Google sign-in syncs to Firebase. JSON export/import backup. Answer sheet export as PNG.

## Capabilities and Constraints
- Static HTML/CSS/vanilla JS, no build step; several scripts patch each other's functions (app.js → foaie.js → cloud.js → pauza.js → capcane.js). Element ids are the contract between them.
- Language: Romanian, with diacritics.
- Undecided: name/brand for a public version, hosting, account model for strangers.

## Brand Commitments
Working title "Teste grilă". Tone is informal and friendly; the owner confirmed (2026-12-10) keeping the playful line "Nicio greșeală. Ești boss de boss!" on a perfect result.

## Evidence on Hand
- 620 questions across 3 chapters (220/200/200). No testimonials, user counts or results — do not fabricate any.

## Product Principles
1. The question is the hero: reading and answering must be effortless and calm.
2. Mistakes are the most valuable data — make them easy to find, review and re-drill.
3. Mirror the real exam where it matters (scoring, answer sheet).
4. Ready to be shown to strangers: credible, clear, no inside jokes required to understand it.
