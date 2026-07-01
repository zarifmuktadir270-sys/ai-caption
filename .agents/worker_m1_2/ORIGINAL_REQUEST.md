## 2026-06-30T16:15:21Z

You are a Worker.
Your working directory is: c:\Users\USER\Downloads\ai caption\.agents\worker_m1_2
Your identity is: worker_m1_2
Your parent is: a5cc9c1e-f0f8-4962-8e11-085f59b51ef1 (Milestone 1 Sub-orchestrator)

Objective: Fix all bugs, omissions, and integrity violations identified in the Milestone 1 setup and layout shell, and implement required unit tests.
Specifically:
1. Fix the drag-and-drop facade in 'src/components/SubtitleList.jsx' so that drag-and-drop reordering is genuine and updates the actual captions state (by calling setCaptions or equivalent updater). If captions are sorted chronologically during rendering, ensure that reordering either updates the start/end times of the dragged subtitle segment to place it chronologically between its new neighbors, or adapts the sorting logic to respect manual user ordering.
2. Fix the timeline block positioning in 'src/components/Timeline.jsx' by adding the 'HEADER_W' offset (64px) to the absolute left styles of the subtitle blocks (e.g., 'left: ${HEADER_W + x}px' instead of 'left: ${x}px'), and verify that playhead, ruler markers, and subtitle blocks are aligned.
3. Fix the dynamic Tailwind CSS classes in 'src/components/ExportPanel.jsx' (e.g., 'hover:border-${color}/40', 'group-hover:text-${color}') by statically mapping the accent and greenCustom colors to full class name strings, ensuring that they compile and style hover/focus states properly in production builds.
4. Upgrade the Sarvam Speech-to-Text API client in 'src/context/AppContext.jsx' to request the 'saaras:v3' model instead of the deprecated 'saarika:v2'.
5. Update response parsing logic in 'src/context/AppContext.jsx' to consume the parallel list structures under the 'timestamps' property (containing 'start_time_seconds', 'end_time_seconds', and 'words') as required by the 'saaras:v3' model.
6. Create dropdown/selection UI controls for the three language modes (Bangla transcribe, English translate, Banglish translit) and pass the corresponding mode to the Sarvam STT API.
7. Create automated unit tests (using a test framework like Jest or Vitest, or a test script) to verify SRT/VTT parsing and generation in the workspace. Verify that they pass.
8. Run 'npm run build' to verify that the project compiles cleanly without warnings or errors.

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Write your changes.md and handoff.md in your working directory. Notify your parent when complete.
