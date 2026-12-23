# AI Competence Validator: two-sided platform design

## 1. Review of the single-user prototype
| Existing part | Decision |
|---|---|
| Scenarios, rubrics, answer keys (content.js, roles.js) | Reused unchanged |
| Scoring engine (engine.js) | Reused. One change: a competency with no signals is "not assessed" and left out of the overall score, so campaigns can use a subset of scenarios |
| Assessment screens | Reused, now fed by an API that strips answer keys |
| Results profile, radar, answer review | Reused in both portals, filtered by permission |
| Browser-only state, single candidate | Replaced by accounts, organisations, campaigns, assignments and attempts |
| Organisation view (static cohort table) | Replaced by the Organization Portal |

## 2. Layers
    Portals (candidate.js, org.js)  ->  api(op, args)  ->  service.js  ->  engine.js
                                             |                 |
                                     demo: in the browser    store: localStorage (demo)
                                     server: POST /api/rpc          data.json (server)

All authorisation lives in service.js. Screens never read the store.

## 3. Information architecture and routes
Public: #home, #signin, #signup-candidate, #signup-org, #method, #join-CODE, #team-CODE, #verify-CODE

Candidate portal: #c-home (assigned assessments by status), #c-assessment-ID (brief, rules, consent),
#c-take-ID (distraction-free runner), #c-result-ID, #c-review-ID, #c-history (history and certificates), #c-profile

Organization portal: #o-home (overview), #o-campaigns, #o-new, #o-campaign-ID, #o-candidates (search and filter),
#o-report-ID, #o-compare, #o-analytics, #o-team, #o-settings, #o-studio

Journeys
- Organization: register, set profile, invite team, create campaign (role, competencies, difficulty, scenarios,
  deadline, time limit, sharing), invite or share link, monitor, review reports, compare, export.
- Candidate: open invitation, register or sign in, read instructions and consent, start, resume, submit,
  see what the organisation shares, keep history and certificates.

## 4. Data model
    User(id, type: candidate|org, name, email, passwordHash, headline)
    Organization(id, name, industry, website)
    Membership(orgId, userId, role: owner|admin|evaluator)          User *-* Organization
    TeamInvite(orgId, email, role, code, status)
    Campaign(id, orgId, name, roleKey, itemIds, competencies, deadline, timeLimit, resume, sharing, linkCode, status)
    Assignment(id, orgId, campaignId, email, candidateId?, code, invitedAt, notes[])   Campaign 1-* Assignment
    Attempt(id, assignmentId, candidateId, answers, startedAt, completedAt, results)     Assignment 1-1 Attempt
    Certificate = derived from a passing Attempt whose campaign shares results

An attempt belongs to the candidate's account. An organisation reaches it only through an assignment with its own orgId.
There is no self-serve practice mode, because reviewing a practice run would reveal sponsored answer keys.

Status: Not Started -> In Progress -> Completed. Expired when the deadline passes or the campaign is
closed first. A one-sitting attempt cannot be reopened; the candidate can still submit what was saved.
When a time limit runs out, saved answers are scored.

## 5. Permissions
| Action | Owner | Admin | Evaluator | Candidate |
|---|:-:|:-:|:-:|:-:|
| View campaigns, candidates, reports, analytics | yes | yes | yes | no |
| Add review notes and a recommendation | yes | yes | yes | no |
| Create and edit campaigns, invite candidates | yes | yes | no | no |
| Export reports and CSV | yes | yes | no | no |
| Invite and remove evaluators | yes | yes | no | no |
| Invite, change and remove admins; change roles | yes | no | no | no |
| Edit organisation profile | yes | yes | no | no |
| Take assessments, see own history | no | no | no | yes |
| See own results | | | | as the campaign allows: full, summary or none |

Rules: the organisation is taken from the signed-in user's membership, never from the request. A record from
another organisation is reported as "not found". Invitation codes are bound to the invited email.

## 6. What is and is not secure
| | Demo (hosted page) | Server (node server.js) |
|---|---|---|
| Accounts | No passwords, pick a sample persona or register a name | Email and password (scrypt), HttpOnly session cookie |
| Tenant isolation | Simulated in one browser | Enforced on the server |
| Answer keys | In the page source | Never sent before submission |
| Shared between devices | No | Yes |

Before production: email verification, password reset, a real database, TLS, audit log, data retention and
consent policy, isolated code execution (containers), proctoring.
