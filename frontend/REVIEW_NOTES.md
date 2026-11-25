# Review Notes

Items that require legal or editorial review before launch.
This file is maintained by the engineering team for the legal sign-off process.

---

## 1. "Your cookie choices" section on the Cookie Notice page

**File:** `src/Pages/Cookies.jsx` (the `CookieChoicesSection` component)

**What was added:** A section titled "Your cookie choices" is appended after the
approved Cookie Notice text on the `/cookies` page. It was added in the page
template (not by editing the approved text). It explains:
- How the bottom banner works and what the three choices mean.
- How to reopen the Cookie settings dialog from the footer at any time.
- That the site honors the browser's Global Privacy Control signal.
- A live table of cookies generated from `src/consent/cookieRegistry.js`.

**Why it was added:** Section 5.7 of the product spec requires this addition.
The table is generated from code, not hand-written, so it stays in sync with
the actual cookies the site sets.

**Action required:** Legal counsel should review the wording of this section and
confirm that it accurately describes the cookie behavior and complies with
applicable law before the site goes live.

---

## 2. `mailto:hr@bladefintechnologies.com` privacy request path

**File:** `src/content/legal/privacy.js` (sections "your-rights" and "contact")

**Current state:** Privacy requests (access, correct, delete) are directed to
`hr@bladefintechnologies.com` via a `mailto:` link.

**Phase 2:** A dedicated privacy request form with a backend endpoint will
replace this. When that work is done, the content in `privacy.js` and the
Privacy Policy wording should be updated to reflect the new process.

---

## 3. Analytics cookie entries in the registry are placeholders

**File:** `src/consent/cookieRegistry.js`

**Current state:** The analytics cookie entries (`_ga`, `_ga_*`) reference
"Google Analytics" as the placeholder provider. The analytics provider has not
been confirmed yet.

**Action required:** Once the analytics provider is chosen:
1. Update the `provider` field in `cookieRegistry.js`.
2. Update the `patterns` array if the cookie names differ from GA4.
3. Update the teardown logic in `src/analytics/index.js`.
4. Update the Cookie Notice copy in `src/content/legal/cookies.js` if needed.
5. Have legal review the updated cookie table.

---

## 4. "Limitation of liability" and "No warranties" in Terms of Use

**File:** `src/content/legal/terms.js`

**Note:** These clauses are reproduced verbatim from the approved copy. Their
adequacy under Washington state law or for the specific services offered by
Bladefin Technologies has not been assessed by this engineering implementation.
Legal counsel should confirm they are appropriate.

---

## 5. International data transfers in Privacy Policy

**File:** `src/content/legal/privacy.js` (section "international-transfers")

**Note:** The Privacy Policy states that data "may be processed" in the US,
Pakistan and Dubai, and that Bladefin "takes steps to protect it consistent
with this policy." No specific transfer mechanism (e.g. Standard Contractual
Clauses, adequacy decision) is mentioned. If visitors from the EU or UK are
expected, legal counsel should assess whether a more specific statement or
mechanism is required under GDPR / UK GDPR.
