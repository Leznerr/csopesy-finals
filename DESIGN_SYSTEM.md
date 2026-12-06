# Quiet Precision — v3.0

## Design principles
- Neutral charcoal/gray surfaces in dark mode and neutral white/gray surfaces in light mode; green is reserved for meaningful states and primary actions.
- One dominant action in an assessment context. Resume an existing attempt first; otherwise recommend mistake review, missed computational topics, or quick practice from actual local study state.
- Preserve keyboard and touch navigation, existing labels, source attribution, exam timing, all question and computation functionality, and storage keys.
- Use progressive disclosure for Academy methods/traps and backup utilities. Secondary learning tools remain in the Study library.
- Shared stylesheet owns semantic tokens, reusable control appearance, and specialized worksheet layouts. Remove obsolete layouts identified as absent from current source; retain specialized and compatibility selectors where removal is not proven safe.

## Verification evidence
Candidate cb4c19c213e614923d3e640e3ee9adbc726b95d2, based on production a2a672d8c330b91c0657ea8a2f77643925a20fdc.
- Exact embedded bank and two scoring/generation script contents unchanged. Academy computation engine and progress module unchanged.
- Five inline style blocks and Academy's runtime stylesheet consolidated; 10 legacy token declarations and 281 obsolete rules removed, with 8 unused selectors pruned from mixed rules.
- Chromium 18 non-exam routes, including actual results, × 2 themes × 3 viewport widths (360, 390, 1440): 108 checks; no page-level horizontal overflow or route failures observed.
- Isolated practice answer selection with keyboard, checking/continuation, saved attempt and Academy answer reload, completed a 10-record practice round, result and Home history link shown.
- Eight actual assessment launch controls exercised at 390px (topic, Carbon Copy, comprehensive, custom, midterm, extended, practice, lab); all opened valid assessment state without page-level overflow. ACE setup inspected; held-out forms were not consumed.
- Progress tests: 10 sync decisions, 5 backup/canonicalization checks, 6 invalid input cases.
- Academy selfTest: 18 named checks and 2,400 scheduling + 1,200 paging invariant checks.
- Inspected desktop and mobile screenshots of Home, Academy, assessment workspace. CSS is external and browser loaded it successfully.
- Earlier reload testing session temporarily lost its local HTTP server; restarting the server retained the isolated saved data. A direct finish test encountered the expected confirmation gate; actual Finish round action successfully completed the fully answered attempt.

## Scope and release limitations
This is a browser-based visual and functional refinement, not a claim of native App Store certification, exhaustive coverage of every generated question state, or zero possible visual debt. No formal full WCAG audit or multi-device physical hardware test was run. Authenticated email and cross-device sync acceptance remains a separate owner test; v3.0 does not change cloud logic or data. Keep existing browser storage and use the same email on devices.

## Cognitive Motion — first candidate (not released)
- Solver definitions, generation, scoring, assessment bank, persistence formats preserved.
- Academy worked examples: semantic process identity, CPU lanes, queue, burst meters, replacement reference rail, frame state and policy order, PCB byte reversal replay. Step navigation updates only the solution workspace; restores control focus and preserves worksheet scroll.
- Searchable topic finder supplements native select; independent perfect attempts shown separately. Feedback highlights correct/incorrect fields.
- Motion respects reduced-motion preferences. No autoplay, grading delays, mandatory effects. Theme contrast needs browser validation.
- First increment, not all 54 specialized visualization types. No ACE or sync changes. Browser and regression gates required before merge.


### Cognitive Motion II — staged worked examples
- Added fixed, explicitly illustrative worked-example sequences for non-simulator topics across processes, synchronization, deadlocks, memory, virtual memory, program analysis and permissions. Existing generated exercises remain separate and original reference examples stay available in a disclosure.
- Each stage shows the current decision, state, relevant quantities and calculation, with explicit text labels and a final rule/trap recap. Examples never render in independent practice. Saved step clamping covers lesson and simulator modes without changing the storage schema.
- These are teaching illustrations, not a replacement engine; independent scoring and question generation remain unchanged. Browser QA and accessibility verification still required.


### Cognitive Motion III — study shell and retrieval
- Home evidence uses actual first-pass results and unresolved mistakes, never fabricated activity. Semantic navigation icons, saved attempt progress, and exam-completion progress keep assessment state explicit.
- Feedback separates grade, submitted response (or missed grid rows), expected value and original rationale; no inferred misconception claims. Results show first-pass evidence separately from corrected score.
- Optional typed prediction is ephemeral, self-assessed and only available in staged worked examples. Hints use the existing lesson steps only in guided practice; independent practice and reserved assessments remain unchanged.
- Version/cache labels bumped to 3.1 on this candidate. Browser validation and screenshot review still required before release.


### Cognitive Motion IV — final remediation and evidence
- Academy previous/next arrow shortcuts now operate while focused on stepper buttons; other interactive elements retain native behavior. Added key shortcut metadata and regression tests.
- Screenshot inspection of Home and Academy led to a compact mobile intro, preserving rules and guided/independent evidence in accessible disclosures. At 390×844, address walkthrough top moved from 834px to 632px (202px improvement); 108/108 final-step topic/theme overflow checks passed.
- Settled-state axe scan identified light-mode Study library summary contrast of 4.28:1 caused by opacity; removed opacity. Semantic text token contrasts on flat theme surfaces measured minimum 4.68 light / 6.15 dark before this fix. Transition-time scans are not representative of settled states; rerun after animations settle.
- Isolated guided 10-question assessment submitted with correct 3/10 first-pass summary, 10/10 completed fields and history entry; save/resume preserved attempt ID and answers. Reduced motion yielded zero workspace animations. Local navigation timing is diagnostic only, not field Core Web Vitals. No authenticated sync or physical-device acceptance performed.


## Cognitive Feedback v3.2 (candidate)
- Compact outcome and core explanation; original option letters, explicit selected/expected status, progressive disclosure, deduplicated identical correct rationale. Generic fallback explicitly identifies absent distractor rationales.
- Narrow source-anchor/question-ID learning aids use the course's scheduler, RR, semaphore, fragmentation, paging and replacement lecture material; no invented distractor explanations. Other items retain original explanations. Contiguous CPU trace strings are rendered as labeled execution intervals when parsing succeeds.
- Optional recall opens a native modal with the answer hidden until requested; no score, progress or mastery changes. Grid questions retain individual-cell grading and existing worksheet feedback. Existing mistake-round and delayed mastery mechanisms remain unchanged.
- Question bank and core grading engines untouched. No claim of universal custom diagrams or empirically verified retention improvement. Candidate requires browser and accessibility QA before release.

- Added optional verbatim related-method disclosures from existing lesson cards at exact matching anchors, excluding broad MID and QUIZ6.3 anchors. Scenario recall retains the original context. Mobile flow diagrams use compact numbered rows. The semaphore aid compares the two operations rather than suggesting they always occur sequentially.

- Final browser QA: complete 10-question guided round, 32/32 answer fields; 4/32 first-pass score and history/results confirmed. Ten representative component/theme scans showed zero detected violations. Recall dialog opens, reveals on request, restores focus on Escape, fits 390px viewport; manual theme text/placeholder review led to a contrast fix. No new persistent learning state.


## Cognitive Typography v3.3 — Precision Academic candidate
- Self-hosted Latin WOFF2 fonts from Google Fonts: Inter v20 variable 400–700 (48,256 B), IBM Plex Mono v23 regular (14,648 B), Atkinson Hyperlegible Next v7 variable 400–700 (33,996 B); OFL notices included. Unsupported glyphs fall back to system fonts. No external font requests.
- Relative semantic type tokens, 72ch explanatory measure, tabular numerals, literal code preservation and local reading density/typeface/emphasis preferences. Legacy CSS remains, with a final scoped semantic layer.
- 17 exact-ID/source-matched emphasis rules. Strict process-value dictionary and multicore timeline adapters retain original explanation disclosure and fall back on unsupported syntax. No inferred arithmetic, grading, prompts or option changes.
- No new spaced scheduler, mastery certification, full syntax highlighting or adaptive fading in this increment. Candidate requires browser/font/zoom and assessment checks.
