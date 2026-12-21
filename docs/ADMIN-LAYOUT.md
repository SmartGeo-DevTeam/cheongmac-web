# Admin Foundation STEP 08

Use the official shadcn sidebar-07 composition pattern and STEP 07 primitives. No new visual primitives or CSS rules. The protected layout checks authorization before rendering; page-level checks remain. Login and forbidden routes remain outside the shell. Only the implemented dashboard is linked. Breadcrumb and active item currently reflect the sole protected route; extend them when new routes are implemented. Account dropdown uses the existing logout server action. No SQL, environment or dependency changes.

Verify desktop collapse, mobile Sheet, keyboard interaction, logout, direct protected URL, unauthorized accounts, and public-site styling. Do not deploy until integration and security checks pass.

## STEP 08 — Nova demo visual alignment

Match the supplied Base Nova sidebar demo markup where compatible with the existing Radix primitives: zero menu/content gaps, sidebar border and floating ring tokens, medium account labels, open account state, and collapsed header height. Keep existing authentication, routes, and scoped palette. This is a visual adaptation, not a Base UI migration.
