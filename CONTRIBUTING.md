# Contributing to Gully Cricket

Contributions are welcome, including bug reports, documentation improvements, accessibility fixes, and tests. You can use synthetic data for every development and verification workflow.

## Set up your workspace

Install Git, Node.js 22 or newer, npm, and a local MongoDB server. Clone your fork if you plan to open a pull request from it.

```powershell
git clone https://github.com/sehgal20/gully-cricket.git
cd gully-cricket
git switch -c fix/describe-the-change
npm ci --prefix backend
npm ci --prefix frontend
```

Follow the [local configuration guide](README.md#run-locally) to create your ignored `backend/.env` and generate a private JWT secret. Start MongoDB and run the backend and frontend in separate terminals. Use a dedicated test database for workflows that write data. The [demo guide](backend/DEMO-ACCOUNTS.md) documents the seeder’s isolation requirements.

## Report an issue or propose a feature

For an ordinary bug, include the expected behavior, what actually happened, steps to reproduce it, and relevant versions or sanitized screenshots. For a feature, explain the user problem and who would benefit. Open a discussion in an issue before starting a broad change.

Report suspected vulnerabilities privately. Use [GitHub’s security reporting page](https://github.com/sehgal20/gully-cricket/security) if private reporting is enabled. If it is unavailable, contact the maintainer privately and ask for a secure channel before sending details. Keep personal data, credentials, and exploit details out of public issues and pull requests.

## Make and verify a change

- Match the surrounding JavaScript and React conventions. Keep changes focused and put authorization and data validation in the backend.
- Use descriptive names and include meaningful error states. Review changes to score updates, ownership checks, and public response fields carefully.
- Run the frontend build, `node --check` on changed backend JavaScript files, npm audit in both packages, and `git diff --check`. Verify the affected user workflow with synthetic records and report what you ran.
- Commit source files and dependency lockfiles when relevant. Keep `.env` files, credentials, generated builds, dependencies, test exports, and real personal data out of commits. The placeholder `.env.example` files are intended for version control.

## Open a pull request

1. Review your diff and stage only files related to the change.
2. Write a short, imperative commit message such as `Fix spectator updates after reconnect`.
3. Push your topic branch to your fork and open a pull request against the repository’s `main`.
4. Describe why the change is needed, what changed, and how you tested it. Link relevant issues and include sanitized screenshots for visual changes.
