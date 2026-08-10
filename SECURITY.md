# Security Policy

## Supported version

Security reports currently apply to the latest commit on `main`.

## Reporting

Do not open a public issue containing credentials, private provider responses,
or an exploitable vulnerability. Use GitHub's private vulnerability reporting
for this repository.

## Credential handling

- Credentials are optional and must be supplied at runtime.
- `.env` files are ignored; `.env.example` contains placeholders only.
- Tests use fake providers or injected fetch functions by default.
- Dune access requires both an API key and an explicit saved-query allowlist.
- The project does not implement trade execution, exchange account access,
  wallet signing, or custody.
