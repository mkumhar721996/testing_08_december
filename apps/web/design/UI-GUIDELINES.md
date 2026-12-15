# UI guidelines

These rules are generated from this system's design choices (direction **calm**,
palette **Ocean**); they hold for every screen. Tokens are referred to by name; their values
live in `tokens.css`.

## Colour

- Every colour is a semantic token: surfaces (`--color-bg`, `--color-surface`,
  `--color-surface-subtle`), text (`--color-fg`, `--color-fg-muted`, `--color-fg-faint`), the brand
  (`--color-primary`, with `--color-on-primary` on it), borders and the status roles. A literal
  colour in a screen breaks dark mode, which swaps only the tokens.
- Status is a role, never a hue: success, warning, danger and info each come as a strong colour, a
  text colour and a soft fill (`--color-danger`, `--color-danger-text`, `--color-danger-soft`).
  Status text goes on its own soft fill, the pairing that is contrast-checked.
- Light and dark are both supported: `tokens.css` follows the system setting and
  `[data-theme="light"]` / `[data-theme="dark"]` pin one. Test a screen in both.
- Charts use `--color-viz-1` to `--color-viz-6` in order, with `--color-on-viz-n` for a label on a
  series; a sixth series is the limit, beyond it group the rest as "Other".

## Typography

- Headings use Inter, body copy Inter, code and ids JetBrains Mono (`--font-family-heading`,
  `--font-family-body`, `--font-family-mono`). The fonts are vendored under `fonts/`; until the
  files are added the declared fallback stack renders.
- Sizes come from the eight-step scale `--font-size-xs` to `--font-size-4xl`: page titles
  `--font-size-3xl`, section headings `--font-size-2xl` or `--font-size-xl`, body `--font-size-md`,
  captions `--font-size-sm`. Skip no more than one step between a title and the text under it.
- Weights are `--font-weight-regular` for text, `--font-weight-medium` for labels and
  `--font-weight-heading` for headings; line height is `--line-height-normal` for text and
  `--line-height-tight` for headings.

## Icons

The icon set is **Outline** (Lucide-style, round caps. The default), drawn at 20px with a 2px stroke: sizes come from `--icon-size-sm`, `--icon-size-md` and `--icon-size-lg`, never a literal.

- Draw an icon with `<svg class="icon"><use href="#i-name"/></svg>` from the sprite in `icons.svg`; it takes the colour of the text around it, so an icon is never given a colour of its own.
- The starter glyphs are `home`, `kanban`, `check`, `cal`, `user`, `users`, `bell`, `search`, `sliders`, `plus`, `filter`, `flag`, `clock`, `tag`, `msg`, `trash`. A screen that needs another asks for a design-system change; it does not draw one-off icons or use emoji.
- An icon-only control (`.btn-icon`) carries an `aria-label` and a tooltip, and only a conventional glyph (search, plus, close, settings) stands without a visible label.
- A decorative icon next to text is `aria-hidden`; a status is never shown by an icon alone, it is paired with text or a `.badge`.
- Licence: Glyph geometry authored for bnts-arc. Style follows Lucide (ISC); no Lucide paths are copied.

## Layout kit

- The shell is **sidebar app shell** (left navigation, header, content); `app-shell.html` is the
  frame and a screen designs only the content inside it. A screen never restyles the shell.
- A screen picks one page template from `layout-templates.html` (this system's default is
  **dashboard grid**: stat cards over a main chart and a side panel), chooses its columns and states, and stays inside
  it. A needed new template is a design-system change, reviewed once.
- Widths and rhythm come from tokens: `.container` follows `--container-sm` to `--container-xl`,
  the page edge is `--page-gutter`, vertical sections sit `--section-gap` apart and related items
  `--density-gap`. Content never grows past `--container-xl`.
- Spacing uses `--space-1` to `--space-10` only. Breakpoints are `--breakpoint-sm` to
  `--breakpoint-xl` (documented values: a media query cannot read a custom property); the shell
  collapses its navigation below 820px behind a menu button.
- Compose pages from the page kit (`.page`, `.page-header`, `.toolbar`, `.page-body`) and the
  layout helpers (`.stack`, `.cluster`, `.grid`, `.split`); do not write a screen's own flex or
  grid rules where one of these does the job.

## Density

- The density is **comfortable** (36 px controls, 44 px rows): controls take `--control-height-md`, table and list rows take `--density-row-height`, cards and panels pad with `--density-padding` and sit `--density-gap` apart. Pick sizes (`.btn-sm`, `.btn-lg`) for hierarchy, never to fix a layout, so the density stays one decision.

## Motion

- Motion is **subtle**: transitions use `--motion-duration-fast`, `--motion-duration-base` or `--motion-duration-slow` with `--motion-easing-standard`, and only on colour, shadow and position. Every animation is switched off under `prefers-reduced-motion`, so none carries information on its own.

## Accessibility

- Text and its background meet WCAG AA in both modes (4.5:1 for text, 3:1 for graphics and the
  focus ring): the pairs above are checked when the system is generated, so use a token pair as
  named and do not tint text or surfaces by hand.
- Focus is always visible: `:focus-visible` draws a ring of `--focus-ring-width` in
  `--color-primary`; do not remove it. A touch target is at least `--control-height-md` tall
  except in dense tables, where the whole row is the target.
- Information never rests on colour alone: a status pairs its colour with text or an icon, and an
  error message sits next to the field that caused it (`.field-error`).

## Content voice

- Plain, reassuring sentences. Say what happened and what to do next; no exclamation marks.
- Sentence case for headings, buttons and labels. A button says the action ("Save changes",
  "Create board"), never "OK" or "Submit"; a destructive one names what goes ("Delete 3 items").
- An empty state says what belongs here and offers the one action that fills it; an error says
  what went wrong in the person's terms and what to try, and never blames them.

<!-- arc:additions (everything below this line is kept on regeneration) -->

## Product navigation and sections

The sidebar in `app-shell.html` holds four sections, in this order; a screen belongs to exactly one.

- **Overview** (`home`, key `overview`): the dashboard grid landing page, because it is where a person starts and returns to.
- **Boards** (`kanban`, key `boards`): board list and the kanban view of each board, because work is organised by board.
- **My tasks** (`check`, key `my-tasks`): the signed-in person's tasks across all boards, because they need one place that answers "what is mine".
- **Settings** (`sliders`, key `settings`): account, workspace and notification preferences, kept last because it is used least.
- Search and Alerts (`search`, `bell`) live in the header as `.btn-icon` controls, not in the sidebar, because they act on every section rather than being one.
- Every screen puts exactly one `<h1>` (its page title, in `.page-title`) inside `<main class="app-content">`, named after its nav section or the item shown, because the shell itself has no heading and assistive technology needs one to orient.
- Only one item carries `aria-current="page"`; a detail screen (a single board or task) keeps its parent item current and shows the trail with `.breadcrumb`, so the person never loses their place.
- A new top-level section is a design-system change that updates the shell first; screens never add nav items of their own, so the shell and this list stay in agreement.

## Imagery and illustration

- The product is data and text first: a screen needs no photography, and a hero photo is never placed inside the app shell, because it competes with the content for attention.
- Where an illustration is used (empty states, onboarding), use one flat, outline-style drawing at the icon stroke weight, coloured only with `--color-primary`, `--color-primary-soft` and `--color-border-strong`, because it then follows light and dark mode with the tokens.
- Keep an illustration within `--container-sm` and centred in `.empty-state`, because a larger one pushes the single action below the fold.
- Photos, where they appear at all (workspace or team pages), use a 16:9 ratio for banners and 4:3 for cards, with `object-fit: cover`, because fixed ratios stop the layout shifting as images load.
- Person avatars use `.avatar`, always circular (`--radius-full`) and 1:1, because a consistent shape reads as "a person" at a glance.
- With no photo, an avatar shows one or two initials on `--color-primary-soft`; never a stock silhouette, because initials are more distinct in a list of assignees.
- A missing image shows `.skeleton` while loading and then a `--color-surface-subtle` block of the same ratio with the matching icon, because the space is reserved and the failure is visible.
- Every meaningful image has alt text describing its content; a decorative one has `alt=""`, because screen-reader users should not hear filler.
- Do not put text over a photo, because contrast cannot be guaranteed in both modes.

## Brand wording

- The product is called "Product" in the shell until a name is set; always write it as one word with a capital initial and never abbreviate it, because the brand mark shows a single letter.
- Use the product's own nouns consistently: **board**, **task**, **column** (not "lane" or "list"), **assignee** (not "owner"), because one word per idea keeps the interface learnable.
- Navigation labels are one or two words in sentence case ("My tasks", not "My Tasks"), because they must fit the sidebar at `--sidebar-width`.
- Task ids and board keys are set in `--font-family-mono`, because they are identifiers to be read exactly and copied.

## Product content voice

- Calm and steady, matching the direction: write "3 tasks are due this week", not "You're behind!", because the product should lower, not raise, the person's stress.
- Address the person as "you" and the team as "your team"; avoid "we" except in support text, because the screen is about their work rather than ours.
- Dates are relative within a week ("Due tomorrow") and absolute after it ("Due 18 Dec"), always with the full date in a tooltip, because relative wording is quicker to scan but ambiguous later.
- Empty states name the section and its single action: "No tasks yet. Add a task to this board" with a **Create task** button, because the next step should be obvious.
- Confirmations are short and past tense ("Task moved to Done"), shown in `.toast`; errors follow the general rule above and say what to try next, because a calm tone needs a way forward.
- Counts and statuses use numerals and the status role's `.badge` ("Overdue", "In review"), never exclamation marks or all caps, because the shouting tone contradicts the calm direction.
