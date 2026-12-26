# Field App Flow (draft v0.1)

The mobile companion to the command center. This is a third line next to the dashboard and the verification queue: the **in-field officer's phone**.

## 1. Why this app exists

The data already tells us the gap. In the seed events, the officer "cannot see own camera state" (VQ-2041: the officer radioed "all good" while the frame counter was frozen). The system sees the device, the officer sees the world, and today they only connect by radio. The app closes that loop in both directions:

| Direction | What it does | Where it lands in the command center |
|---|---|---|
| **Field → Control** (proactive) | Officer reports a problem, requests a swap or a battery, or marks an intentional pause | A **manual report** in the verification queue, with the officer as `reportedBy` |
| **Control → Field** (reactive) | Operator asks the officer to check something, dispatches a swap, or asks them to retry a resync | A **request card** in the officer's inbox, tied to the same event ID (VQ-xxxx) |
| **Field ← System** (visibility) | Officer sees their own device's real health, not just "online" | Only key action points: recording, connection, data sync, battery (local save in the manual check). Full detail stays on the web and the command center |

Design rule: **one event record, two views.** The officer and the operator are looking at the same VQ record and the same audit trail. Nothing in the app creates a side channel that the command center cannot see.

## 2. Who uses it

| Role | Needs | Scope in the app |
|---|---|---|
| **Field officer** (device wearer) | Know my device is working, report fast, answer the control center without stopping work | My device, my reports, my inbox |
| **Team leader** (e.g. Alex Muller in the seed memos) | See the team's device health, relay or escalate | Everything above, plus a read-only **Team** tab |

Group membership comes from `DIRECTORY` (officer → device → group → area), so the app needs no new identity model for the prototype.

## 3. Design constraints (the phone is used mid-task)

1. **Glanceable first.** The home screen answers "am I good?" in under 2 seconds: one status colour, three numbers.
2. **Two taps to report.** Anything urgent is reachable from home in two taps. Details are optional and can be added after.
3. **One hand, gloves.** Large targets (min 56 px), no typing required for the common cases. Voice note and canned replies instead.
4. **Offline-tolerant.** Reports queue locally and show "Queued, will send when connected". When the device is offline *because* of the problem, the app prompts a radio fallback.
5. **Never block the mission.** Notifications from the control center are interrupting only when they need action. Everything else is silent. A quiet mode suppresses non-urgent items during a declared incident.
6. **Honest status.** The app shows "Control center is checking" rather than a fake "OK". It never tells the officer a device is fine when the system is unsure.
7. **Minimal data, on purpose.** The phone shows only key action points: what the officer must act on or check. Everything else (signal history, frame counters, channel, confidence, logs) lives on the web dashboard and the command center. The one exception is a short list of today's interruptions on device detail, so the officer knows which stretch was not recorded or not uploaded. If a number would not change what the officer does next, it does not belong on the phone.
8. **Hardware stays the emergency channel.** The app has no SOS / duress button (too slow on a phone). Emergencies are triggered on the radio or camera. The app makes sure every officer sees an urgent broadcast full-screen and answers it (see 5.8).

## 4. Screen map

The app is organised around **missions** (projects) and **devices**. Sign in once, land on the current mission, and scan a device QR any time to lock onto a specific unit.

```mermaid
flowchart TD
  L[F0 Sign in<br/>account + password] --> M[F0b My missions<br/>default: current active mission]
  M --> H[F1 Home<br/>this mission · my device status]

  Q[F8 Find a device<br/>More tab, or the banner when no device is assigned] --> C[F8b Device card<br/>locked device + metadata]
  H --> Q
  C --> R[F3 Report an issue<br/>pre-bound to this device]
  C --> D[F5 Device actions<br/>swap · battery · resync]

  H --> R
  H --> I[F2 Control center inbox]
  H --> D
  H --> T[F6 Team<br/>leader only]
  H --> A[F7 My activity]

  R --> TR[F4 Report tracker]
  I --> TR
  D --> TR
  TR --> A

  I -. request card .-> R
  I -. request card .-> D
```

| # | Screen | Purpose | Key elements |
|---|---|---|---|
| F0 | **Sign in** | Prove the user is a valid in-field member | Account + password. Account must exist as an authorised field member / officer, tied to a team, role and missions. Session is remembered on the device (biometric re-unlock on native). Wrong or disabled account shows a clear message, and the attempt is logged |
| F0b | **My missions** | Show everything this officer is assigned to | List of assigned missions with status (Active · Upcoming · Completed). **Default: opens straight into the current Active mission**, with a back arrow to the full list |
| F1 | **Home: this mission** | Answer "am I good?" for the current mission | Mission name and shift, status banner (Normal · Watch · Action needed), four device indicators (Recording, Connection, Data sync, Battery) for my device (the demo starts after onboarding, see decision 0), pending request banner, then one action group (see 5.7b) |
| F8 | **Find a device** (More tab) | Attach a device that was not assigned at sign-in | Camera scan (or type device ID as fallback), resolves to a device record |
| F8b | **Device card** | Everything about the locked device, as identity not telemetry | Device ID, MAC address, serial, model, firmware, assigned mission / group, current holder, check-out time. Actions: **Check out to me**, **Report issue**, **Swap**, **Return** |
| F2 | **Control center inbox** | Conversation with the operator | Thread per event, structured request cards, canned replies, free text, voice note, read receipts |
| F3 | **Report an issue** | Proactive report to the queue | Device already locked (no need to pick), type picker, urgency, auto-attached snapshot, optional photo or voice, submit |
| F4 | **Report tracker** | Show where my report is | Timeline mirroring the command center states |
| F5 | **Device actions** (from On duty) | Swap, battery check, resync | Step-by-step guided flows, each ending in a logged outcome |
| F6 | **Team** | Leader view | Teammates' device status chips by area, read-only, tap to message |
| F7 | **My activity** | Personal history | My reports and outcomes, swaps, check-ins and check-outs (a field view of the audit log) |

## 5. Flows

### 5.1 F0 · Sign in, missions, and device check-out

```mermaid
flowchart TD
  A[Open app] --> B{Valid session?}
  B -->|No| C[Sign in<br/>account + password]
  C --> D{Valid field member?}
  D -->|No| E[Error shown<br/>attempt logged]
  D -->|Yes| F
  B -->|Yes| F[F0b My missions loaded]
  F --> G[Open current Active mission<br/>→ F1 Home]
  G --> H{Device locked for<br/>this mission?}
  H -->|Yes| K[Show device status]
  H -->|No| I[Prompt: Scan your device QR]
  I --> J[F8 Scan → F8b Device card]
  J --> L{Device valid?}
  L -->|OK| M[Check out to me<br/>logged to control center]
  L -->|Problem| N[See 5.1b]
  M --> P[Auto pre-check ~10 s<br/>battery · recording · upload]
  P --> Q{All pass?}
  Q -->|Yes| K
  Q -->|No| R[Show which failed]
  R --> S{Fix on the spot?}
  S -->|Yes| P
  S -->|No| T[Request swap → F5]
```

Notes:
- **Sign-in is real identity verification.** The account is the officer's field-member account, not a generic login. It determines which team, which missions and which devices they may touch.
- **Landing rule:** the app always opens on the current Active mission. If the officer has more than one Active mission, it opens the most recently used one and shows a switcher at the top.
- Pre-check failures are caught before the mission starts. This is the cheapest place to prevent a silent failure.

### 5.1b F8 · Find a device → lock → act

The demo starts after onboarding: the device is already assigned in the cloud and commissioned to the officer's phone, so it attaches at sign-in. Finding a device is for when that is not the case. It is reached from **More → Find a device** (there is no Scan tab), or from the banner on On duty when no device is attached. Once found, **the app is locked onto that device**: everything after (reports, swap, battery, resync) is bound to it automatically, so the officer never has to type or pick a device ID.

```mermaid
flowchart TD
  A[More → Find a device] --> B[Camera reads QR]
  B --> C{Recognised device?}
  C -->|No| X1[Unknown device<br/>report to control center]
  C -->|Yes| D[F8b Device card<br/>metadata loaded]
  D --> E{Device status}
  E -->|Free, in my group| F[Check out to me]
  E -->|Already registered to someone else,<br/>or another mission| X2[Already registered to its owner<br/>name shown · cannot take · notify control]
  E -->|Already mine| G[Locked on this device]
  F --> G
  G --> H[Report issue]
  G --> I[Swap / battery / resync]
  G --> J[Return device<br/>end of shift]
```

**What the device card shows** (identity and assignment data, kept separate from the three live indicators on home):

| Field | Example |
|---|---|
| Device ID | BWC-B04 |
| MAC address | from device record |
| Serial number / model | from device record |
| Firmware version | from device record |
| Assigned mission and group | Group B |
| Current holder and check-out time | John Acuri · 06:02 |
| Recent issues (last 3) | VQ-2041 · recording stuck · resolved |

This does not break the "minimal data" rule: these are fixed facts about the unit that the officer may be asked to read out or confirm, not live telemetry to interpret. The device card is collapsed by default behind "Device details".

**Edge cases handled:** unknown QR, device already registered to someone else or belonging to another mission or group (the message says who it is registered to, because the cloud knows the owner, whether the device was pre-assigned in the cloud or onboarded by the officer), damaged or unreadable QR (fallback: type the device ID), and no connection (scan still works from a locally cached device list and the check-out is queued).

### 5.2 F3 · Proactive report (field → control)

**Report types** (the six that cover the seed data and the README failure modes):

| Type | Example | Maps to queue kind |
|---|---|---|
| Camera not recording or lens blocked | "Light is off", "lens covered" | Manual report · lens covered / not recording |
| Battery low or won't charge | "Under 15% and I'm 3 h from shift end" | Disconnected · low battery |
| No connection | "Shows offline", signal keeps dropping | Disconnected |
| Not syncing to the cloud | "Upload stalled" | Fake online · no sync |
| Device damaged or lost | Dropped, cracked, missing | Hardware, goes to swap |
| **Intentional pause** (annotation) | "Lowered camera for patient exam" | Annotates an expected gap (VQ-2043 pattern), lowers false alarms |
| Something else | Free text or voice | Manual report · other |

```mermaid
flowchart TD
  H[F1 Home or F8b Device card<br/>device locked] -->|Report issue| T[Pick type<br/>large icons]
  T --> U{Urgency}
  U -->|Need help now| N[Flag as urgent<br/>top of queue]
  U -->|FYI| Y[Normal priority]
  N --> S[Snapshot auto-attached<br/>battery · channel · last upload · area]
  Y --> S
  S --> O[Optional: photo, voice note, text]
  O --> C[Send]
  C --> W{Connected?}
  W -->|Yes| Q[Report enters verification queue<br/>source = manual · reportedBy = officer]
  W -->|No| L[Queued on phone<br/>+ prompt: use radio channel]
  L --> Q
  Q --> TR[F4 Tracker]
```

### 5.3 F2 · Control center conversation (control → field)

Operator actions in the existing queue (call officer, memo, dispatch swap, retry) become **request cards** in the app. The officer answers with one tap where possible.

| Operator action (existing) | Card the officer sees | One-tap responses |
|---|---|---|
| Device check initiated (VQ-2042) | "Control is checking BWC-B07. Is the camera on and is the light steady?" | ✓ Yes · ✕ No · Need help |
| Black feed (VQ-2047) | "We see a black feed. Is the lens covered?" | Yes, fixing now · No, it's clear · Can't talk now |
| Dispatch swap (VQ-2044) | "Swap approved. Meet at A-02 in 6 min." | On my way · Delay 5 min · Can't, reassign |
| Resync / retry | "Please restart your camera, then confirm." | Done · Didn't work |
| Free memo | Text message | Got it · reply |

```mermaid
sequenceDiagram
  autonumber
  participant Sys as System
  participant Op as Operator (queue)
  participant App as Officer app
  Sys->>Op: Anomaly detected (VQ-2047)
  Op->>App: Request card: "Is your lens covered?"
  App-->>Op: Delivered, then Read (receipts)
  App->>Op: Officer taps "Yes, fixing now"
  Op->>Op: Decision recorded: Confirmed, note auto-filled
  Op->>App: Follow-up: "Monitor for 10 min"
  Sys-->>App: Device back to normal
  App-->>Op: Officer confirms resolved
  Note over Sys,App: All steps written to the shared audit log
```

If the officer does not respond in N minutes, the card is marked **No answer** in the command center. That is the same signal the operator saw manually in VQ-2047 ("did not answer on channel 1 for 2 min") and can feed the "Unresolved, check back" timer.

### 5.4 F4 · Report tracker: states mirror the command center

The officer never sees internal jargon, but every state maps one-to-one so the two sides can never disagree.

| Command center state | Officer sees | Next for officer |
|---|---|---|
| Submitted (pending) | **Sent** · waiting for control center | Nothing, or add info |
| In review (operator opened it) | **Control center is looking at it** | May get a request card |
| Confirmed + Dispatch swap | **Confirmed · swap on the way** · ETA | Go to swap flow (F5) |
| Confirmed + Resync | **Confirmed · resync running** | Wait, then confirm |
| Confirmed + Escalate to support | **Confirmed · escalated to support** | Use backup plan if offered |
| Confirmed + Monitor closely | **Confirmed · we're watching it** | Keep working, report if worse |
| Unresolved (next check at HH:MM) | **Still checking · next update at HH:MM** | Be reachable |
| False alarm | **Checked · no problem found** + reason | None. Reason is shown, to build trust. |
| Follow-up failed (retry or escalate) | **First fix didn't work · trying another** | Possibly a swap |
| Resolved | **Closed** | None |

```mermaid
stateDiagram-v2
  [*] --> Sent
  Sent --> InReview: operator opens
  InReview --> Confirmed
  InReview --> Unresolved
  InReview --> FalseAlarm
  Unresolved --> InReview: check-back time
  Confirmed --> FollowUp: swap / resync / escalate
  FollowUp --> Resolved: success
  FollowUp --> Confirmed: failed, retry or escalate
  FalseAlarm --> Resolved
  Resolved --> [*]
```

### 5.5 F5 · Device actions

**Swap device** (either side can start it):

```mermaid
flowchart TD
  A{Started by} -->|Officer requests| B[Reason: battery · fault · damaged · lost]
  A -->|Control dispatches| C[Request card: swap approved]
  B --> D[Control approves in queue]
  D --> E
  C --> E[Show swap point + ETA]
  E --> F[Hand-off: scan OLD device QR]
  F --> G[Scan NEW device QR]
  G --> H[New device pre-check<br/>battery · recording · upload]
  H --> I{Pass?}
  I -->|Yes| J[Swap confirmed<br/>old device flagged for recovery]
  I -->|No| K[Try another unit or escalate]
  J --> L[Audit entry: who, what, when, why]
```

**Battery check:** shows battery and a projected "lasts until" time against the shift end. If it will not make the shift, the primary button is **Request battery pack or swap**, which pre-fills a report of type *Battery*. No typing.

**Resync:** officer taps **Resync**, a progress state runs, success or fail is reported. On fail, **Try again** or **Escalate** (the same two choices the operator has in the verification follow-up block).

### 5.6 F1 · Home states

| State | Trigger | Banner | Primary button |
|---|---|---|---|
| **Normal** | All signals healthy | Green, "Device healthy" | Report issue (secondary) |
| **Watch** | Battery under 20%, or control center checking | Amber, reason shown | Respond / View |
| **Action needed** | Control request waiting, or the system flagged the unit | Red, one line of what to do | The action itself (e.g. "Confirm camera is on") |
| **Offline** | No connection | Grey, "Queued reports will send" | Use radio fallback |

### 5.7 What the phone shows vs. what stays on the web

The home screen carries only key action points: what the officer must act on or check (swap, request a battery pack, or run a manual device check). Detail stays in the command center.

| Shown on the phone (F1) | Display | Why it matters |
|---|---|---|
| **Recording** | ✓ Recording / ✕ Not recording | Not recording means evidence is being lost, swap now |
| **Connection** | ✓ Online / ✕ Offline | The device's own network link. Offline means the command center cannot see it and nothing uploads |
| **Data sync** | ✓ Synced / ⚠ Not syncing | Whether the data was uploaded and the cloud confirmed it. Connected but not syncing for a long time means the device cannot be trusted |
| **Battery** | % plus "lasts until HH:MM" vs. shift end | If it will not last the shift, request a swap or battery pack |
| **Local save** | ✓ Saving on device / ⚠ Not saving | Footage is still safe if the upload stalls; if not, run the manual device check |

| Stays on the web / command center only | Why not on the phone |
|---|---|
| Heartbeat, frame counter, fps, upload KB/s | Operator diagnosis, not an officer decision |
| 45-minute per-signal history (one cell per minute) | Too dense to read mid-task. The phone shows only the list of today's interruptions on device detail |
| Detection confidence, evidence hints | Invites second-guessing |
| Channel, last frame, device logs | Not needed to decide on a swap |
| Group-level status, metrics, audit log | Command center scope |

The snapshot that is auto-attached to a report (battery, channel, last upload) still goes to the command center in the background. The officer just does not have to read it.

### 5.7b On duty layout and device detail

The first screen is built for an officer who has no time to read: **the current situation, the device, and what to do about it.** It fills the screen exactly and has nothing else on it. Components are large so they can be read at a glance and tapped without precision.

**First screen (no scrolling):**

1. **Status banner, the hero:** Normal, Watch or Action needed, with one line saying why.
2. **Device status:** the device ID with a **Details** link, then four large tiles (Recording, Connection, Data sync, Battery) with one word each. They only display state.
3. **Action group:** one large **contextual primary action** that follows the status (Request a swap, Request battery pack or swap, Resume recording when paused, or Check my device now when nothing is wrong), plus three buttons: Check device or Swap / battery (whichever is not primary), Report issue, Control center (call or message).

**Below the fold (scroll down):** the **latest report** first, then Pause recording, the group message line, and **Where I am** (today's area map, last, because the officer already knows where they are).

**First screen** shows Recording, Connection, Data sync and Battery in one card. A problem gets colour, a word and "since HH:MM". It draws no history. The whole card opens device detail.

**Device detail** does not repeat the status of your own device (a scanned device that is not yours shows it). It lists when recording, upload or connection stopped and resumed today. The order is: what happened, open issues with their progress, resolved history, recordings, and device info last. Device detail hides the tab bar and keeps one fixed action bar at the bottom: the main action for the current state, Check device (the full checklist, also when something is wrong), and a more button for report, swap and return. The list, the command center's signal history, the group pages and the dashboard all read one device state (`mr-store.js`), and `node check-data.js` checks that they agree. It then shows the device's identity (model, firmware, MAC, serial, camera switch, who holds it), **recent recordings** (recorded clips, not live view, with upload status), and **issue history** (each item opens its report; a link opens the activity log). The clip list is sample data in the prototype, and clip playback is not built. The command center has no recording view yet, so this is a gap to close on both sides.

### 5.8 Urgent broadcast (full-screen takeover)

The control center sends an urgent broadcast to a group (and optionally an area). It replaces the old ticker, which could not show the whole message.

| Moment | What the officer sees |
|---|---|
| Broadcast arrives | The whole screen turns red, over every page. Full message, sender, time, location and who is already going. It cannot be dismissed without an answer. |
| Needs responders | **I am going** (then pick ETA: 1, 2, 5 or 10 min), **I am not nearby**, or **Received only** |
| Information only | One button: **Received** |
| Answered on the radio instead | Nothing to tap. The operator hears it and logs the reply from the roster, and the takeover closes by itself with "Heard on the radio and logged by the control center". |
| After answering | The takeover shrinks to a red bar above the tab bar (your answer, plus "enough units responding" when set). Tap it to see details or change the answer. |
| Enough units | The control center marks it. Others see "Stand by unless you are already on your way". Nobody is locked out. |
| Not answered | The control center can remind. The takeover shows "Reminder n". |
| Closed | The takeover and bar disappear. The broadcast stays in the group channel history. |

Every answer is stored in the shared record, so the command center sees who has answered (see [command-center-flow.md](command-center-flow.md) 4.6). All of it is written to the audit log.

## 6. How this connects to what already exists

| Existing piece | Field app counterpart |
|---|---|
| Dashboard group status | Home banner uses the same Normal / Watch / Action thresholds, per device |
| Group page: Swap / Resync / memo | F5 flows and the F2 memo card, so quick actions finally have a field end (the group page itself is still not synced with the verification record; that is the v4.0 consolidation) |
| Verification queue: manual report form ("Something look wrong?") | F3 is the field-side author of the same record, with `reportedBy` = officer |
| Decision: Confirmed / Unresolved / False alarm + required note | F4 states, and the note becomes the officer-visible reason |
| Follow-up action + retry / escalate | F5 progress states |
| Audit log (who, what, why) | F7 activity, plus every app action is stamped with the officer as actor |
| Fatigue banner / metrics | New metrics below |

## 7. Metrics this unlocks

- **Manual catch rate by source:** how many failures were caught by an officer report vs auto-detection (the README says this is the most dangerous number).
- **Time to acknowledge:** request card sent → officer response.
- **Time to field-confirmed resolution:** swap dispatched → new device passes pre-check.
- **False alarm reduction** from *Intentional pause* annotations.
- **Pre-check failure rate at shift start:** failures caught before the mission.

## 8. Decisions and open questions

**Decided**

0. **Sign-in and mission model:** officers sign in with an account and password that proves they are a valid in-field member. After sign-in they see all missions assigned to them, and the app **opens on the current Active mission by default**. **The demo starts after onboarding.** The device is already assigned in the cloud and already commissioned to the officer's phone, so it attaches at sign-in with no scan and no pre-check. A real product needs both halves: the **cloud assignment** (which account owns the device) and the **local commissioning** (phone and camera paired over the local link, which the manual device check, local save status and record control depend on). The device's metadata (MAC address and other identity data) loads with it, and reports and actions bind to that device automatically. **Finding a device (scan or typing its ID) is the fallback**, for a swapped or not-yet-onboarded device (see open question 7).

1. **Platform:** the prototype is a **PWA** (fast to build, runs on any phone, no store review). The **production product should be a native app**: faster to operate, and more reliable background push and offline behaviour.
2. **Telemetry on the phone:** only key action points, meaning what the officer must act on or check (recording, connection, data sync, battery; local save in the manual check), not only the swap decision. Connection (network link) and data sync (upload confirmed by the cloud) are separate indicators. Detail stays on the web dashboard and the command center. See 5.7.
3. **No SOS / duress button in the app:** emergencies are triggered on hardware (radio, camera), because a phone button is too slow. The app's job is to make sure everyone hears about it: urgent broadcasts take over the whole screen and every member must answer them (see 5.8).

**Still open**

3b. **Voice reply on the phone?** Not built. The radio is already the fastest voice channel, so a second one in the app adds little. The better answer is the radio-to-control-center link above: the operator logs what they hear. In a real product, push-to-talk metadata or a transcript could do that automatically.

4. **Free-text chat vs structured only?** Recommend structured cards plus short free text. Open chat is a distraction risk and harder to audit.
5. **Privacy:** location is area-level only (from `DIRECTORY`), not GPS tracking, unless the customer asks for more.
6. **Leader permissions:** read-only team view, or can the leader file reports on a teammate's behalf?

7. **Onboarding a new crew member or device (discussion, not built):** onboarding has the two halves above, and the demo skips both. A real officer will not have time to scan while moving. Direction: the app discovers the activated devices nearby and asks "Is this your device?", with the one assigned to the officer first. If it is wrong, the officer picks from the other nearby devices. QR scan stays as the fallback. Open points: how to avoid a wrong match when many cameras sit on a charging rack (make the camera blink when the officer taps), and whether the equipment desk assignment is the source of truth. The tab bar is already four tabs (On duty, Control, Reports, More), with no Scan tab. In the discussed flow a Matter-style bottom sheet pops up ("Is this your device?"), lists only devices that are activated and either assigned to this officer or unassigned in the mission (never other people's devices), then runs a step-by-step provisioning flow.

## 9. Prototype status

The first clickable PWA prototype is [field.html](field.html) (plus `field.webmanifest` and `sw.js`). It reads and writes the same `mr-store.js` as the command center. Built: F0 to F5, F7 and F8 (sign-in, mission list, QR scan with device lock and check-out, pre-check, report, tracker, inbox with request cards, swap / battery / resync, activity). Not built: F6 Team. QR scanning is simulated with sample codes. On a desktop the prototype draws a 402 × 874 pt frame (the iPhone 17 viewport) with Dynamic Island, status bar and home indicator, scaled to fit the window. On a real phone (under 520 px wide) it runs full-screen with no frame and no control panel. On a desktop the prototype control panel sits beside the phone in two columns. A side panel lets one person play the command center.

### Prototype revision 2

- **Sign-in:** biometric sign-in is **required**, not optional: the officer picks **Face ID or Fingerprint** (other methods such as iris can be added later) in **More → Settings** after a first password sign-in, and cannot turn it off. Until it is set up, More shows a "Set up" tag on Settings and the login screen says so. The password stays as backup. **Settings** also holds Change password (current password, new password of at least 8 characters, confirmation; the change is written to the audit log, the password is not). More itself shows **Last login** and the current session time in the account card.
- **On duty (Home tab):** two states. With an active mission: header shows mission, ON DUTY, assigned area and shift. Below it a **group message ticker** (urgent messages scroll in red and need an ACK, otherwise the latest group note), device status (Recording, **Data sync**, Battery), **Check my device now**, and a simplified **My area** map. With no active mission the tab becomes **Missions** and shows the mission list.
- **Check my device:** a manual check over the local link to the camera (local link, recording, **local save**, battery, connection, cloud data sync). It still works when the cloud connection is down, and the result is written to the audit log.
- **Control tab:** the paired control center staff (who and what they handle), each with **Call** and **Message**, a chat thread with an **empty state** and a with-messages state, a read-only **group channel** (empty and with-messages states), and the report request cards.

### Prototype revision 3

- **My missions:** Now, Upcoming, and **Recently ended · open for changes** (with a countdown) in the main list. A **Past missions** row opens the older records, split into Open for changes and Locked. Past records are for checking and verification, so they sit one step deeper.
- **Edit window:** while a mission is open for changes the officer can **add** notes, missed device issues or evidence notes. Additions are stamped and append-only, and never overwrite the original. After the window the record is **locked** and any change needs an **amendment report**. The window length is a customer / regulation decision made at the business level, so it is not configurable or shown in the UI; the prototype hard-codes 24 h.
- **Amendment report:** type (Supplement or Correction), what, why now, device involved, evidence. Sign-off chain: **Group lead → Duty support (only when a device or recording is involved) → Supervisor**. Signers are never the person who handled the original event. Any signer can reject; the original is never changed and the approved amendment sits next to it.
- **Record control (On duty):** pause and resume recording from the app. Pausing needs a **reason** and a resume reminder, is logged, and is visible to the control center. The camera's **physical switch always wins**: if it is OFF the app shows an alert and cannot turn recording back on. This replaces the earlier "Intentional pause" report type.
- **Not built:** the command center side of amendment review (the sign-off is simulated from the prototype panel and written to the shared audit log).

## 10. Original next-step note

Build the clickable PWA prototype as `field.html` (390 px wide, same visual language as the dashboard; production target is native), reading and writing the **same `mr-store.js` store**. The point is to show the loop end to end in one demo:

> Officer taps *Report issue* on the phone → the item appears at the top of the verification queue → the operator decides *Confirmed* with *Dispatch swap* → the officer's phone shows the swap card → the swap completes → the audit log shows both sides.

Release-note slot, now adopted as **v3.0: field app.** The mobile line for officers: proactive reports, control-center requests, guided swap / battery / resync, all on the same event record.
