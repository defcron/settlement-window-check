# Settlement Window Check

A browser-local and command-line tool for reconciling payment and refund records over a UTC window. It reports each currency separately using integer minor units, detects duplicate IDs and rejects inconsistent refunds.

## Code Olympics Winter 2026

Precision discipline. The implementation and tests were written with OpenAI Codex during the competition window. The tool deliberately avoids currency conversion and payment-provider integrations so its calculations remain reproducible.

## Run

Use Node.js 22 or later.

```sh
node --test ledger.test.mjs
node cli.mjs sample.json 2026-12-20T00:00:00Z 2026-12-21T00:00:00Z
python3 -m http.server 8765 --bind 127.0.0.1
```

Open http://127.0.0.1:8765/ for the browser interface. Records are processed locally. The example is synthetic.

## Input and scope

Provide a JSON array of records with a unique string `id`, `type` of `payment` or `refund`, currency CAD, USD, EUR or GBP, a positive decimal string `amount` with up to two decimal places, and a UTC `at` timestamp with seconds. Refunds require the original payment's `paymentId`. Include payments preceding the window when they have refunds in the window.

The start is inclusive and the end exclusive. Equal timestamps process payments before refunds. Amounts are exact within the supported two-decimal currencies. The tool does not fetch bank data, convert currencies or establish that a payment actually settled.

## Optional review

For a C$300 review of up to three sanitized exports, a discrepancy report and one follow-up check, email [jeremy@jeremycarter.ca](mailto:jeremy@jeremycarter.ca). Confirm scope and timing before work begins. Do not send account credentials or personal payment details.
