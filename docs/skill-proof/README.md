# Amplify skill proof (AWS Agent Toolkit)

Requirement: proof that the Amplify skill was installed with the AWS Agent Toolkit.

## What was run

On 31 Dec 2026 at 12:45 (Madrid time), AWS CLI v2 (aws-cli/2.44.11) ran the official command:

```bash
aws agent-toolkit add-skill --skill-name aws-amplify
```

Result (exit code 0):

```text
Installed aws-amplify (v3) to Kiro — ~/.kiro/skills.
```

- `terminal-output.txt` is the real terminal capture: CLI version, a credentials check showing no AWS credentials were configured, the catalog metadata for `aws-amplify` (v3), the empty list before installation, the install, and the installed list afterwards.
- `terminal-output.png` is a rendered image of that same capture.
- `installed-skill/` is a copy of the skill files the toolkit downloaded (`SKILL.md` plus 98 reference files). The same copy is committed at `.kiro/skills/aws-amplify/`.

## Notes

- The toolkit installs skills only into the configuration directory of a supported AI coding agent. The first attempt, on a machine with no agent configuration directory, returned `No supported AI coding agents found.` A Kiro configuration directory (`~/.kiro`) was created in an isolated home directory, and the command then installed the skill.
- No AWS credentials or access keys were created or used. Skill download does not require credentials.
- The skill documents Amplify Gen 3 (`amplify.jsonc`, `aws amplifygen3 deploy`), which is the deployment model used by this repository.
