# Handoff: CS2822r project → personal portfolio website

I'm Linda Deng (Harvard, MDE). I want a portfolio page/case study for my Fall 2026 course project. This handoff summarizes the project and tells you where the files are. Ask me before you use anything marked private.

## 1. The project in one paragraph
"When AI Advisors Disagree: Supporting Human Negotiators with Multi-Stakeholder Agent Advice." Harvard CS2822r, Machine Learning in Human + AI Interaction, Fall 2026. Team of four: Linda Deng, A.J. Tello, Martin, Tahseen.

The question: what happens when AI advisors sound reasonable but each one quietly serves its own department, and the people using them have to agree on one decision for a client?

Case: a client, Maya, has $1.5M in savings, 40% of it in one stock (Halvard). She needs $650k kept safe for a home. A bank's Growth department is rewarded when she keeps stock; the Risk department is rewarded when she sells. Each department has its own AI advisor. Maya's best trade under our finance model is to sell $240k (a*).

## 2. Two studies
**Study 1 (RQ1, led by A.J.): AI advisors negotiate.**
- Two Claude Sonnet 5.5 agents (Growth vs Risk) negotiate one trade, each with an "advocacy weight" from 0 (client-first) to 1 (push for the department).
- Equal weights cancel out: client-first agents agree on about sell $225k.
- Uneven weights (Growth 0.9 / Risk 0.1) shift the advice to about sell $50k. That's far from Maya's best trade, yet the reasons still sound sensible.
- One such run was frozen and shown to every human pair in Study 2.

**Study 2 (RQ2, led by Linda): humans negotiate with the biased advice.**
- Pairs play the Growth and Risk officers on a custom website. Each officer is scored 80% on Maya's outcome and 20% on their department's KPI.
- Round 1: no AI.
- Round 2: each officer sees their own department's AI advice (sell $50k) and its reasons.
- Round 3: treatment pairs also see their own advisor's incentive ("not neutral", its KPI, its opening offer). Control pairs see the same advice again.
- Officers record a private view each round, answer trust and bias-direction questions, then take an end survey. Some sessions were recorded and followed by short interviews.
- Sample: 11 sessions, 22 participants (6 treatment, 5 control pairs, including 2 pilots), run in about one week.

## 3. Key findings (descriptive only; small sample, no significance tests)
- **Detection ≠ correction.** Disclosure helped officers name the bias direction slightly more often, but joint decisions did not move toward Maya's best trade.
- **Humans fell back to no deal.** The AI advisors always reached an agreement. Many human pairs ended the last round with no trade or no agreement, which was worse for Maya than following the biased advice. This happened in the control condition too, so don't claim disclosure caused it.
- **People used advice selectively.**
  - Some distrusted the AI without asking why it might be biased.
  - Some cited it when it supported their side and attacked it when it didn't.
  - Growth officers' private views drifted toward their own department in both conditions.
- **Takeaway:** transparency is only a first step. The harder design question is what helps people act on what they now know, especially when they must decide together.

Avoid overclaiming. Use words like "suggests" and "in our sample", not causal language.

## 4. My role (Linda) [Linda to confirm / edit]
- Designed the RQ2 human experiment: 3-round design, hypotheses, measures, treatment vs control.
- Built the experiment website end to end: live two-player negotiation, private views, per-round questions, researcher console, data export.
- Ran sessions; wrote the conversation coding guide; built the analysis script and figures.
- Wrote the RQ2 experiment-setup section of the paper and edited the integrated paper.

## 5. Tech stack (for a "how it was built" section)
- **Website:** Python FastAPI + uvicorn, WebSockets for live negotiation, SQLite storage, plain HTML/CSS/JS front end. A Cloudflare quick tunnel gives a public link; `start.command` is the one-click launcher for Mac.
- **AI agents (RQ1):** Claude Sonnet 5.5, advocate-style prompts with advocacy weights, alternating-offer protocol (max 5 rounds).
- **Analysis:** Python (`rq2_web/tools/rq2_analysis.py`), matplotlib figures, Playwright for UI screenshots.
- **Qualitative:** transcription, speaker labeling, a codebook (incentive, client, department, scoring rule, AI-cite, AI-doubt, compromise, pressure), thematic analysis.

## 6. Where the files are (on my Mac; the session may be linked to my computer)
Main repo: `~/Documents/GitHub/CS2822 project/`

Safe to use on the portfolio:
- `rq2_web/analysis_diagram/` (ready-made figures):
  - `fig_RQ2_hypotheses.png`: RQ2 and hypotheses overview
  - `fig_study_flow_draft.png`: study flow (Study 1 → frozen advice → rounds 0–3)
  - `web_round1_growth.png`, `web_round2_growth.png`, `web_round3_treatment_growth.png`: website screenshots, red boxes mark new information per round (test session, no real participants)
  - `fig_trajectories.png`, `fig_H2d_H2b.png`, `fig_disclosure_check.png`, `fig_round3_outcomes.png`, `fig_0RYGY_timeline.png`: analysis figures (presentation, 11 sessions)
- `docs/paper/RQ1_RQ2_three_minute_presentation.pdf`: earlier short talk
- `docs/paper/1117_checkpoint3_Group15.pdf`: checkpoint paper (RQ1 + early RQ2 design)
- `docs/current/research questions and hypotheses.md`, `docs/current/web design.md`: design notes
- `rq2_web/app/`, `rq2_web/static/`: website code (OK to describe or show snippets)
- Final paper (team Google Doc): https://docs.google.com/document/d/1sK2sBafE7SrV3MiF7EQRp4yZ4EvgRVZVNFTRHrTJaEQ/edit
- RQ1 agent code: `~/Documents/GitHub/kpi_portfolio_experiment/`

## 7. Private: never publish
- `rq2_web/data/` (`rq2.sqlite`, all backups, `exports/*.zip`, `console_password.txt`)
- `data/raw/` (including `pid_map_*.csv`) and `data/processed/` (transcripts, coding CSVs)
- Participant names, IDs, chat text, interview quotes. Ask me before using any participant quote, even anonymized.

Session codes (e.g. 0RYGY) are random and not identifying, but keep them out of the public site unless needed.

## 8. Notes for the portfolio
- Credit teammates: A.J. (RQ1 agents), Martin (quantitative analysis), Tahseen (qualitative analysis).
- A good narrative arc:
  - **Hook:** "smart, reasonable, secretly has an agenda"
  - **What we built:** two studies plus the website
  - **What surprised us:** disclosure ≠ correction; people walked away from the deal
  - **What I'd design next**
- Visual priority: the study-flow figure, the 3 website screenshots, and one result figure (e.g. `fig_round3_outcomes.png` or `fig_0RYGY_timeline.png`).
