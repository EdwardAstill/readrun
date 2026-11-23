# Runtime flow

This page explains how readrun turns a folder into an interactive site.

## Serve mode

When you run `rr` or `rr serve`, readrun starts a local server for the selected
folder.

Passing a single `.md` or `.pdf` file indexes only that document and the
containing folder's `.readrun/assets`. It watches that file and `.readrun`,
without scanning or watching sibling projects. Pass the folder instead when
you want its full file navigation and links between documents.

```text
content folder
  -> resolve .readrun/navigation.yaml, .readrun/entry.txt, and .readrun/ignore
  -> scan scoped pages and assets into one immutable snapshot
  -> build a route lookup from that snapshot
  -> serve page assets to one Electron window
  -> watch files, rebuild, and atomically swap the route lookup
  -> notify the connected page runtime
```

The Bun CLI owns both processes: it starts the loopback server, waits for the
native window, and stops the server when the window closes. `--no-open` skips
the Electron process and leaves the server running. The page inside the window is
still a browser-compatible runtime, so the browser-runtime sections below also
describe behavior in the desktop app and in static deployments.

`rr web` selects the platform browser opener instead of Electron and also leaves
the server running until terminal interruption, because an external browser
does not expose a reliable tab-close lifecycle to the CLI.

The server keeps the source folder as the source of truth. `Bun.serve()` starts
once and keeps its port and live connections. File changes are rebuilt in
order; each request observes either the complete old snapshot or the complete
new snapshot, never a partially updated project.

## Static build mode

When you run `rr build` or `rr deploy`, readrun renders the whole site ahead of
time.

```text
content folder
  -> bundle widgets
  -> scan markdown pages
  -> render every page
  -> write _readrun/client.js
  -> write _readrun/client.css
  -> write _readrun/search-index.json
  -> copy project assets
  -> write target-specific site files
```

The output folder is static. It can be served by GitHub Pages, Vercel, Netlify,
or any server that can host HTML, CSS, JavaScript, and assets. `rr build`
defaults to `dist/`; `rr deploy` writes the static output to `site/dist/` in
its repository-root deployment workspace after installing that workspace's
dependencies locally.

Build output owns site artifacts, including GitHub Pages' `.nojekyll` file.
`rr deploy` reuses the same build orchestration, then separately creates or
updates repository-root configuration such as the GitHub Actions workflow,
`vercel.json`, or `netlify.toml`. Password-protected Vercel deployments also
write their prebuilt output to repository-root `.vercel/output/`.

`rr build --project-root=<folder>` can set the repository root independently
of the current directory. The scripts generated in `site/package.json` use
`--project-root=..`, preserving repository-root platform metadata and auth
behavior while they run from `site/`.

## Browser runtime

The browser runtime is loaded by each rendered page. It handles behavior that
cannot be decided at build time:

- Sidebar and table-of-contents interactions
- Theme, layout, and shortcut settings
- In-page search and site search
- Runnable Python blocks
- JSX blocks and bundled widgets
- File viewers that need client-side behavior
- Workspace tabs, split panes, and floating windows
- Scoped feature remounting after in-shell navigation

The workspace uses edcn's React layout components and workspace store. Each
open file runs its existing DOM-based presentation runtime in an independent
document frame. Frames stay mounted outside the changing layout tree, so
moving a tab preserves its browsing context and interactive state.
The first frame reuses the HTML already loaded by the host, avoiding a second
request and server render. The host owns the title bar, navigation rail and
tab strips; document frames do not repeat them. Workspace controls use the
system font. The reading typeface remains independent, with Inter bundled
locally for the default document view.

Within each document, the composition root registers application-scoped
features once and page-scoped features through a single lifecycle. Internal
page links open workspace tabs; live content updates use the document's
existing remount lifecycle. The workspace does not use a framework router.
In serve mode, one live-update connection is shared by all open documents.
Quiet live-update streams stay connected between edits; ordinary HTTP requests
keep their normal idle timeout.

## Python execution

Python runs through local `uv` when available and **Run Python locally** is
enabled; otherwise it uses browser-side Pyodide. Packages are detected from
imports in `[python]` blocks and loaded before execution when possible.

```text
[python] block
  -> scan imports
  -> if "Run Python locally" is off:
       load Pyodide on demand
       install needed packages
       run code in the browser
  -> if "Run Python locally" is on and the server allows it:
       POST code to the local readrun server
       run uv in a temporary folder
  -> render stdout, stderr, figures, and generated files
```

Data files under `.readrun/assets/data/` are made available to Pyodide via
the `/_readrun/files/` endpoint, so code can read local project data in
browser mode. The local `uv` runner copies the same data files into its
temporary working directory as `data/**`.

The local uv switch is enabled by default when `rr serve`, `rr docs`, or
`rr docs-wiki` can find `uv` on the host system. If `uv` is missing,
the settings switch is locked and Python blocks keep using Pyodide.
Local runs use a fresh subprocess each time; Pyodide blocks share a session
within one document frame, retained while switching workspace tabs.

## JSX and widgets

Inline `[jsx]` blocks run directly in the page after React, ReactDOM, Babel,
and Tailwind are loaded.

Source widgets in `.readrun/widgets/*.tsx` are bundled into generated `.jsx`
files by `rr widgets-build`. Those generated files are embedded through the
same `[jsx=...]` syntax as normal script references.

## Remounting

In-shell navigation can replace the current article without a full page reload.
After a page swap, readrun dispatches one remount event. The central lifecycle
disposes every page-scoped feature, then mounts the registered page features
against the new article. Async JSX work receives an abort signal so disposed
pages cannot update later.

This lets the app keep global browser state, such as theme and Pyodide, while
still refreshing page-specific behavior.

## Selection commands

When serving readrun locally on Linux, highlight text in a document and
right-click **Explain with OMP**. A terminal opens with the selected text and
source file's absolute path in OMP's editor. The prompt is a draft: review or
edit it, then press Enter to submit it yourself.

In **Settings → Selection commands**, choose a terminal and the OMP executable,
and add, rename, disable, or remove commands. Prompt templates support
`{selection}` and `{file}`. Click **Save commands** to persist changes across
local readrun projects. Settings are stored in
`$XDG_CONFIG_HOME/readrun/selection-commands.json` (normally
`~/.config/readrun/selection-commands.json`).

Automatic terminal detection supports Kitty, Ghostty, Foot, Alacritty,
GNOME Terminal, Konsole, and `x-terminal-emulator`. OMP must support the
`session_start` extension event and `ctx.ui.setEditorText`. Readrun starts a
fresh interactive session with its draft extension; automatic discovery of
other OMP extensions is disabled for that launch. The temporary draft file
is removed once OMP fills the editor. No prompt is submitted automatically.
Selection commands are unavailable on static exports and remote connections.
