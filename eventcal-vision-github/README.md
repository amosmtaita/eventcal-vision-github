# EventCal Vision • Image to Calendar & .ICS Extractor

A modern, professional web application that extracts calendar event details from images (event flyers, posters, party invitations, conference schedules, meeting notices) using Gemini Vision AI.

Allows you to review and manually edit all extracted details, flags extraction accuracy and confidence, generates a downloadable RFC 5545 `.ics` file, and provides a direct 1-click **Add to Google Calendar** button.

---

## Key Features

1. **Multi-source Image Capture**:
   - **Upload File**: Drag & drop or select PNG, JPG, WEBP, or HEIC files.
   - **Clipboard Paste**: Press `Ctrl+V` / `Cmd+V` anywhere to paste a screenshot directly.
   - **Live Camera**: Built-in webcam & camera viewfinder with device switcher.
   - **Mobile Phone Camera**: Direct native capture using your smartphone's rear camera (`capture="environment"`).
   - **1-Click Demo Samples**: Pre-loaded realistic event flyers (Tech Summit, Live Concert, Charity Gala) for immediate zero-setup testing.

2. **AI Vision Extraction (Duty Rosters, Handwritten Wall Calendars & Flyers)**:
   - Powered by Gemini Vision (`gemini-3.8-flash` / `gemini-2.5-flash` / `gemini-3.7-flash`) with resilient automatic failover and cooldown caching.
   - **Tabular Duty Roster Engine**: Extracts compact shift matrices and deterministically expands weekday/weekend shift codes, overnight shifts, and `24:00` end times, with automatic missing-row verification.
   - **Handwritten Wall Calendar Recognition**: Scans multi-month calendars column-by-column with an explicit blank-month gate, compact tuple output, and a second-pass surgical visual diff audit to distinguish shift codes (e.g. `TD`, `SDs`, `SDf`, `TD²`) and timed handwritten appointments (e.g. `15:30 Dentist`, `14-15 Uhr Team Sync`) without hallucinating entries onto blank days.
   - **Flyers, Posters & Notices**: Detects sessions, checked form boxes, dates, 24-hour times, locations, and URLs.

3. **Quiet Split-View Review Workspace**:
   - **Pinned Top Controls**: Top heading, photo preview column, **Filter entries** bar, and `DATE | TIME | ENTRY` column header stay fixed while scrolling through long schedules.
   - **Instant Post-Read Client-Side Filtering**: Filter already-read entries locally without re-running AI — supports multi-word `AND` queries, comma-separated `OR` queries (e.g. `ND, SD01`), short shift-code word-start matching, time type (`All times`, `Timed only`, `All day only`), `Show only entries to check`, and 1-click **Select only matches**.
   - **Filtered Multi-Edit + 25-Step Undo**: Batch-edit only the currently filtered selected entries — add title prefixes/suffixes, find & replace in titles, toggle All-Day / `09:00–17:00`, set/clear location, **add to** or replace/clear descriptions, and shift dates (`-1`, `+1`, `+7` days) — with full multi-step **Undo** (`Undo` button or `Ctrl+Z` / `Cmd+Z`).
   - **Optional AI Re-Read**: Re-scan the photo with a targeted focus prompt (`ONLY READ ENTRIES FOR` → `Read again`, e.g. *"Brandt"*).

4. **Inline Editing & Accuracy Flags**:
   - Click any row to expand inline fields for Title, Location, Date, Start/End Time, Description, and All-Day toggle.
   - Only genuinely uncertain/illegible cells are flagged (`needs a look`) with concise check notes.

5. **Calendar Export**:
   - **Download `.ics`**: Generates a standards-compliant RFC 5545 `.ics` file containing all selected events (handles all-day and overnight shifts).
   - **Add to Google Calendar**: Opens a pre-filled Google Calendar event template in one click.

---

## Getting Started

### 1. Prerequisites
- Node.js (v18 or newer — zero external npm dependencies required!)
- A Google Gemini API Key (get one from [Google AI Studio](https://aistudio.google.com/apikey))

### 2. Configure Your API Key
Copy `.env.example` to `.env` and add your Gemini API key:

```bash
cp .env.example .env
```

Edit `.env`:
```env
GEMINI_API_KEY=your_gemini_api_key_here
PORT=xxxx
```

*(Alternatively, you can skip `.env` and enter your API key directly in the in-app **Settings** modal — it is stored only in your browser's `localStorage`.)*

### 3. Run the Application
In your terminal:

```bash
npm start
```
*(or `node server.js`)*

The server will display:
```text
============================================================
IMAGE TO GOOGLE CALENDAR & .ICS EXTRACTOR IS RUNNING
============================================================
Local Computer:       http://localhost:xxxx
Phone (Same Wi-Fi):   http://xxx.xxx.x.x:xxxx
------------------------------------------------------------
```

### 4. Open in Browser
- On your computer: visit `http://localhost:xxxx`
- On your smartphone: visit `http://<your-lan-ip>:xxxx` to take photos directly with your phone camera!

---

## Architecture & Step-by-Step Flow

### System Architecture Diagram

```mermaid
flowchart LR
    subgraph Client["Client Layer (Browser / Mobile on LAN)"]
        UI["UI Shell & Layout (index.html, style.css)"]
        ImgCap["Image Capture & Validation (FileReader, >= 200px check)"]
        State["Client State Store (events, filters, 25-step undo stack)"]
        PostFilter["Post-Read Filter Engine (AND/OR query, short-code word-start, Time, Needs check)"]
        MultiEdit["Filtered Multi-Edit Engine (Prefix, Suffix, Replace, Time, Location, Add/Replace Description, Shift Dates)"]
        Export["Calendar Exporter (RFC 5545 .ics Generator & Google Calendar URL)"]
        LocalStore["Browser localStorage (Optional Custom Gemini API Key)"]
    end

    subgraph Server["Backend Layer (server.js — Zero-Dependency Node.js :xxxx)"]
        HTTP["HTTP Router & CORS Guard (localhost, LAN IPv4, Tailscale)"]
        Static["Static Asset Server (public/*, no-cache, traversal guard)"]
        API["POST /api/extract-event (15MB limit, filter sanitizer)"]
        Router["Gemini Model Router (3.8 -> 2.5 -> 3.7 -> latest, 5m cooldown cache)"]
        RosterPipe["Format A: roster_table (Missing-row audit + deterministic weekday/overnight expansion)"]
        WallPipe["Format B: wall_calendar (Compact tuples + surgical diff audit + holiday/ad filter)"]
        EventPipe["Format C: events (Flyers, posters, checkbox notices + continuation)"]
        Norm["Event Sanitizer (24:00->00:00, HH:MM padding, URL & flag cleanup, tokenUsage)"]
    end

    subgraph External["External Services & Targets"]
        Gemini["Google Gemini Vision API (v1beta generateContent, MEDIA_RESOLUTION_HIGH, temp 0)"]
        GCal["Google Calendar Web (calendar.google.com/calendar/render)"]
        CalApp["Calendar Apps (Apple / Outlook / Google .ics Import)"]
    end

    UI --> ImgCap
    LocalStore --> ImgCap
    ImgCap -- "Base64 JSON" --> HTTP
    UI -- "GET static / /api/status" --> HTTP
    HTTP --> Static
    HTTP --> API

    API --> Router
    Router <-- "HTTPS Vision Requests" --> Gemini
    Router --> RosterPipe
    Router --> WallPipe
    Router --> EventPipe
    RosterPipe --> Norm
    WallPipe --> Norm
    EventPipe --> Norm
    Norm -- "Normalized Events + tokenUsage" --> State

    State --> PostFilter
    PostFilter --> MultiEdit
    MultiEdit --> State
    State --> UI
    State --> Export
    Export -- "1-click template URL" --> GCal
    Export -- "Download .ics" --> CalApp
```

### Step-by-Step Application Flow

```mermaid
flowchart TD
    S1["1. User Opens App (Empty State) & Chooses Photo, Camera, or Sample"]
    S2{"2. Image Dimensions >= 200x200?"}
    S2No["Show 'Photo Too Small' Prompt (Retake closer)"]
    S3["3. Clear Stale Filters & Undo History; Show Loading State"]
    S4["4. POST /api/extract-event (Base64 image, mimeType, optional API key)"]
    S5["5. callGeminiVision Pass 1 (MEDIA_RESOLUTION_HIGH, temp 0, bounded thinking)"]
    S6{"6. API Error, 429/503, or Timeout?"}
    S6Retry["Record 5-Min Model Cooldown & Fail Over to Next Flash Model"]
    S6Fail["Return Error -> Show Error State (Settings or Try Again)"]

    S7{"7. Classified documentType?"}

    A1["Format A: roster_table (Compact columns + day-of-week shift rules + date rows)"]
    A2["Audit Missing Dates / Mid-Month Cutoffs (Up to 2 continuation passes if gaps found)"]
    A3["Deterministically Expand All Cells (Exact weekday rules, 24:00->00:00, overnight endDate)"]

    B1["Format B: wall_calendar (Month-by-month hasHandwriting gate + compact tuples)"]
    B2["Pass 2 Surgical Visual Audit (Returns compact remove/update/add patch for blank cells, TD vs SDs/SDf, day-as-time)"]
    B3["Expand Tuples & Strip Pre-Printed Holidays / Sponsor Ads"]

    C1["Format C: events (Flyers, posters, checkbox appointment notices)"]
    C2["Optional Continuation Pass (If hasMore or expectedTotalEvents > count)"]

    S8["8. Uniform Sanitization (Clock normalization, URL validation, clean HIGH/MEDIUM flags, tokenUsage)"]
    S9["9. Render Split Workspace (Sticky Top Bar, Sticky Photo Column, Sticky Filter & Column Header)"]
    S10["10. Instant Post-Read Filtering (Text AND/OR, Short-Code Word-Start, Time Type, Needs Check, Select Only Matches)"]
    S11["11. Review & Edit Entries (Inline Row Accordion OR Full-Pane Filtered Multi-Edit + 25-Step Undo / Ctrl+Z)"]
    S12{"12. Optional Re-Read With AI?"}
    S13["13. Export Selected Entries (Download RFC 5545 .ics OR Add First Entry to Google Calendar)"]

    S1 --> S2
    S2 -- "No" --> S2No
    S2 -- "Yes" --> S3
    S3 --> S4
    S4 --> S5
    S5 --> S6
    S6 -- "Transient & models left" --> S6Retry
    S6Retry --> S5
    S6 -- "Auth error or all failed" --> S6Fail
    S6 -- "Success (Valid JSON)" --> S7

    S7 -- "roster_table" --> A1
    A1 --> A2
    A2 --> A3
    A3 --> S8

    S7 -- "wall_calendar" --> B1
    B1 --> B2
    B2 --> B3
    B3 --> S8

    S7 -- "events" --> C1
    C1 --> C2
    C2 --> S8

    S8 --> S9
    S9 --> S10
    S10 --> S11
    S11 --> S12
    S12 -- "Click 'Read again' with target" --> S4
    S12 -- "Ready to export" --> S13
```

### Runtime Sequence Diagram

```mermaid
sequenceDiagram
    actor User
    participant Browser as Browser (public/app.js)
    participant Server as Node Server (server.js)
    participant Gemini as Gemini Vision API

    User->>Browser: Upload or capture schedule photo
    Browser->>Browser: Read DataURL, check >= 200x200px, reset filters & undo stack
    Browser->>Server: POST /api/extract-event (imageBase64, mimeType)
    Server->>Gemini: Pass 1: High-res image + 3-format structured prompt
    Gemini-->>Server: Compact JSON (roster_table / wall_calendar / events) + usageMetadata

    alt Tabular Roster with missing dates/rows
        Server->>Gemini: Follow-up pass for missing dates only
        Gemini-->>Server: Missing rows JSON
        Server->>Server: Merge rows & expand deterministically by weekday rules
    else Multi-Month Wall Calendar
        Server->>Gemini: Pass 2: Surgical diff audit (check blank cells, TD vs SD, day-as-time)
        Gemini-->>Server: Compact tuple patch (remove, update, add)
        Server->>Server: Apply patch, strip pre-printed noise & expand tuples
    else Flyer / Notice with hasMore
        Server->>Gemini: Continuation pass for remaining events
        Gemini-->>Server: Remaining events JSON
    end

    Server-->>Browser: Sanitized events[] + accuracy + modelUsed + tokenUsage
    Browser->>User: Render pinned workspace & entry list

    Note over User,Browser: Zero API calls below — all instant client-side operations
    User->>Browser: Filter entries ("Brandt ND", "SDs, SDf", Time, Needs Check)
    Browser->>User: Update visible rows & offer "Select only matches"
    User->>Browser: Open Multi-Edit (prefix/suffix/append description/shift dates)
    Browser->>Browser: Snapshot state to 25-step undo stack & mutate filtered selected rows
    User->>Browser: Click "Undo" or Ctrl+Z (optional)
    Browser->>User: Restore previous snapshot cleanly
    User->>Browser: Click "Download .ics" or "Add first entry to Google Calendar"
    Browser->>User: Download RFC 5545 .ics file or open Google Calendar template tab
```
