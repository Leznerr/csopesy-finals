# Lecture Notes v3.8

## Audit and boundaries
- Baseline: e202bf0199f33b33d01656f586b0b84c943ec4bc. The old primary reader iterated individual lecture slides, including cover/closing slides, duplicate section headings and image-only captions; Chapters 10–12 had no primary text reader. The archived slide search mixed raw extraction, walk-throughs and syllabus flags.
- The new reader has 62 original, concept-based summaries in nine official modules and three supplementary chapters. All 217 existing slide records map to exactly one primary topic. Original slide text and diagram descriptions are retained in a collapsed source archive; original slide images/fine labels are not reproduced. No assessment records, graders, progress sync or exam timing changed.
- Topic examples and recall prompts are original explanations, not new official exam items. Supplementary syllabus material (e.g. file search/indexing and partition model) is explicitly labeled as supplemental. A topic marked read is not verified mastery; reading state is local only.
- The 2026 study guides and course syllabus are the primary academic references. Use the actual problem's conventions for timing, priorities, swapping and semaphores. No claim of an official finals blueprint or guaranteed exam score.

## Research and design
- Cognitive load, coherence, signaling, segmenting: https://doi.org/10.1007/s10648-021-09606-9
- Retrieval and spacing: https://www.nature.com/articles/s44159-022-00089-1 and https://doi.org/10.1177/1529100612453266
- Progressive disclosure: https://www.nngroup.com/articles/progressive-disclosure/
- Scannable headings: https://www.nngroup.com/articles/layer-cake-pattern-scanning/
- Accessibility criteria: https://www.w3.org/TR/WCAG22/

## Release gate
Source assignment and structure assertions, previous regression suite, and new Chromium 5-width / 2-theme browser tests, all-topic traversal, recall, source archive, search, and persistent progress. Physical Safari/Messenger/device verification and exhaustive academic fact-by-fact independent review remain outside this automated gate.

## Syllabus coverage cross-reference
This is an explicit topic mapping, not an independent guarantee of semantic completeness. Policy/orientation (SYL-01) is administrative rather than exam theory.

| Syllabus IDs | New note topic(s) |
| --- | --- |
| 02, 03, 04 | What an operating system does; OS services and interfaces; Policy, mechanism and OS structures |
| 05–11 | Boot, multitasking and dual mode; I/O hardware and abstraction; Polling, interrupts and DMA; Console, rendering and marquee emulator |
| 12–15 | Process and memory layout; States and PCB; Reading C++ class headers and process models; all CPU scheduling topics; Threads |
| 16–18 | Contiguous allocation and fragmentation; Paging and address translation; all Virtual Memory topics; Integrated simulation |
| 19–21 | Containers, ownership and synchronization; Memory-manager code and tracing; Process and memory layout |
| 22–25 | Scheduler, dispatcher and metrics; Race conditions and critical sections; Peterson and atomic instructions; Mutexes, spinlocks and semaphores; Producer-consumer, readers-writers and philosophers; Monitors, liveness and Pthreads |
| 26–30 | File system interfaces, directories and permissions; Disk partitions, allocation and search indexing |
| 31–33 | Deadlocks and resource-allocation graphs; Banker’s algorithm |
| 34 | Segmentation |
