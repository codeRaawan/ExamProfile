# Section & Nested Content Renderer

`DynamicProfileRenderer` renders `DrpeSectionTree` recursively up to `MAX_RENDER_DEPTH = 4` (enforced both in `validateDrpeDocument()` and in the renderer).
- Sections are identified by stable `id`, never by array index.
- Hidden sections (`visible: false`) are omitted on public pages and badged in Studio preview mode.
