# AI Competence Validator

Two portals (Candidate and Organization) on one assessment engine. Design, data model, routes and
permissions are in ARCHITECTURE.md.

## Run the multi-user server (Node 20 or newer, nothing to install)
    SEED=1 node server.js                              # sample organisations and candidates
    node server.js                                     # empty platform
    ANTHROPIC_API_KEY=your-key SEED=1 node server.js   # live grading and assistant
Open http://localhost:3000. With SEED=1 sample accounts (for example owner@northwind.example or
maya@example.com) use the password demo-pass-2026. Never seed a real deployment.
Data is saved to data.json (set DATA_FILE to move it). Behind HTTPS set SECURE_COOKIE=1.

## Demo mode
Opening index.html without the server runs the same service in the browser with sample personas.
Nothing is shared between devices and there are no passwords.

## Tests
    node tests/validate.js     # scenario content and scoring
    node tests/platform.js     # permissions, tenant isolation and the server
    node tests/samples.js      # sample candidates cover every role

## Not production ready
No email sending or verification, no password reset, JSON file storage, sessions held in memory,
and candidate code is isolated only by a restricted child process. Use containers before real use.
