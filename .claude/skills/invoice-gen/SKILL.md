---
name: invoice-gen
description: Generate a professional invoice from project/hours data. Auto-invoked when user says "generate invoice", "create invoice", "bill this client".
model: haiku
context: fork
allowed-tools: Read, Write
---

# Invoice Generator

Generate a professional invoice from `$ARGUMENTS` (client, project, line items, hours/amounts).

## Required Info

- Client name and details
- Project name
- Line items (description + hours x rate, or fixed amounts)
- Payment terms (default: Net 15)

## Output Format (Markdown)

```
INVOICE
Invoice #: INV-YYYYMMDD-001
Date: [today]
Due: [today + payment terms]

From: Parik Ahlawat
[business details from memory if available]

To: [client details]

| Description | Hours | Rate | Amount |
|-------------|-------|------|--------|
| [item] | [hrs] | [rate] | [total] |

Subtotal: $X
Tax: $0 (unless specified)
TOTAL: $X

Payment: Bank transfer or Wise
Terms: Net 15
```

Auto-generates invoice number from date. Ready for PDF conversion.
