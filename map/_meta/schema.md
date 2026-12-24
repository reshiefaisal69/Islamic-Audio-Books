# schema.md: the closed set of card types in this map

Every card is markdown with YAML frontmatter.

```yaml
type: object | process   # nothing else
cluster: book | narration | audio | library   # objects only
source: [src/...]        # files the card describes
```

- An **object** card describes a noun with a shape in the code (a type, a record, an API payload).
- A **process** card describes a movement that consumes and produces objects.
- New clusters need at least one real type in `src/` behind them.
