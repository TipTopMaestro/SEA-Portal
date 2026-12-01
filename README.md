# NexusSEA — DNSC Student Esports Academy Portal

NexusSEA is a responsive portal prototype for student registration, membership dues, tryouts, attendance, finance workflows, and account administration.

## Getting started

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`).

Other useful commands:

```bash
npm run build
npm run lint
node --test tests/*.test.js
```

## Sign in and themes

- Choose **Quick Demo Access by Role** on the login page to enter a demo account.
- The header role switcher can change roles to preview permission-specific views, including the Evaluator role.
- Register with a student profile to create an account pending Administrator approval.
- Use the sun/moon button in the signed-in header to switch between Dark and Light themes. The selection is saved in browser storage and stays selected after reload.

## Roles and access

| Role | Main access |
| --- | --- |
| **Administrator** | Manage accounts, approve registrations, assign roles, view audit logs, view membership and finance information, view/export attendance, and view tryouts, approve rosters, and export the tryout queue. Administrators do not manage tryout events or evaluate applicants. |
| **Executive Officer** | View the membership roster, view all tryouts, approve and publish roster proposals, and export tryout data. Can access personal attendance views and use executive finance sign-off and request workflows. Does not have HR, account-role management, or audit access. |
| **Game Manager** | Manage assigned-game tryout events and applicants, evaluate players, build roster proposals, host and scan attendance sessions, and submit/track their own expense requests. Finance access is request-only. |
| **Evaluator** | View assigned tryout events and applicants and submit evaluations for assigned applicants. |
| **Finance Officer** | Manage membership dues, record inflows, and verify, release, or reject disbursement requests. |
| **Member** | View personal membership and dues information, submit payment proof, apply to tryouts, view personal attendance and QR pass, and see published rosters. |

Available routes and actions are filtered by role. Game Managers and Evaluators are additionally limited by assigned game/event scope.

## Using the modules

### Dashboard and profile

The dashboard shows role-specific summaries and links to the relevant work areas. Open **Profile** from the user avatar to review your account details.

### Membership and dues

The standard demo fee is **₱200 per semester**.

**Members**

1. Open **Membership & Dues** and check your dues status.
2. Submit the payment reference and, for GCash, upload a JPG, PNG, or WebP receipt image up to 2 MB.
3. Check back for an officer’s status update.

**Finance Officers**

1. Open the membership roster and find the member.
2. Review their payment reference and attached receipt.
3. Set the status to Paid, Pending, or Unpaid and save.

Administrators and Executive Officers can view the membership roster, but dues verification is a Finance Officer workflow.

### Tryouts and rosters

**Members applying**

1. Open **Tryouts & Evaluation** and choose an open event before its deadline.
2. Fill in the required player details, including in-game name, player ID, current and peak rank, preferred role, and availability.
3. Submit an individual or team application. Team applications must list at least the event’s starting roster size. Tekken 8 applications are individual only.
4. Return to the page to follow application status. Internal evaluation scores and notes are not shown in the member view.

**Game Managers**

1. Create a tryout event for an assigned game. Set its schedule, application deadline, roster size, eligibility requirements, stages, and evaluators.
2. Open applications when the event is ready, then manage the applicant stages and evaluation queue.
3. Evaluate applicants using the game-specific scoring rubric.
4. Build a roster from shortlisted players, assign roles and substitutes, and submit the proposal for approval.

**Administrators and Executive Officers** can view all tryouts and review roster proposals, but cannot create or edit events, advance applicants, assign queues, or submit evaluations. Authorized approvers can approve proposals; approved rosters can then be published and locked.

### Attendance

**Members** can open **QR Attendance → My QR Pass** to display or download their personal QR code. Present it to an officer during an active attendance session, then use personal history to review check-ins.

**Game Managers** can create sessions with a title, type, location, duration, and expected attendance. Session creation displays a success confirmation; it does not generate a separate session QR code. Use the scanner to check in members with their personal QR pass, or use the available manual/demo scanning option.

Administrators can view and export attendance records. Other roles see only the attendance information allowed by their permissions.

### Finance and expense requests

Disbursements use the following workflow:

**Submitted → Finance Verified → Executive Signed → Funds Released**

- **Game Managers** can submit and track their own requests. They cannot view general treasury details, other users’ requests, receipts, or internal approval details. A request’s amount is available in its **View Details** modal.
- **Finance Officers** record inflows, verify requests, release approved funds, and reject requests when appropriate.
- **Executive Officers** can submit requests, review requests for executive sign-off, and reject requests.
- **Administrators** have read-only finance access.

### Accounts and audit

Administrators can open **Accounts & RBAC** to review registrations, edit member profiles, assign roles and game scopes, and manage account status. The **Audit Logs** page is Administrator-only and supports searching and filtering activity.

## Prototype limitations

The current workflows use mock data and browser `localStorage`; data is specific to the browser and may be lost if its stored site data is cleared. Although an Axios client is present, the application’s current module workflows are not connected to a production backend.

Role restrictions are implemented in the client-side interface and are **not a production security boundary**. Do not use this prototype to protect real confidential, financial, or personal data.

## Project structure

```text
src/
├── components/       # Shared UI and module-specific forms/components
├── config/           # Roles, permissions, and route access
├── context/          # Authentication, notifications, and theme state
├── layouts/          # Navbar, sidebar, and protected application shell
├── pages/            # Auth, dashboard, membership, tryouts, attendance, finance, HR, audit
├── services/         # Mock data and localStorage-backed workflows
├── App.jsx           # React Router routes
└── theme.css         # Shared light/dark theme styles
```
