# Contributing

Bug reports, examples and fixes are welcome. For a larger change, open an issue first so we can agree on the direction.

```bash
npm install
npm run setup
npm test            # unit tests, no browser needed
npm run typecheck
npm run lint        # `npm run format` fixes formatting
npm run check -- counting
```

Please keep `src/engine` free of Node and browser code, add a test when you change timing or the checks, and use characters and assets you made yourself.
