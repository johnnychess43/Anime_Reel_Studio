# Security Policy

## Reporting a vulnerability
Please do not disclose security issues publicly. Contact the repository owner privately through GitHub's security advisory reporting flow. Include the affected component, impact, and safe reproduction steps. Do not include real customer data, credentials, access tokens, or private financial information.

## Security expectations
- Keep API keys, service-role keys, signing secrets, database passwords, and private certificates in the deployment platform's secret manager. Never commit them or expose them through `NEXT_PUBLIC_*` variables.
- Use HTTPS in production and rely on the platform/database's managed encryption at rest. Do not invent or roll custom cryptography.
- Use the application's established authentication provider for password storage and session handling. Never store plaintext passwords or reversible password hashes.
- Enforce authorization at the server/API and database Row Level Security (RLS) layers. UI hiding and middleware redirects are not substitutes for data authorization.
- Validate request methods, content types, payload sizes, and all untrusted input. Protect expensive public endpoints with a shared, production-grade rate limiter and provider spending limits.
- Rotate any credential that may have been exposed; deleting it from the current tree does not remove it from Git history.
- Review dependency and static-analysis alerts before merging security changes.
