# Integrator Node

[![CircleCI](https://circleci.com/gh/caiquecastro/integrator-node.svg?style=svg)](https://circleci.com/gh/caiquecastro/integrator-node)
[![npm](https://img.shields.io/npm/v/integrator-node.svg)](https://www.npmjs.com/package/integrator-node)

A integration tool between systems, platforms and protocols

## Installation

### CLI

1. `npm install -g integrator-node`.
2. `integrator-node --settings=/home/user/path-to-integrator-manifest-file`

## Processing rows

Add an optional `process` object alongside `source` and `destination` in the JSON
manifest. Each key names a column to transform after fetching the rows and
before sending them to the destination.

```json
{
  "source": { "type": "csv", "options": { "path": "./input.csv" } },
  "process": {
    "id": { "transformation": "uuidGenerate" },
    "admission": {
      "transformation": "dateFormat",
      "parameters": { "format": "DD/MM/YYYY" }
    },
    "approverId": { "transformation": "nullIfEmpty" }
  },
  "destination": { "type": "csv", "options": { "path": "./output.csv" } }
}
```

- `uuidGenerate` adds or replaces the column with a new UUID v4 for each row.
- `dateFormat` formats a JavaScript Date, an ISO date (`2024-02-29`) or an ISO
  timestamp with a time zone in UTC. Use `YYYY`, `MM` and `DD` with spaces,
  slashes, dots or hyphens. The example produces `29/02/2024`. Empty strings
  and nulls pass through.
- `nullIfEmpty` turns an empty string into `null`, preserving `0` and `false`.
  CSV files represent a null as an empty field.

Only `uuidGenerate` adds missing columns. Invalid dates, unknown transformations
or invalid formats stop the integration before any rows are written.

## Contribution

- Ensure all tests pass
- Ensure all code is formatted correctly
- Ensure all code is documented correctly
- Ensure all code is tested correctly
- Ensure all code is performance optimized
- Ensure all code is security optimized
- Ensure all code is maintainable\
- Open a PR

## Roadmap

- Deploy to NPM on CI
- Report integration timing in the end.
- Support to manifest file in YAML and Javascript.
