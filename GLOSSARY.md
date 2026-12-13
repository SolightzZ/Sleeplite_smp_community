# GLOSSARY.md — คำศัพท์เรื่องโค้ด (Sleeplite SMP)

นิยามสั้น ๆ ของคำที่ใช้ในเอกสารโปรเจกต์นี้ (`ARCHITECTURE/`, `SOFTWAREDESIGN/`, `IMPLEMENTATION/`)
ใช้เป็นภาษากลางเวลาเขียนหรือรีวิวโค้ด ไม่ใช่เอกสารทางการของ Minecraft

## Code components

Code components are reusable building blocks written in code (often React or TypeScript) that define part of a user interface or application behavior—especially inside visual builders, low-code platforms, or component libraries.

Depending on the context, "code components" usually means one of these:

1. **Visual builders & design tools (e.g., Framer, Webflow)**
   - What they are: custom React components written in code that you drop onto a visual canvas like regular design elements.
   - Why use them: they let you add custom logic, animations, API integrations, or interactive widgets that built-in visual tools can't do on their own, while exposing visual controls (props/settings) for designers.
   - Common examples: interactive calculators, custom booking widgets, data charts, or synced React components via tools like Webflow DevLink.
2. **Low-code / enterprise platforms (e.g., Power Apps)**
   - What they are: custom controls built with the Power Apps Component Framework (using TypeScript, a manifest, and resources) to extend standard fields or datasets.
   - Why use them: they replace or enhance default form fields and grids with tailored UI and behavior across model-driven and canvas apps.
3. **UI libraries & general programming**
   - What they are: self-contained, reusable pieces of UI/app code (like a Button, Modal, or Card) that take inputs (props) and render output independently.
   - Why use them: they keep code modular, easier to test and maintain, and consistent across screens—whether installed from a package (like Material UI), copied in (like shadcn/ui), or written from scratch.

ในโปรเจกต์นี้ "component" ที่ใกล้ที่สุดคือไฟล์ใน `module/`, `plugin/` และ `shared/`
ของ `Javascript For Bedrock BP` (ES module, import กันด้วย path ไม่มี bundler)

## Code quality

Code quality is how clean, reliable, readable, and maintainable your code is beyond simply working at runtime. High-quality code makes it easier to spot bugs, add features, and scale a project without piling up technical debt.

What makes code high-quality:

- **Readability**: clear naming, consistent formatting, and straightforward logic so others (and future you) can follow it easily.
- **Maintainability**: modular structure and low complexity so changes in one spot don't break unrelated parts.
- **Reliability & security**: predictable behavior, solid error handling, and minimal logic flaws or vulnerabilities.
- **Efficiency**: fast execution and sensible resource usage without wasteful queries or bloated loops.
- **Testability & reusability**: easy to write automated tests for and reuse across features or services.

ในโปรเจกต์นี้ตรวจได้บางส่วนด้วย `npm test`, `npm run check` และ `node test/staticcheck.js`

## Code performance

Code performance is how fast and resource-efficiently a piece of code runs—measured by execution speed, CPU/memory usage, and time spent waiting on operations. Good code performance helps spot bottlenecks, cut waste, and keep software responsive under load.

What it focuses on:

- **Execution speed**: how quickly functions, loops, or queries complete.
- **Resource efficiency**: how much CPU, memory, disk, or network capacity the code uses.
- **Bottlenecks & hot paths**: the specific lines or functions that run most often or take the longest.
- **Practical trade-offs**: meeting speed and resource goals without sacrificing readability, maintainability, or safety. "Performant" usually means good enough for your real-world targets, whereas "optimal" pushes for maximum efficiency.

Common usage examples:

- **Tight loops & heavy data processing**: avoiding repeated allocations or slow lookups inside a loop that runs thousands of times.
- **Profiling & flame graphs**: using a profiler or browser/APM tools to find which function is eating up CPU time before rewriting anything.
- **Async & background work**: moving slow tasks to background jobs or running independent work concurrently instead of blocking the main flow.
- **I/O & connection reuse**: reusing connections or batching calls instead of opening new ones on every request.

Related terms: performance / runtime efficiency, code optimization, throughput (work done over time) vs latency (time for one operation), code quality (broader umbrella).

ในโปรเจกต์นี้วัดได้แค่ใต้ mock ด้วย `npm run bench` และ `npm run leakcheck`
ตัวเลขเป็นเวลา Node ไม่ใช่ TPS/CPU/RAM ในเกม (ดู `MEMORY.md` หัวข้อ 7.7)

## Code folder structure

Code folder structure (often called directory structure or project layout) is the hierarchical way folders and files are organized inside a codebase so developers can easily find, maintain, and scale code.

Common ways to structure it:

- **By function / technical role**: groups files by what they do (`components/`, `services/`, `utils/`, `controllers/`, `models/`, `views/`). Works well for smaller projects, though big apps can scatter related files.
- **By feature / domain**: groups files by business feature or module (`auth/`, `checkout/`, `player/`, `billing/`), keeping related code close together. Scales better for larger projects and teams.
- **Hybrid**: combines feature folders for major parts of the app with shared folders (`shared/`, `utils/`) for common code.

ในโปรเจกต์นี้ใช้แบบ hybrid: `module/<feature>/` + `plugin/` + `shared/`
และ test mirror โครงเดิมใต้ `test/units/<แพ็ก>/scripts/`

## Code architecture

Code architecture is how you organize, separate, and connect the pieces of a codebase so it stays maintainable, scalable, and easy to change as the project grows. Think of it as the structural blueprint and boundaries inside your code—defining which modules own what responsibilities and how they talk to each other.

What it covers in practice:

- **Folder & module boundaries**: grouping files by feature, layer, or domain instead of dumping everything into one tangled spot.
- **Decoupling & dependencies**: keeping components independent (often using interfaces or dependency injection) so changing one part doesn't break unrelated code.
- **Data & control flow**: defining how requests, state, and errors move through the app so behavior is predictable.
- **Testability**: structuring logic cleanly so you can test core pieces without spinning up the whole app.

Common patterns: MVC, MVVM, Micro-Frontends (web/UI), Clean Architecture, Hexagonal Architecture, Publish-Subscribe (backend/services), modular layers (CLI/dev tools).

Related terms: software architecture (broader), codebase/project structure, application architecture, system design.

ในโปรเจกต์นี้ดู `ARCHITECTURE/<แพ็ก>/ARCHITECTURE.md`

## Code-level software design

Code-level software design (often just "software design") is the set of decisions you make about how your code is structured, organized, and written so it works reliably and stays easy to change later. While code is the actual instructions and conceptual model of your problem domain, software design shapes those modules, classes, functions, and interfaces so complexity doesn't spiral out of control.

Usage examples:

- **Splitting responsibilities**: breaking a giant function into smaller, focused helpers so each piece has one clear job.
- **Defining interfaces**: deciding what inputs a function or class expects and what it returns, hiding messy internal logic behind clean boundaries.
- **Applying design principles**: using DRY, KISS, or SOLID to keep code modular and easy to test.
- **Modeling domain concepts**: naming types, classes, and methods after real concepts in your problem space so the code reads clearly.

Related terms: low-level design (LLD) / detailed design, code design / module design, software architecture (broader).

ในโปรเจกต์นี้ดู `SOFTWAREDESIGN/<แพ็ก>/SOFTWAREDESIGN.md`

## Code implementation

Code implementation is the process of turning a software design, specification, or requirement into working, executable program code. Rather than just typing syntax, it involves structuring logic, integrating components, and debugging so the code actually does what it is supposed to do.

What it involves:

- **Writing the logic**: translating algorithms, data structures, and design specs into a programming language.
- **Integrating pieces**: connecting functions, modules, APIs, or services so they work together as a system.
- **Testing and debugging**: catching bugs, handling edge cases, and refining the code until behavior matches expectations.
- **Refining structure**: keeping code readable, modular, and maintainable for future changes or teammates.

Common usage examples:

- **Feature implementation**: "I'm implementing user login with JWT tokens this sprint."
- **Interface/contract implementation**: "This class implements the PaymentGateway interface."
- **Algorithm/specification implementation**: "There are multiple implementations of sorting algorithms, each with different trade-offs."

Related terms: coding / programming, implementation phase / coding phase, realization / execution.

ในโปรเจกต์นี้ดู `IMPLEMENTATION/<แพ็ก>/IMPLEMENTATION.md` และตรวจด้วย `npm run qa`
