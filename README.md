# Mission Reliability Project

### Building the Mission Reliability Layer for High-Risk Connected Devices

> Connected devices should not only appear online.  
> They should be trustworthy when they matter most.

[![Google Slides](https://img.shields.io/badge/Google_Slides-Presentation-yellow?logo=google-slides)](https://docs.google.com/presentation/d/1OGXcHpSyM5nTwTitZ5yXQvQ0uoZkcpfTF5sR_sCxuRk/edit?usp=sharing)

**Try it:** [Command center](https://maudes.github.io/mission-reliability-project/index.html) · [Field app (open on a phone or narrow window)](https://maudes.github.io/mission-reliability-project/field.html)

---

## Why I'm doing this

I have worked on million-scale connected devices, so I know how complex IoT architectures get. My EMT training, and volunteering with a body camera during a high-conflict mass recall movement, changed how I think about reliability. A device that shows "online" while silently failing puts field personnel at risk.

I am redirecting my connected-product background toward high-impact, public-safety use cases.

## The problem and the idea

Monitoring tools answer "is the device connected?" High-risk operations need a different question: **"will this device work when the mission depends on it?"**

A body camera can show online while frozen (a "ghost device"), stop recording, lose sync or fail to upload. The failure is then a trust, liability and evidence-integrity problem, not just a technical one.

The **Mission Reliability Layer** closes that gap: **Detection + Verification + Recovery + Audit**, in one workflow shared by the command center and the people in the field.

## Overall flow

From device signal to audit record. Detection is assumed: the prototype feeds it simulated alerts. Everything in the command center and the field app is what I designed.

<a href="overall-flow.svg"><img src="overall-flow.svg" alt="Mission Reliability overall flow" width="100%"></a>

Failures are caught from two directions, the system and the officer, and both land in the same verification record. In the field app the officer can **report proactively** or **respond when the command center asks**, plus the day-to-day operations. Every action goes to the audit record, and the officer can add missing detail within 24 hours. That window depends on regulation and is adjustable.

## What's in the prototype

Three surfaces share one event record, so a decision made in one place shows up in the others.

| Surface | Who | What it does |
|---|---|---|
| **Group dashboard** (`index.html`, `group-detail*.html`) | Command center operator | Group status by colour, list and map views, audit log, urgent broadcast with live roster |
| **Verification queue** (`verification.html`) | Command center operator | Alerts that need a human call, with a required note and a follow-up action |
| **Field app** (`field.html`, PWA prototype) | Field officer, on a phone | Reports, control-center requests and chat, swap, battery and resync, on-duty device health |

### Design decisions: command center

- **Operating flow first, analytics removed.** v1.0 dropped all analytics from the dashboard so the screen answers one question: which group needs me now.
- **No dead ends.** Each alert ends as Confirmed, Unresolved or False alarm. Unresolved comes back at a set time instead of disappearing.
- **A note is required on every decision.** It costs the operator a few seconds and makes the audit log explain why, not just what.
- **Failed follow-ups escalate.** A confirmed issue runs retry, then escalate, so a failed fix is never silent either.
- **Urgent broadcasts show who has not answered.** The operator sends a message to a group and sees a live roster: going with ETA, received, not nearby, no response. Silence is the state that matters most.

Screen-by-screen analysis and swimlane: **[command-center-flow.md](command-center-flow.md)**

### Design decisions: field app

- **Key action points only.** The phone shows what the officer must act on or check (recording, connection, data sync, battery; local save is checked in the manual device check). Connection means the device is on the network. Data sync means its data reached the cloud and the cloud confirmed it. Diagnostic detail stays in the command center.
- **One event record, two views.** A report from the phone is the same record the operator verifies, and its status mirrors back to the officer.
- **The camera's physical switch always wins** over the app's record control.
- **Append-only records.** Officers add to a mission record for 24 hours, then it locks and changes need a formal amendment with sign-off. The window itself is a customer or regulatory choice, so the UI does not expose it.
- **Emergencies are triggered on hardware, not in the app.** A phone button is too slow when it matters. What the app does is make sure everyone hears about it: an urgent broadcast (for example "officer down, 2F") takes over the whole screen, and every member answers in one tap: going with an ETA, not nearby, or received. Answering on the radio is faster, so the operator can log it from the roster and the officer's phone updates itself. Other officers see who is already going, and nobody is locked out when enough units respond.

Screen-by-screen flows and analysis: **[field-app-flow.md](field-app-flow.md)**

## Release notes

| Version | Focus | Status |
|---|---|---|
| v1.0 | Group status overview, list and map, audit log | Done |
| v2.0 | Verification queue: Confirmed, Unresolved, False alarm | Done |
| v3.0 | Field app prototype, starting after onboarding: sign-in, on-duty status, reports, swap, chat, past missions | Done |
| v4.0 | Group page Swap, Resync and Memo write to the same record as the queue (Report and Override already do) | Planning |

## How I used AI to do the product analysis

I treated AI as a team of reviewers, not a writer. I made the product calls.

| Step | What I had AI do | What came out |
|---|---|---|
| Sharpen the idea | Take different stakeholder roles and question the concept | A sharper problem statement: device integrity at the critical moment, not uptime |
| Challenge | Push back on assumptions instead of agreeing | Weak points found early, e.g. whether a failure is a device defect or a "fake online" event |
| Research | Compare how existing products handle the same problem | Checked how existing body-cam products handle emergency alerting before deciding what belongs in the app |
| Simulate | Run a business-case model from angles I chose, to test whether my positioning holds | The finding below |
| Prototype | Build the clickable dashboard, queue and field app | Three connected surfaces on one data model |

**What the simulation said.** I set the detection speed and accuracy assumptions and asked whether the positioning survives a business case.

| Metric (base case) | Value |
|---|---:|
| Median / P90 detection time | 4.0 / 8.1 min |
| Trust score | 85% |
| Conversion rate | 75% |

**Accuracy matters more than speed.** Slow detection cost about 27% of revenue, and only once more than 30% of cases were slow. Dropping auto-detection from 90% to 85% pushed manual catches from 10% to 15% and revenue down about 67%. A slow system creates frustration. One that silently fails destroys trust. That is why the product centres on verification and recovery, not faster alerts.

Assumptions and the full sensitivity analysis: [simulation.md](simulation.md).

**Where I decided, not AI:** native app for production while the prototype is a PWA, minimal data on the phone, the 24-hour edit window as a customer decision, and who signs an amendment.

## Principles

1. **Prevent silent failures before users notice.**
2. **Guide operators through recovery.** Detection alone is not enough.
3. **Make every recovery auditable.**

## About me

I work across IoT hardware, network infrastructure, cloud platforms and user-facing apps. I have led million-scale smart device products, Google Home, Amazon Alexa and Apple Home integrations, European Tier-1 telecom partnerships and networking ODM collaborations.

Most teams treat network diagnostics (L3) and user experience (L7) as separate problems. I connect them, turning hidden failures into observable, diagnosable and recoverable workflows.

---

*Maintainer note: test data lives in `mr-store.js` (browser localStorage). Bump its `?v=` number in every page when it changes. Run `node check-data.js` after changing device data: it checks that the dashboard, group pages, field app and signal history agree.*
