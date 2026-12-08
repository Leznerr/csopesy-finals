# Canvas fidelity v4.8 — expanded coverage

This candidate adds an independent assessment route on Mock exams. It covers the existing 50 catalogued computational and code-analysis skills via module or skill selection. It is not the official final, and the timer is a practice benchmark (130 minutes / 80 points). A separate historical midterm replay and supplied 120-point supplementary mock remain available. Do not infer their point distribution is the actual final.

Changes across all deferred exam renderers: plain question cards, type/point labels, original problem statements, manual numeric fields, less visual scaffolding, desktop question navigator on the left, no displayed worked feedback until submission. Native source-format discrete-choice questions remain in existing exams; the new independent skill assessments use typed grid inputs and native PCB state MCQs. Choice-assisted/guided learning remains separate.

Complexity upgrades in new route:
- PCB: two 32-byte records, 10 questions, mixed 32/64-bit fields and raw dump.
- FCFS, SJF, SRTF, priority, RR, priority RR, MLQ, MLFQ, two-core FCFS/SRTF/priority: five process scenarios with full schedule, CT/TAT/WT and averages.
- FIFO/LRU/OPT, Belady, clock: 12–13 references; full frame tracing, faults, ratios, and selected comparison/victim fields.
- Dispatch-based paging: five processes, 13 frames, two snapshots, completion times, final FIFO, mixed frame demand/partial eviction variants. Arrival-allocation and whole-process swapping remain explicitly separate model families.
- Remaining topics reuse the established source-linked Essential bundles with independent manual assessment presentation, including fork, Amdahl, synchronization, base/limit, fitting/compaction, translation, bits, inverted table, validity/fragmentation, TLB, dynamic allocation, fault EAT, working sets/PFF, Banker/detection/resource graph, and six C++ program-analysis scenarios.

Stable new C48 IDs prevent rewriting historical answers. The new route uses the existing custom-attempt persistence format and deferred scoring. Preliminary in-memory check across 50 skills x 5 seeds returned 645 records, 7,748 graded fields, no generation/ID reconstruction/self-grading failures. This is not an independent oracle for all answers. Full browser, CI, cross-source academic review, every legacy computational item, exact final format, and independent mathematical oracle checks remain release gates. Existing 80-point Carbon and reserved challenges retain their original blueprint, except targeted PCB correction in prior commit. New strict route increases breadth and complexity across modules; it does not establish literal Canvas pixel parity.
