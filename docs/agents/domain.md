# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root, or
- **`GLOSSARY-MAP.md`** at the repo root if it exists: it points at one `GLOSSARY.md` per context. Read each one relevant to the topic.
- **`docs/adr/`**: read ADRs that touch the area you're about to work in. In multi-context repos, also check `src/<context>/docs/adr/` for context-scoped decisions.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## File structure

This repo is **single-context**: one `GLOSSARY.md` + `docs/adr/` at the root. The glossary is written in German, matching the domain language agreed with the fachliche Leitung (BL). ADRs are written in English, but a domain term inside one keeps its German glossary name (LÜ-LIX, Niveaustufe, Wortkomplexität, …). An ADR's slug follows its English title, with glossary terms left in German and transliterated (`lue-lix`).

```
/
├── GLOSSARY.md
├── docs/adr/        # NNNN-<slug>.md, one decision per file
└── apps/, packages/, r-sidecar/
```

(A multi-context repo would instead have a `GLOSSARY-MAP.md` at the root pointing to per-context `GLOSSARY.md` files, with optional `src/<context>/docs/adr/` for context-specific decisions. The pnpm workspaces here are deployment units, not separate domain contexts, so that's not this repo.)

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids (its `_Avoid_:` lines).

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0003 (Niveaustufe shows in traffic-light colours), but worth reopening because…_
