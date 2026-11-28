# TODO

## signup/app.py

- Anyone who knows an address can remove it, or change its role and interest, because the list
  sends no email to prove mailbox control. Fix: send the first email as a confirmation and drop
  addresses that do not confirm, as signup/README.md plans. Raised in the sol-loop review of the
  sign-up (follow-up PR to 112d953).
- The `Origin` fallback in `same_site` compares host and port but not the scheme. It is used
  only when a browser sends no `Sec-Fetch-Site`. Fix: compare the full origin against
  `https://` plus the Host header when behind Caddy. Same review.
