# Amplify skill proof (AWS Agent Toolkit)

Requirement: proof that the Amplify skill was installed with the AWS Agent Toolkit.

## What was run

On 31 Dec 2026 at 12:45 (Madrid time), AWS CLI v2 (aws-cli/2.44.11) ran the official command:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Result (exit code 0), with the AI coding agent name replaced by a generic description:

```text
Installed aws-amplify (v3) to [AI coding agent] — ~/<ai-agent-config>/skills.
```

- `terminal-output.txt` is the real terminal capture, with the AI coding agent name and its config folder redacted: CLI version, a credentials check showing no AWS credentials were configured, the catalog metadata for `aws-amplify` (v3), the empty list before installation, the install, and the installed list afterwards.
- `terminal-output-redacted.png` is a rendered image of that same capture.
- `installed-skill/` is a copy of the skill files the toolkit downloaded (`SKILL.md` plus 98 reference files). The same copy is also committed in an AI coding agent config folder in this repository.

## Notes

- The toolkit installs skills only into the configuration directory of a supported AI coding agent. The first attempt, on a machine with no agent configuration directory, returned `No supported AI coding agents found.` An AI coding agent config folder was created in an isolated home directory, and the command then installed the skill.
- No AWS credentials or access keys were created or used. Skill download does not require credentials.
- The skill documents Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3 deploy`), which is the deployment model used by this repository.

## Use of the skill after installation

The skill was installed on 31 Dec 2026 at 12:45 (Madrid time). The app had first been published at 11:33 the same day, so the installation by itself is not evidence that the skill guided the build. The changes below were made after 12:45, using the installed skill files.

| When (Madrid time, 31 Dec 2026) | What |
| --- | --- |
| 11:33 | First publication of PymePulse (commit `41a0039`). |
| 12:45 | `aws agent-toolkit add-skill --skill-name aws-amplify` installed aws-amplify v3. |
| 13:15 | New migration `migrations/20261231121515_action_progress_owner_scope.sql` written (file name uses the UTC timestamp, 12:15 UTC). |
| 13:16 | `/api/progress` route, storage fallback and saved 30-day plan progress committed. Commit `5f9931e`, 31 Dec 2026 13:16 Madrid time. |

Guidance followed:

1. `SKILL.md`, "Gen 3 or Gen 2: Decide First": `amplify.jsonc` is present, so the project is Gen 3, and the skill says never to mix the two CLIs. The backend work therefore uses Gen 3 migrations, not a Gen 2 `amplify/` folder.
2. `SKILL.md`, Backend Rules 2 and 4: schema changes are new files in `migrations/`; applied migrations are not edited; tables keep row-level security and grants.
3. `references/backend-migrations-create.md`: 14-digit UTC timestamp file names.
4. `references/backend-postgres-best-practices.md`: index foreign key columns and columns used for filtering.
5. `SKILL.md`, Security Considerations: privileged data access stays on the server.

Result: saved 30-day plan progress per visitor, stored server-side and private to the visitor's HttpOnly cookie. With the managed backend connected it uses the `action_progress` table; until then it uses the local JSON fallback.

Limits, stated honestly: there are no AWS credentials on the machine used, and the skill's local stack requires Docker, which is not installed. The new migration has therefore not been applied to any database, and the live `/api/health` still reports `storage: "local-json"` and `amplifyBackendConfigured: false`. The managed PostgreSQL backend and managed authentication are planned, not live.
