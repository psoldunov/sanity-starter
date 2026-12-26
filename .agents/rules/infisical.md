# The Infisical Link Belongs to One Project

The `[infisical]` block in `.ensemblr/settings.toml` links a repository to the Infisical project
whose secrets Ensemblr puts in its scripts and terminals. The block committed here is the
starter's own, marked `project_name = "sanity-starter"`.

**A project created from the starter inherits that block, and with it the starter's Sanity keys.**
Nothing fails: the dev server shows the starter's content, type generation passes, and a write
lands in the starter's production dataset.

## In a new project

This checkout is the starter only when `git remote get-url origin` names
`psoldunov/sanity-starter`. With any other origin, or none, it is a new project. There, before you
run a script or touch Sanity:

1. Look for `project_name = "sanity-starter"` in `.ensemblr/settings.toml`. When it is absent, the
   link is already the project's own and you are done.
2. Delete the whole `[infisical]` block, with its comment.
3. Ask the user to link the new project's own Infisical project in Ensemblr, under Settings, in the
   repository's Secrets pane. That writes a new block. Write the block yourself only when the user
   gives you the project's id.

Done when `.ensemblr/settings.toml` holds either no `[infisical]` block or the new project's own.
