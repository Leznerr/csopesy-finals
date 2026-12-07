# v4.0 — Mobile composition and density remediation
Baseline: ae754db9aabc08605d2c70d72a131581c18c411a (v3.9).
User-reported defect: dense, cramped and visually unrefined mobile presentation. This is not resolved merely by fitting components at small widths. The code audit found competing chrome (two-row exam header, progress card, separate question card and dock); repeated icon-and-label treatments; note navigation permanently preceding the content; nested cards and inconsistent small-screen spacing. These are observable risks, not proof of AI authorship.

## Intent and changes
- One responsive layer owns touch composition: replace v3.9 touch-first CSS rather than add a separate patch sheet. Preserve theme tokens and desktop layout.
- Compact exams (<=1100 CSS px): flat reading area, single section/timer/More header, prominent question, 64px minimum choice rows, consistent gutters, 52px primary dock. Previous / Questions / Next (or Check answer) are the primary row; explicit Review and Save & exit are under More, with assistance warning retained. Clear and guided skip remain accessible beside the question rather than crowding the dock. Native question map remains filterable; controls are relocated, not duplicated, and restored at expanded sizes.
- Phone (<=780px): visible 5-item navigation remains; 24/28px rhythm, full-width primary CTA, tappable study-path rows, one-column More menu; larger readable typography, content-first lecture notes via a native disclosure for module/topic/search. No new routes or storage schema.
- No grading, answer engine, bank, exam clock, source notes, timer logic edits. The keyboard adapter adds compact-only Review and question-map routing; existing desktop dispatcher behavior remains unchanged. Index only changes asset versions. Existing desktop keyboard and core assessment behavior remain the regression gate.
- Baseline/candidate capture uses the exact v3.9 SHA, same viewport and theme, seeded mock (42). Five screens: Home, Notes, Solve, Mocks, Exam. Test at 320/390/768/1024, both themes; desktop expansion restoration, existing full regressions. Measured chrome = sum of header and dock bounding box heights; not an actual screen utilization or task-completion-time metric. Notes title y and question width measured. Capture screenshots and JSON in CI artifact; selected 390 light JPEGs logged for visual review. No claim of universal usability, WCAG conformance or physical-device validation.

## References
- Apple HIG layout: https://developer.apple.com/design/human-interface-guidelines/layout
- Apple HIG typography: https://developer.apple.com/design/human-interface-guidelines/typography
- Apple UI design dos and don'ts: https://developer.apple.com/design/tips/
- Android adaptive navigation: https://developer.android.com/develop/ui/views/layout/build-responsive-navigation
- WCAG 2.2: https://www.w3.org/TR/WCAG22/ ; reflow and focus not obscured
- Bluebook testing tools: https://bluebook.collegeboard.org/students/tools
The selected dimensions are project design targets, not claims that Apple points equal CSS pixels.
