# Command Center Flow (draft v0.1)

How the command center screens work together, screen by screen, and why they are designed this way. The field-side counterpart is [field-app-flow.md](field-app-flow.md).

## 1. Scope

- **Detection is assumed.** The prototype runs on simulated alerts, each with a type, a confidence score and evidence for and against.
- **What this flow covers:** reading group status, finding the source of risk, verifying with a human decision, responding, and leaving an audit trail.
- **User:** the command center operator (in the prototype, Sammy Leung as reviewer).

## 2. Screen map

| # | Screen | File | Operator's question | Leads to |
|---|---|---|---|---|
| 1 | Group status dashboard | `index.html` | Which group needs me now? | Group page, verification queue |
| 2 | Group page (list or map) | `group-detail*.html` | Which device, and what is wrong with it? | Quick actions, verification |
| 3 | Verification queue | `verification.html` | Is this alert real, and what do I do? | Follow-up action, decision log |
| 3b | Reliability metrics (tab) | `verification.html` | Is detection itself getting worse? | Retune detection or review habits |
| 3c | Decision log (tab) | `verification.html` | Who decided what, and why? | Audit |
| 4 | Urgent broadcast panel (button on every page) | `mr-broadcast.js` | Has everyone seen it, and who is going? | Remind, enough units, close |

`group-detail.html` is Group B. `group-detail-a/c/d/e.html` are the other groups, same layout.

## 3. Swimlane: one alert from detection to audit

```mermaid
sequenceDiagram
  autonumber
  participant D as Device and detection
  participant O as Operator (command center)
  participant S as Shared record (mr-store)
  participant F as Field officer (app)

  D->>S: Alert: type, confidence, evidence
  S->>O: Dashboard ranks the group by risk
  O->>O: Open group page, find the device
  F->>S: Manual report (skips detection)
  S->>O: Enters the same verification queue
  O->>O: Review 45-min signals, system reasoning, memos
  alt Confirmed
    O->>S: Decision plus note, pick follow-up
    S->>F: Request card: swap or resync
    F->>S: Steps completed, new device checked
    S->>O: Follow-up result, retry or escalate if it failed
  else Unresolved
    O->>S: Note plus re-check time
    S->>O: Back in the queue when due
  else False alarm
    O->>S: Note (second-source check if confidence is 80% or more)
  end
  S->>O: Decision log and metrics updated
```

## 4. Screen by screen

### 4.1 Group status dashboard
**Purpose.** Answer one question: which group needs attention first.

- Groups are ordered red, then yellow, then green, with Off groups last. Each card shows abnormal count out of total, a one-line brief and the most recent action with its status.
- Filter by High risk, Medium risk, Normal or Off, with counts. Row and Box views are both available.
- A Verification queue button with a live count sits in the header, so the pending workload is visible without leaving the page.

**Trade-off.** v1.0 removed all analytics so the screen serves the operating flow. Trends and reporting move to the Metrics tab, away from the screen used under pressure.

### 4.2 Group page (list and map)
**Purpose.** Locate the failing device and act on it.

- Device table: personnel, area, connection, channel, recording, battery, sync, then Swap and Resync buttons. A map view shows the same devices by area.
- A side panel for a selected device offers Swap, Resync, Add Field Memo and Audit log.
- Swap and Resync are visually stronger on high-risk rows than on normal rows.

**Trade-offs.**
- Connection and recording are separate columns because "online" is exactly the signal that cannot be trusted alone (the fake-online case).
- Every quick action states that it is written to the audit log before it can be submitted.

**Known gap (v4.0 plan).** Report and Override on this page already write to the shared record. Swap, Resync and Memo do not yet, so a swap done here does not close a queue item. See the release notes in the README.

### 4.3 Verification queue
**Purpose.** Turn a flagged alert into a decision a person stands behind.

- Left: the queue with filters. Right: the detail for the selected alert, with 45-minute signal tracks, system reasoning for and against, memo history and the record for that device.
- The operator picks Confirmed, Unresolved or False alarm. Each needs a written note.
- A manual report form ("Something look wrong?") covers devices the system sees nothing wrong with, so human and field reports enter the same queue.

**Design rules, and why**

| Rule | Why |
|---|---|
| Three explicit outcomes only, no one-click pass | Clearing a queue should never be cheaper than thinking about it |
| Every outcome needs a note | The audit log explains why, not just what |
| Unresolved needs a re-check time and returns when due | "Unresolved" cannot become a quiet way to close an alert |
| High-confidence (80% or more) False alarm needs a second-source check | The system is usually right at that level, so overriding it needs evidence from the officer or footage |
| Fatigue guard after several fast False alarms in a row | Reviewers who clear ambiguous alerts to empty the queue let real failures live |
| Confirmed runs a follow-up, and a failed follow-up retries then escalates | A failed fix must not be silent either |

### 4.4 Reliability metrics
**Purpose.** Show whether detection itself is degrading, not just whether devices are.

- Manual-catch fraction: baseline 10%, red line 15%. This is the key monitoring metric for the screen. Auto-detection rate is its complement (target 90% or more, red line below 85%), so it is not shown separately.
- Slow detections (share over 10 min): red line 30%.
- Each metric appears once: current value and status sit on its trend chart. Queue counts stay in the page header.
- How each number is calculated sits behind an info button on its chart. The review rules below sit behind one next to "Your decision".
- Speed degradation is gradual and recoverable (median 4 min can slip to about 8 min with no revenue impact). Accuracy degradation is a cliff (90% to 85% costs about 67% of revenue). The screen explains this so the operator weights the two correctly.

A rising manual-catch fraction has two possible causes: detection is missing failures, or reviewers are clearing too much. Either way, silent failures are reaching people in the field.

### 4.5 Decision log
**Purpose.** One place that records decisions and reports in order, with who, what and why.

Each entry comes from the shared record, so a report filed on the phone and a decision made here appear as one history.

### 4.6 Urgent broadcast
**Purpose.** Make sure every officer in a group sees an urgent message and answers it, and show the operator who has not. Emergencies themselves are triggered on radios and cameras, not here.

- A red "Urgent broadcast" button sits on every command center page. It opens a side panel.
- **Send:** pick the group and optionally an area, choose Needs responders or Information only, write the message (two presets provided), send.
- **Roster:** every officer in the group with one of four states: Going with ETA, Received, Not nearby, No response. Each row has a **Radio…** menu: if an officer answers on the radio, the operator logs it there (going with ETA, not nearby, received) and the officer's phone updates by itself. The roster tags those answers "radio".
- **Actions:** Remind those who have not answered, mark Enough units, Close.
- The phone side is described in [field-app-flow.md](field-app-flow.md) 5.8.

**Trade-offs.**
- The roster shows *who has not answered*, because silence is the dangerous state, not "not nearby".
- Enough units does not lock out other officers. In an officer-down situation one responder is rarely enough, so the operator decides when to stand others down.
- Radio is the fastest reply, so the operator can log it on the officer's behalf instead of asking the officer to tap twice.
- No free-text reply from officers. Three answers keep it one tap and keep the roster readable at a glance.

## 5. How the field app connects

| Command center | Field app |
|---|---|
| Group status thresholds (Normal, Watch, Action) | Same thresholds, per device, on the on-duty screen |
| Manual report form in the queue | Officer files the same record from the phone |
| Decision plus required note | Status and reason shown back to the officer |
| Follow-up: swap, resync, escalate | Request card and guided steps on the phone |
| Audit log | Every app action is stamped with the officer as actor |
| Urgent broadcast and roster | Full-screen takeover and one-tap answer |

## 6. Open questions

- Should the group page's Swap and Resync create or close a queue item automatically (the v4.0 consolidation)?
- Does the metrics tab need a per-reviewer view, or does that read as surveillance of the operator?
- How should urgent field reports sort in the queue relative to system alerts?
