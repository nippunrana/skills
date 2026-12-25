# AI Agent Skills

A collection of production-ready AI agent skills packaged as `SKILL.md` files. Each skill is a domain-expert workflow that loads on demand to give your AI agent deep, structured expertise in a specific area.

**Compatible with:** Claude Code · Antigravity IDE · Gemini CLI · OpenAI Codex CLI · Cursor

---

## Skills

| Skill | Description |
|---|---|
| [et-frontend-design](et-frontend-design/) | Conversion-focused frontend UI with 4-phase discovery before coding |
| [et-copywriting](et-copywriting/) | Sales-psychology copywriting: headlines, CTAs, ad copy, landing page and email copy for a persona |
| [gemini-integration](gemini-integration/) | Google Gemini and Gemma integration: SDK setup, structured output, tool calling, model discovery |
| [gsap-animation](gsap-animation/) | GSAP tweens, timelines, ScrollTrigger and framework integration, with Core Web Vitals-safe loading |
| [python-engineering](python-engineering/) | Production Python 3.10+: typing, clean architecture, scripts, and quality tooling |
| [shopify-theme](shopify-theme/) | Shopify Online Store 2.0 themes: Liquid sections, JSON templates, theme blocks, performance |
| [prompt-checker-builder](prompt-checker-builder/) | Pre-flight prompt scoring or Socratic prompt builder |
| [debugger](debugger/) | Hypothesis-driven bug diagnosis across visual, code, API, and perf domains |
| [code-security-and-cleanup](code-security-and-cleanup/) | Evidence-based security review and dead-code cleanup: read-only audit, then only approved changes |
| [wp-block-content](wp-block-content/) | WordPress post and page content from HTML, text or an image: native blocks to paste into the editor, in the design of the source whatever the theme |
| [wp-block-theme](wp-block-theme/) | WordPress FSE block theme development (templates, patterns, theme.json, AI client, WooCommerce) |

`skill-creator` (create, test and benchmark skills) is used locally for the evaluation pipeline below but is not included in this repository.

---

## Platform Compatibility

The `SKILL.md` format has emerged as a cross-platform standard for AI agent skills. These skills work with any agent that implements the format:

### Claude Code (Anthropic)
Load a skill via the Skill tool. The agent reads the `description` field to route requests, then loads the `SKILL.md` body on demand. Global instructions go in `~/.claude/CLAUDE.md`; project-level instructions go in `CLAUDE.md` at the repo root.

### Antigravity IDE (Google)
Google's agent-first IDE (launched November 2025) uses the same `SKILL.md` format with the same `description`-based routing. Place skills in the `.agents/skills/` directory. Antigravity also reads `GEMINI.md` as its global instruction file and `agents.md` to define agent team roles. Its multi-agent orchestration surface lets you run several skills in parallel across sandboxed agents.

### Gemini CLI
The Gemini CLI picks up skills from the local `.gemini/skills/` directory and resolves the `description` field for routing — same mechanism as Claude Code.

### OpenAI Codex CLI
Codex CLI reads `AGENTS.md` as its primary instruction file and supports the `SKILL.md` format for on-demand skill loading. Drop skills into `.codex/skills/`.

### Cursor
Cursor loads skills from `.cursor/skills/`. The description-based routing and reference file pattern work identically.

> **How these skills are used:** they are attached by hand (by `SKILL.md` path or `/skill-name`), not left to automatic triggering. Descriptions are kept to 50 words or fewer because some agents load every description into context on every turn.

---

## How Skills Work

```
skill-name/
├── SKILL.md              # YAML frontmatter (name, description) + skill instructions
├── references/           # Deep-dive docs loaded on demand during execution
├── agents/               # Subagent instruction files (grader, comparator, etc.)
└── scripts/              # Python helpers (evals, benchmarking, packaging)
```

**Frontmatter:**

```yaml
---
name: skill-name
description: >
  Written to match realistic user prompts. This is the only field the
  routing system reads when deciding whether to activate the skill.
---
```

**Layered loading:** Routing reads only `description`. The skill body provides the core workflow. Reference files in `references/` load on demand for depth — keeping the primary file focused and the context window efficient.

---

## Skill Summaries

### et-frontend-design
Converts vague design requests into production-grade UI. Runs a 4-phase discovery (Diagnose → Strategy Brief → Strategic Questions → Refine & Execute) before writing a single line of code. Applies conversion psychology, a design token system, modern CSS (container queries, scroll-driven animations, view transitions), and mobile-first responsive principles.

**Triggers on:** build, style, redesign, landing page, dashboard, component, animation, color scheme, mobile screen, Tailwind

---

### skill-creator
The full skill lifecycle: capture intent → write draft → test → evaluate → iterate. Runs parallel with-skill vs. baseline evaluations, grades assertions, aggregates benchmarks, and opens an interactive HTML reviewer for human feedback. Includes a description optimization loop (`scripts/run_loop.py`) that improves triggering accuracy iteratively.

**Triggers on:** create a skill, new skill, improve this skill, optimize skill description, evaluate skill, benchmark

---

### prompt-checker-builder
Two modes in one skill. **Checker mode:** scores an existing prompt against 7 quality dimensions (context completeness, clarity, structural integrity, output contract, task decomposition, technique fitness, few-shot examples). **Builder mode:** Socratic interview that produces a robust prompt from scratch. Always presents a plan before generating the final version.

**Triggers on:** check this prompt, evaluate my prompt, improve prompt, help me write a prompt, prompt review

---

### debugger
Scientific-method debugging with 7 phase-gated steps: observe → hypothesize → probe → measure → confirm → fix → cleanup. Routes to one of four domains (visual-ui, code-logic, api-network, perf-build) and loads the matching reference file. Injects tagged instrumentation (`[DEBUG-<id>]`) and verifies removal after the fix.

**Triggers on:** bug, error, not working, broken, unexpected behavior, visual glitch, API failure, slow, build error

---

### code-security-and-cleanup
Security review and dead-code cleanup for any codebase, built on evidence.

- **Audit first, read-only.** Each security finding is traced from attacker input to the dangerous call and marked confirmed, needs validation or rejected. Each dead-code candidate is marked remove, review or keep, with its search evidence.
- **Applies only the items you approve,** on a new branch. Each finding or kind of removal gets its own commit, with checks after each. It stops and asks if the working tree holds uncommitted work.
- **Honest reports.** It never claims code is secure, never names a CVE from memory, and always says what was and was not checked.

**Invocation:** explicit only. Attach the skill or name it; it never triggers on its own.

---

### wp-block-content
Turns an HTML page, plain text or an image into the content of a WordPress post or page, built from native blocks. It first asks which version the site runs (7.1 is the minimum) and builds for that one. The result is one text file that is pasted once into the block editor (menu → Code editor), plus title, slug, excerpt, the steps for the pictures, and a list of what is still missing. The design of the source is kept in any theme, custom ones included; only the fonts come from the theme. The finished page loads nothing from other servers: pictures go into the media library, videos and maps become links. Pictures that are uploaded already are found there by link or file name, if the skill gets their links or the address of the site, and need no further step after pasting.

A checker (`scripts/check.mjs`, needs Node 18 and, on the first run, internet) runs WordPress's own block code: it writes the classes and styles, adds the CSS that keeps the theme out, prepares the pictures for the upload, refuses to save when content would be lost, and points out problems with contrast, headings, links and widths. It can also write a preview file that shows the post in a WordPress inside the browser. Themes and plugins are not touched.

**Triggers on:** WordPress post, blog post, page content, block editor, Gutenberg, HTML to blocks

---

### wp-block-theme
Expert WordPress FSE theme and plugin development. Covers the full HTML→template conversion workflow, custom page templates, template parts (thin HTML pointer + PHP backing pattern), block patterns with CSS scoping, theme.json design system (v3 schema), PHP-only auto-registered blocks, Block Hooks, the WP AI Client API, Abilities API, DataViews admin screens, and WooCommerce block overrides.

Uses context variables (`{{THEME_SLUG}}`, `{{THEME_PREFIX}}`, `{{THEME_NAME}}`, `{{TEXT_DOMAIN}}`, `{{PARENT_THEME_SLUG}}`) resolved from an `AI_CONTEXT.md` file in the theme directory. Targets WordPress 7.0 and later on PHP 8.4 by default; 7.1-only features and PHP 8.2/8.3 fallbacks are gated on the site's actual versions, which the skill establishes first.

**Triggers on:** WordPress theme, FSE, block theme, theme.json, block pattern, WooCommerce, WP AI client, DataViews

---

## Evaluation Framework

The `skill-creator` skill (a local copy, not included in this repository) provides the evaluation pipeline for measuring skill quality.

### Running an evaluation

Attach `skill-creator` and ask the agent to evaluate a skill. It runs each test case with the skill and against a baseline, then grades the results. No script does that part. Once the runs are graded:

```bash
# Aggregate the graded runs of one iteration
python skill-creator/scripts/aggregate_benchmark.py path/to/workspace/iteration-1 --skill-name skill-name

# Open the results in the browser
python skill-creator/eval-viewer/generate_review.py path/to/workspace/iteration-1 --skill-name skill-name --benchmark path/to/workspace/iteration-1/benchmark.json
```

### Evaluation files

| File | Purpose |
|---|---|
| `evals/<case-name>/` | One test case: prompt, expected outcome, graders, input files |
| `evals/evals.json` | Test cases in the older format; still run, but new cases use folders |
| `eval_metadata.json` | Per-test prompt and assertions, read by the viewer |
| `grading.json` | Assertion results: text, passed, evidence |
| `benchmark.json` | Aggregated pass rates, timing, token usage, deltas |
| `feedback.json` | Human reviewer feedback per run |

All file formats are documented in [skill-creator/references/schemas.md](skill-creator/references/schemas.md).

### Description optimization

Do not run skill-creator's description-optimization loop (`scripts/run_loop.py`) on these skills. It tunes descriptions for automatic triggering, and these skills are attached by hand.

---

## Adding a New Skill

1. Create a directory: `skill-name/`
2. Write `SKILL.md` with frontmatter (`name`, `description`) and the workflow body
3. Add focused reference files to `references/` — one file per domain
4. Write at least three test cases, each in its own `evals/<case-name>/` folder
5. Run the eval pipeline and fix issues
6. Add `skill-name/ai-context.md` for maintainer notes (copy the header of an existing one)
7. Package from inside `skill-creator/` with `python -m scripts.package_skill ../skill-name <output-directory>` (needs PyYAML)

**Design rules:**
- Skills must be self-contained — no shared code or imports across skill directories
- Output must be immediately deployable — no placeholders, no hedging
- Reference files load on demand; keep the `SKILL.md` body focused on workflow
- Measurement-backed skills (debugger, skill-creator, security) enforce data-before-fix discipline
- Keep the `description` to 50 words or fewer, and never name or load another skill

---

## Repository Conventions

- All Python scripts use `#!/usr/bin/env python3` and are executable
- WordPress block style variation slugs use kebab-case (e.g., `is-style-hero-section`)
- WordPress template registration uses double-slash namespace (`{{THEME_SLUG}}//template_name`)
- CSS in block patterns is strictly scoped to variation classes to prevent editor UI pollution
