# Access inventory

This inventory records repository configuration and the host setup reported by the project owner. It does not claim that Render account settings have been independently verified.

## Identity and token scopes

| Identity | Kind | Scope | Where it lives | Owner | Expiry |
|---|---|---|---|---|---|
| Ain Kay (`ainkay`) | Person | Frontend project responsibility; individual Render membership and role are not configured or verified. Do not use another person's login. | GitHub roster; Render workspace settings must be checked separately. | Ain Kay | No Render grant is recorded; review access when responsibilities change. |
| Katragadda Rishitha (`Rishitha1512`) | Person | Backend project responsibility and secret-rotation owner; individual Render membership and role are not configured or verified. Do not use another person's login. | GitHub roster; Render workspace settings must be checked separately. | Katragadda Rishitha | No Render grant is recorded; review access when responsibilities change. |
| Amit Yohan Horo (`amityohan`) | Person | Backend/integration responsibility and rollback owner; individual Render membership and role are not configured or verified. Do not use another person's login. | GitHub roster; Render workspace settings must be checked separately. | Amit Yohan Horo | No Render grant is recorded; review access when responsibilities change. |
| GitHub Actions `GITHUB_TOKEN` | Machine | `contents: read` only, explicitly scoped for each workflow job. No package-write or deployment permission. | Short-lived token issued to each GitHub Actions job. | Repository maintainers | Expires when the job ends; GitHub also caps its lifetime at 24 hours. |
| Render Git source integration | Machine | Builds from the connected Git repository. The configured integration identity and exact GitHub installation scope are not visible in this repository. | Render service's Git connection. | Render service owner; not identified here. | Managed by Render/GitHub; verify in the host settings. |
| Registry pull token | Machine | None: Render is reported to build from Git, not pull a container image. No `read:packages` token is used or needed in this setup. | Not configured. | Not applicable. | Not applicable. |
| Render deploy hook/key | Machine | No deploy hook/key is referenced by the repository workflows. If a workflow later needs one, store its value only as a GitHub Actions secret, never in the repository. | No secret name or target service was provided; verify in GitHub Actions secrets and Render. | Secret rotation owner: Katragadda Rishitha. | Not verified; revoke or regenerate in Render if exposed. |

## Operational owners

| Operation | Owner |
|---|---|
| Open application logs | Katragadda Rishitha |
| Run a rollback | Amit Yohan Horo |
| Rotate secrets | Katragadda Rishitha |

These are operational assignments, not evidence that the owners currently have Render roles.

## Current host and workflow boundary

- The owner reports that Render builds from Git and that there are no Render account roles configured. Individual host membership therefore remains unverified; do not share an owner's password. Invite each teammate using their own identity and grant only the service access needed for their role.
- The backend is not deployed. The current workflows run checks and build an image; neither workflow deploys an application or publishes the image.
- Because Render builds from Git, there is no image pull from a registry and no package-read token or expiry to report. If the deployment model changes to registry pulls, make the image public or issue a dedicated read-only `read:packages` credential with a recorded expiry.
- No temporary teammate downgrade or restoration is recorded: the host roles needed to make that change were reported as absent. Verify individual memberships and obtain the exact current and temporary roles before performing an access change.
- A Render auto-deploy or a manual laptop deployment could bypass GitHub Actions. The Render auto-deploy setting has not been verified.
- The CI workflow grants `contents: read` at the workflow level and repeats it per job. The image-build workflow also grants only `contents: read` at workflow and job level. Neither uses `write-all` or relies on default token permissions.
