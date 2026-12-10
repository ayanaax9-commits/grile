---
name: Teste grilă
description: A quiet, near-monochrome practice tool for the UMFT multiple-choice question bank, where the question is the only loud thing on screen.
colors:
  bg: "#fafafa"
  surface: "#ffffff"
  sunken: "#f4f4f5"
  line: "#e4e4e7"
  line-strong: "#d4d4d8"
  text: "#0a0a0b"
  text-2: "#52525b"
  text-3: "#71717a"
  accent: "#4338ca"
  accent-hover: "#3730a3"
  on-accent: "#ffffff"
  ok: "#15803d"
  ok-bg: "#effaf2"
  ok-line: "#86d19c"
  bad: "#b91c1c"
  bad-bg: "#fdf1f1"
  bad-line: "#f0a3a3"
  part: "#a35200"
  part-bg: "#fdf6ea"
  star: "#c98a00"
typography:
  display:
    fontFamily: "Manrope, system-ui, Segoe UI, sans-serif"
    fontSize: "2.5rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
    fontFeature: "\"tnum\" 1"
  headline:
    fontFamily: "Manrope, system-ui, Segoe UI, sans-serif"
    fontSize: "1.375rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "-0.015em"
    fontFeature: "\"tnum\" 1"
  title:
    fontFamily: "Manrope, system-ui, Segoe UI, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 700
    lineHeight: 1.35
    letterSpacing: "-0.01em"
    fontFeature: "\"tnum\" 1"
  body:
    fontFamily: "Manrope, system-ui, Segoe UI, sans-serif"
    fontSize: "1rem"
    fontWeight: 500
    lineHeight: 1.55
    fontFeature: "\"tnum\" 1"
  label:
    fontFamily: "Manrope, system-ui, Segoe UI, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.4
    fontFeature: "\"tnum\" 1"
rounded:
  s: "8px"
  m: "12px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  block: "40px"
  page: "48px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.on-accent}"
    typography: "{typography.body}"
    rounded: "{rounded.s}"
    padding: "12px 22px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
    textColor: "{colors.on-accent}"
  button-primary-disabled:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.text-3}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: "9px 16px"
    height: "40px"
  button-ghost:
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: "9px 16px"
    height: "40px"
  button-danger:
    textColor: "{colors.bad}"
    rounded: "{rounded.s}"
    padding: "9px 16px"
    height: "40px"
  button-danger-hover:
    backgroundColor: "{colors.bad-bg}"
    textColor: "{colors.bad}"
  answer-option:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.m}"
    padding: "14px 16px"
    height: "56px"
  answer-option-selected:
    backgroundColor: "{colors.sunken}"
    textColor: "{colors.text}"
  answer-option-correct:
    backgroundColor: "{colors.ok-bg}"
    textColor: "{colors.text}"
  answer-option-wrong:
    backgroundColor: "{colors.bad-bg}"
    textColor: "{colors.text}"
  input-number:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: "0 12px"
    height: "44px"
  pick-row:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    padding: "16px 18px"
  pick-row-checked:
    backgroundColor: "{colors.sunken}"
  mode-choice:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: "14px 16px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: "18px 20px"
  progress-bar:
    backgroundColor: "{colors.accent}"
    height: "4px"
---

# Design System: Teste grilă

## Overview

**Creative North Star: "The Quiet Exam Room"**

A near-monochrome study surface built from one fine zinc scale, near-white to near-black, where the question text and its lettered answers are the only things with weight. Everything around them (chapter rows, fields, mode choices, history) sits on hairline borders and flat surfaces, so the eye lands on the question and stays there. The system grew from the monochrome product-marketing canon (catalog world `digital-design-canon-monochrome-product-marketing`) and was rebuilt here as its own world: the claim-and-proof restraint of that canon became a single rule, that colour has to earn its place.

Colour therefore has exactly two jobs. A deep indigo (lavender in dark mode) marks the one action that matters on a screen, the progress through a test, and keyboard focus. Green, red and amber appear only as answer verdicts. Selection, active tabs, checked switches and chosen options are all expressed in ink, never in the accent. Density is calm and single-column (720px), with generous 40px gaps between blocks, and the whole interface speaks in sentence case Romanian with tabular numerals.

The visual stance rejects the default quiz-app look: coloured cards, blue buttons everywhere, badges and decorative chrome.

**Key Characteristics:**
- One zinc neutral scale plus one reserved accent; verdict colours only after an answer.
- Manrope at two working weights (500 and 700), sentence case, tabular numerals everywhere.
- Hairline 1px borders, 8px and 12px radii, flat surfaces; translucent blur only on the sticky top and action bars.
- Large lettered answer options (A–E) as the signature interaction.
- Light and dark themes follow `prefers-color-scheme`, same roles, retuned values.

## Colors

A cool zinc grayscale carries the interface; one indigo voice and three verdict hues are held in reserve.

### Primary
- **Exam Indigo** (accent; dark theme: Soft Lavender #a5a1ff): the filled primary button ("Începe testul", "Următoarea", "Predă foaia", "Test nou"), the progress bar fill, the 2px focus outline and the focus ring on fields. Nothing else.
- **Deep Indigo** (accent-hover; dark #c1beff): hover state of the primary button only.
- **On Indigo** (on-accent; dark #0c0c0e): label colour on the filled primary button.

### Neutral
- **Paper** (bg; dark #0c0c0e): page background; also the inner background of textareas and the stats answer-sheet panel.
- **Sheet White** (surface; dark #151518): cards, chapter list, mode choices, buttons, inputs, and the translucent top/action bars (mixed at 88–92%).
- **Sunken Zinc** (sunken; dark #1c1c20): hover and checked state of list rows, selected option fill, letter badges, disabled primary.
- **Hairline** (line; dark #26262b): container borders, row dividers, progress track.
- **Firm Hairline** (line-strong; dark #36363d): interactive borders (buttons, options, inputs, mode choices), unchecked switch track.
- **Ink** (text; dark #f4f4f5): all primary text, and the selection colour: active tab underline, checked switch, checked checkbox/radio (`accent-color`), selected option border and letter badge, selected answer-sheet bubble.
- **Graphite** (text-2; dark #b4b4bc): lead paragraphs, field labels, mode descriptions, summaries.
- **Pewter** (text-3; dark #8c8c96): meta text, counts, inactive tabs, hover border on interactive controls, placeholders.

### Verdict colours
- **Correct Green** (ok / ok-bg / ok-line; dark #6fd98f / #102419 / #2c6b40): correct options, correct feedback panel, "missed but correct" dashed outline.
- **Wrong Red** (bad / bad-bg / bad-line; dark #ff8c8c / #2a1214 / #7a2e31): wrong picks, wrong feedback, error text, and the destructive "Șterge" button.
- **Partial Amber** (part / part-bg; dark #f0b35a / #2a1e0d): partial-credit feedback and the "½" score mark.
- **Trap Gold** (star; dark #f2c14e): the trap-question star when marked or hovered. It is a personal marker, not a verdict, and lives only on that one icon.

### Named Rules
**The One Voice Rule.** The accent appears on the primary action, the progress bar and focus, and nowhere else. At most one filled indigo button per screen.

**The Ink Selects Rule.** Every "chosen" state (selected answer, checked row, active tab, on switch, filled bubble) is drawn in Ink, never in the accent. Selection is not a call to action.

**The Verdicts Wait Rule.** Green, red and amber appear only after an answer is judged (feedback, option states, scores, mistakes). They are never decoration or category colour.

## Typography

**Display Font:** Manrope (with system-ui, Segoe UI, sans-serif)
**Body Font:** Manrope (same stack)

**Character:** A single geometric-humanist sans, self-hosted (latin and latin-ext subsets for Romanian diacritics), used at two weights. Hierarchy comes from size and the 500/700 step, not from extra families or case changes.

### Hierarchy
- **Display** (700, 2.5rem, 1.15; 1.75rem under 640px): page titles ("Test nou", "Statistici") and the result score (2.5rem, -0.03em; 2rem on phones).
- **Headline** (700, 1.375rem, 1.4; 1.5rem at ≥900px, 1.1875rem under 640px): the question text. The loudest thing on a test screen by design.
- **Title** (700, 1.0625rem, 1.35): section headings, brand mark, feedback line, available-count line. Sub-headings step down to 0.9375rem/700.
- **Body** (500, 1rem, 1.55): answer options, chapter names, running text. Lead paragraphs use 1.0625rem in Graphite, max 60ch. Controls use 0.9375rem.
- **Label** (500, 0.8125rem): field labels and mode descriptions; meta and hints run at 0.875rem in Pewter.

### Named Rules
**The Two Weights Rule.** Only 500 and 700. No light weights, no 800 display, no italics except the "missed" letter mark in answer sheets.

**The Sentence Case Rule.** All labels, buttons and headings are sentence case. No uppercase, no letter-spaced labels, no eyebrows above headings.

**The Counting Rule.** Tabular numerals (`tnum`) are set on the body, so scores, counts and question numbers align in columns.

## Layout

A single centred column (`--col`, 720px) with 24px side padding (16px on phones), 48px top padding (28px on phones) and ~140px bottom padding to clear the fixed action bar. Blocks are separated by 40px, with 12px from a section heading to its content. The answer-sheet mode widens the column to 1160px and splits into a fluid question list and a 340px sticky sidebar of bubbles (32px gap), collapsing to one column under 860px.

The top bar is a sticky 60px strip, content max 1120px: brand left, text tabs centre-left, account right. Under 640px the tabs wrap to a second 44px row spanning the full width. A fixed bottom action bar holds the live count and the primary action; on phones the primary button stretches to fill it.

Spacing rhythm is 4 / 8 / 12 / 16 / 24 / 40 / 48px. Gaps between sibling controls are 8px; internal padding of rows and cards runs 14–20px.

## Elevation & Depth

Flat. Depth is expressed by tonal steps (Paper → Sheet White → Sunken Zinc) and hairline borders, not by shadows. The two sticky bars are the only layered surfaces: translucent surface colour with a 10px backdrop blur and a 1px hairline edge. Focus and the answer-sheet "locate" flash use a soft accent halo ring, which is a state signal, not elevation.

### Shadow Vocabulary
- **Focus halo** (`box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 22%, transparent)`): focused number inputs and textareas, alongside an accent border.
- **Selected inset** (`box-shadow: inset 0 0 0 1px var(--text)`): doubles the 1px border to 2px on a selected option or mode choice without shifting layout.
- **Switch knob** (`box-shadow: 0 1px 2px rgba(0,0,0,.25)`): the toggle thumb only.

### Named Rules
**The Flat-By-Default Rule.** No drop shadows on cards, options or buttons. If something needs to stand apart, give it a tonal step or a border, not a shadow.

## Shapes

Gently rounded and consistent. Controls (buttons, inputs, letter badges, textareas, the stats answer-sheet panel) use 8px (`rounded.s`); containers and large touch targets (cards, answer options, chapter list, mode choices, feedback panel, question images) use 12px (`rounded.m`). Switches are full pills; answer-sheet bubbles are circles. Borders are always 1px solid, except the dashed green outline that marks a correct answer the student missed. Grouped rows (chapter list, option toggles) share one rounded container divided by hairlines rather than separate boxes. Mistake lists in results drop the card shell entirely and become hairline-divided rows.

## Components

### Buttons
Restrained and tactile; only one is ever filled with colour.
- **Shape:** gently rounded (8px), 1px border, min height 40px (34px small).
- **Primary:** Exam Indigo fill, On Indigo text, 48px tall, 12px 22px padding, 1rem/500. Disabled turns Sunken Zinc with Pewter text.
- **Secondary (default):** Sheet White with Firm Hairline border and Ink text; hover darkens the border to Pewter.
- **Ghost:** transparent background, same border.
- **Danger:** transparent with Wrong Red text; hover adds a red border and pale red fill.
- **Press:** every enabled button scales to 0.98 on press; colour transitions run 150ms.

### Answer options (signature)
- Full-width buttons, 12px radius, min 56px tall, a 32px lettered badge (A–E, generated by CSS counter) in Sunken Zinc on the left, text at 1rem/500.
- **Selected:** Ink border doubled by an inset ring, Sunken Zinc fill, badge inverts to Ink with surface-coloured letter.
- **Correct / Wrong:** pale verdict fill with tinted border, badge filled in the verdict colour.
- **Missed:** dashed Correct Green border and dashed badge, no fill.
- In cards and the stats list options compress to 0.9375rem and 44–48px.

### Chapter picker rows
One rounded container, rows divided by hairlines: checkbox (Ink accent-color), chapter name (500), question count right in Pewter. Hover and checked rows turn Sunken Zinc.

### Mode choice (segmented cards)
Three equal 12px-radius cards with a bold title and a Graphite description; the native radio is hidden. Checked shows an Ink 2px border; keyboard focus shows the accent outline. Stacks to one column on phones.

### Inputs / Fields
- **Style:** 44px tall, 8px radius, Firm Hairline border, Sheet White fill, 1.0625rem/500 value, label above at 0.8125rem Graphite.
- **Focus:** border turns accent with the 3px focus halo.
- **Switches:** 40×24 pill, Firm Hairline track, Ink when on, 200ms eased knob travel.

### Cards / Containers
- **Corner Style:** 12px.
- **Background:** Sheet White on Paper.
- **Shadow Strategy:** none (see Elevation).
- **Border:** 1px Hairline.
- **Internal Padding:** 18px 20px. Expandable cards use a rotating chevron drawn from two borders.

### Navigation
Text tabs in the top bar at 0.9375rem/500, Pewter at rest, Ink on hover and when active; the active tab carries a 2px Ink underline sitting on the bar's hairline. No pills, no backgrounds.

### Progress
A 4px Hairline track with a rounded accent fill animating its width over 400ms on the house ease (`cubic-bezier(.16, 1, .3, 1)`).

### Answer sheet
Mirrors the paper exam: question cards on the left with options listed as hairline rows; a sticky sidebar holds numbered rows of 24px circular bubbles in CSS columns. A filled bubble is Ink. Jumping to a question flashes its card with the accent halo.

## Do's and Don'ts

### Do:
- **Do** keep the accent to the primary action, progress and focus: one filled indigo button per screen.
- **Do** draw every selected or checked state in Ink (`var(--text)`), with the inset ring for 2px weight.
- **Do** reserve green, red and amber for judged answers and destructive actions.
- **Do** use Manrope at 500 and 700 only, in sentence case, with tabular numerals.
- **Do** build containers from 1px hairlines, 8px/12px radii and tonal steps; group related rows inside one container.
- **Do** keep content in the 720px column; widen only for the answer-sheet layout.
- **Do** provide both themes through the same tokens; never hard-code a light-only colour in UI.

### Don't:
- **Don't** use coloured cards, category colours, badges or blue buttons scattered across a screen.
- **Don't** add drop shadows to cards, options or buttons; the sticky bars are the only layered surfaces.
- **Don't** use uppercase labels, letter-spaced eyebrows or kickers above headings.
- **Don't** introduce another typeface or weight.
- **Don't** show verdict colours before an answer is judged.
