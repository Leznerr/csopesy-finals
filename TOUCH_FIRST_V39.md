# Touch-first v3.9 — UI/UX audit & release gate

Baseline: 97f10d16678c42e9eb8c0857dabc6014762a4d58 (v3.8). Live HTML confirmed v3.8.
Audit: main nav, focus-study.js, study-polish.js/CSS, design-system.css responsive rules, examination renderer/dispatcher, worksheet controls, review dialog, keyboard integration, lecture notes. Live homepage screenshot requested; visual inspection of its external image was unavailable in this session. No attribution of AI generation is possible from appearance. The following are concrete code-derived usability findings.

| Finding | Remediation | Scope |
|---|---|---|
| Hidden global destinations | Visible labeled 5-item bottom nav; More keeps secondary destinations/settings | <=780px |
| Split header/footer/sidebar controls | Compact three labeled exam commands and fixed action dock with safe-area spacing | <=1100px |
| Small/hidden map, duplicate sidebar on compact screens | Native modal question menu with all/incomplete/flagged filters, status text/symbols, large targets and explicit close | <=1100px |
| Long worksheet navigation | Larger controls; sticky row labels; reserve bottom padding; release dock when soft keyboard detected or very short viewport | compact |
| Redundant decoration | Flat study path, fewer ornamental icon tiles, modest radii | phone |
| Desktop shortcuts | Existing keyboard.js and exam action dispatcher untouched; test arrow shortcuts | desktop |
| Exam integrity | No swipe-to-answer or auto-submit; explicit review; timer and grading unchanged | all |

Research: https://bluebook.collegeboard.org/students/tools ; https://developer.apple.com/design/tips/ ; https://developer.apple.com/design/human-interface-guidelines/buttons ; https://www.nngroup.com/articles/hamburger-menus/ ; https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum ; https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum ; https://www.w3.org/WAI/WCAG22/Understanding/reflow .

44 CSS px touch target is a project design target, not the same unit as Apple points or WCAG minimum. Mobile uses explicit buttons rather than mandatory gestures; global tabs are intentionally hidden inside exams to preserve focused mode. On tablet/desktop global navigation uses the existing rail. Desktop shortcuts are retained; on compact devices the keyboard help button is hidden in the exam header to remove clutter; shortcuts remain available. Existing account sync remains accessible outside the exam. No new academic content, questions, scoring, or progress schema modifications.

Release gate: existing unit and browser regressions; adapted v3.7 test for modal question map; new timed exam test at 320, 390, 768, 1024, 1440 in light and dark with navigation, question flags, filter, jump, close, timer/deadline invariance, review without submission, reflow and desktop keyboard. Physical iOS/iPadOS, Messenger, Android and real soft keyboards remain unverified; automated viewport and touch emulation are not physical-device testing. No universal claim of WCAG conformance.
