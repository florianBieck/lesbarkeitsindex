# Changesets

A changeset is a note that a pull request should lead to a release. Add one with
`pnpm changeset`: pick any package, the size of the bump (patch, minor or major) and a
sentence for the changelog. A pull request without a changeset releases nothing.

The three packages form one fixed group, so they always carry the same version: the app's.
After a merge to `main`, CI collects the open changesets in a "chore: release" pull request.
Merging that one releases the version. `CLAUDE.md` describes the whole path under CI/CD.
