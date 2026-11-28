# Backend contract completion for frontend integration

> For agentic workers, run tasks with TDD and review. Root owns shared OpenAPI, documentation, verification and Git operations.

**Goal**. Close the API gaps found while comparing K1–K7 with the 25 use cases and provide a handoff frontend can use on the current checkpoint.

**Architecture**. Extend the existing Go handlers and PostgreSQL queries with backward-compatible contracts. Keep versioned writes, exact quantities, tenant checks, and asynchronous worker behavior. Generate OpenAPI from `backend/api/build.py`.

**Spec**. [UC06](../../../chapters/c2/pr-nhom.tex), [UC12/13](../../../backmatter/pl/b-dac-ta-bo-sung.tex), [UC19](../../../chapters/c2/pr-ke-hoach.tex), [UC21](../../../chapters/c2/pr-thong-ke.tex).

## Review focus

- Meal preview and confirmation use the same ordering and exact base quantities. Preview never changes meals or stock and stays scoped to the requested space. Check shortage, different lot IDs sharing expiry, cooked replay and expired-stock handling.
- Filtered consumption uses the same category in both date ranges. Leave unfiltered callers and exports compatible. Define the cooked-meal count as a period-wide metric.
- Pantry aggregates apply to the entire filtered set before pagination. Never add quantities across different dimensions. Keep the current lot-list response and cursor behavior available.
- Discard returns nullable estimated cost using the same proportional rounding as the waste report. Distinguish a zero-priced lot from a lot without price and avoid fractional currency.
- Invite URLs can be made device-reachable with a deployed HTTPS base URL. Check that create and current invite return consistent links and preserve existing expiry and permissions.

## Tasks

### F28 · Preview per-lot cooking deductions

- [x] Add a real HTTP integration test for `GET /it4788/v1/spaces/{sid}/meals/{mealId}/cook-preview` with optional `servings`, planned meal version, deterministic FEFO allocations and shortage. Assert that the preview leaves meal version, lot quantities and movements intact and that confirm matches the preview when stock is unchanged.
- [x] Run the focused test and observe the missing route.
- [x] Implement in the planning module using the stock read port, recipe ingredient scaling and exact quantities. Return `meal`, `servings` and `lines`. Document quantities in base units and the policy for optional ingredients and expired lots.
- [x] Verify the focused test and all existing cooking tests.

### F30 · Filter consumption reports by food category

- [x] Add a real HTTP test showing that `GET …/reports/consumption?categoryId=<UUID>` restricts current and previous totals and returns an empty report for a valid category with no rows. Reject malformed values.
- [x] Run the test and observe that the query currently has no effect.
- [x] Apply a bound category parameter to consumption source rows before both periods are aggregated. Leave the exported reporter interface available to existing callers.
- [x] Run the report and export regression tests.

### F16/F17 · Pantry summary and discard amount

- [x] Add HTTP integration tests for grouped inventory and sorting across pages, and for priced, zero-priced and unpriced discard results. Run each failing behavior before its implementation.
- [x] Add a grouped pantry route or explicit view option, with expiry/name/intake ordering and a cursor, preserving current lot endpoint behavior. Provide a way to fetch lots for a selected food.
- [x] Extend P06 with a nullable cost without removing `remainingQuantity`. Compute and return the result in the transaction that records the discard.
- [x] Run inventory tests with PostgreSQL fixtures.

### F13 · Configurable invite URL

- [x] Add config and HTTP tests for setting an HTTPS `INVITE_BASE_URL`, path and trailing-slash normalization, invalid origins, and matching create/current links. Run the failing tests.
- [x] Wire runtime config through system options into the accounts service. Keep the existing example domain as the development fallback and document the deploy value.
- [x] Run config and invite lifecycle regression tests.

### Publish the handoff and contract

- [x] Regenerate OpenAPI. Validate requests and representative responses against the generated schema. Update the FE handoff and backend progress with verified fields and remaining environment dependencies.
- [x] Run `make verify`, `make integration` and local smoke with isolated fixtures. Check staged and published feature commits and confirm the default branch is `baocao`. Record CI/provider verification separately in `docs/backend/PROGRESS.md`.
