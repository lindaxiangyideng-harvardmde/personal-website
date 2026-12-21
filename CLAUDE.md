# CLAUDE.md

This is Linda Deng's personal portfolio website (lindaxiangyideng.com). It is being redesigned.

## Read first

1. `WEBSITE_VISION.md` (repo root): what the redesign should become, what is decided, what is still open, and the content rules. Always read it before working on the site, and update it (including its decision log) when a decision changes.
2. `docs/handoffs/`: one handoff per project (Haven, Crease, ALAN, MAS). Use them for facts, credits, file locations and the limits on what may be claimed.
3. `docs/HANDOFF_TO_CODE.md`: the current hand-off to Code mode: state, the suggested task, what not to do, open questions for Linda.
4. `docs/prototypes/enfilade-greybox.html`: the current interactive greybox of the new scene. It is a design prototype, not production code.

## Working rules

- Talk with Linda in Chinese. Write website copy in English.
- Pushing to `main` deploys to production automatically (`.github/workflows/deploy.yml`). Work on a branch and ask before merging or pushing to main.
- Do not overclaim, credit every collaborator, and keep participant data private: see section 8 of `WEBSITE_VISION.md`.
- The handoffs mention private files and links (participant data, team documents). Never copy that material into the public site.
- Use only openly licensed assets (for example CC0) and record each source and licence.
- Blender is driven headless by script (`blender -b -P script.py`); no Blender MCP is needed. On macOS the binary is usually `/Applications/Blender.app/Contents/MacOS/Blender`.

## Project commands

See `README.md`: `npm run dev`, `npm run build`, `npm test`.
