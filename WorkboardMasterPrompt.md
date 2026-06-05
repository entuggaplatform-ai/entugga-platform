# Master Prompt: Workboard Enhancements & Admin Dashboard

## Task
Refactor the Workboard to enforce a tiered activity structure ("Signal" vs "Additional"), implement a high-fidelity animated analytics engine, and establish an Admin Role with a dedicated employer dashboard.

## Context
- **Project**: Entugga Safaris - Safari Operations Management.
- **Workboard**: Currently located in `app/work-board/page.tsx`. It uses Firestore (`work_activities` collection) and Firebase Storage (`work_evidence`) for tracking.
- **Auth**: Managed via `AuthContext.tsx`, fetching user data from the `users` collection.
- **Aesthetics**: Premium Safari theme (Amber/Dark accents, smooth micro-interactions).

## Issue
- **Activity Structure**: The current board lacks strict sectioning. Needs a "Signal" section (strictly for the top 3 main goals) and an "Additional" section for supplementary tasks.
- **Analytics**: The existing `AnalyticsView` is basic and uses static/mock logic. It needs "WOW" factor animations with bar charts, line graphs, and circular (pie/donut) progress charts.
- **Permissions**: There is no "Admin" level. Employers cannot currently see employee progress, uploaded evidence, or dashboard links in a centralized view.

## Request
1. **Workboard Refinement**:
    - Update `WorkBoardPage` to explicitly separate "Signal" (Main) activities from "Additional".
    - Enforce a limit/fixed slots for 3 "Signal" activities.
    - Style sections distinctly to reflect priority.
2. **Analysis Section**:
    - Completely overhaul `AnalyticsView` in `work-board/page.tsx`.
    - Implement animated SVG or CSS-based charts:
        - **Bar Charts**: For weekly time distribution.
        - **Line/Area Graphs**: For productivity trends.
        - **Circular Progress**: For goal completion percentages.
    - Ensure animations are smooth and feel "premium."
3. **Admin Architecture**:
    - **Logic**: Update `AuthContext.tsx` to identify `isAdmin` from the user document.
    - **Firestore**: Update `firestore.rules` to permit admins to read ALL `work_activities` and `users`.
    - **Dashboard**: Create a new `app/admin/dashboard/page.tsx` that allow admins to:
        - Select an employee from a list.
        - View that employee's specific Workboard stats and analysis.
        - Access links and documents uploaded by that employee.

## Note
- **Consistency**: Keep the "Safari Amber" (#D97706) and "Warm Safari BG" (#f3ead8) palette.
- **Performance**: Use `React.useMemo` for heavy data aggregations.
- **Security**: Do not compromise the security of non-admin data; ensure rules are specific to the `admin` flag.
- **No Placeholders**: Use real data structures (even if empty) instead of static mockups where possible.

## Exemplar
The relevant context is in `app/work-board/page.tsx` and `context/AuthContext.tsx`.

## Persona
You are a Staff Full-Stack Engineer and UI Architect specializing in Next.js, Firestore security, and high-performance data visualizations.

## Format
- Full architectural plan followed by refined code implementations.
- Modular component structure.
- Updated Firestore rules.

## Tone
Professional, architectural, and detail-oriented.
