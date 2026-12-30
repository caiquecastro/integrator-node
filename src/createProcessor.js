const { randomUUID } = require('crypto');

function formatDate(value, format, column) {
  if (value == null || value === '') {
    return value;
  }

  let date = value;
  if (typeof value === 'string') {
    const match = /^(\d{4}-\d{2}-\d{2})(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2}))?$/.exec(value);
    // Check the calendar date separately: JS can normalize February 30 to March.
    const day = match && new Date(match[1]);
    if (!day || Number.isNaN(day.getTime()) || !day.toISOString().startsWith(match[1])) {
      throw new Error(`Invalid date in column ${column}`);
    }
    date = new Date(value);
  }
  if (!(date instanceof Date) || Number.isNaN(date.getTime())
    || date.getUTCFullYear() < 0 || date.getUTCFullYear() > 9999) {
    throw new Error(`Invalid date in column ${column}`);
  }

  const [YYYY, MM, DD] = date.toISOString().slice(0, 10).split('-');
  const parts = { YYYY, MM, DD };
  return format.replace(/YYYY|MM|DD/g, (token) => parts[token]);
}

function createTransform(column, rule) {
  switch (rule && rule.transformation) {
    case 'uuidGenerate':
      return () => randomUUID();
    case 'nullIfEmpty':
      return (value) => (value === '' ? null : value);
    case 'dateFormat': {
      const format = rule.parameters && rule.parameters.format;
      if (typeof format !== 'string' || !/^(?:YYYY|MM|DD|[-./ ])+$/.test(format)
        || !/YYYY|MM|DD/.test(format)) {
        throw new Error(`Invalid date format for column ${column}`);
      }
      return (value) => formatDate(value, format, column);
    }
    default:
      throw new Error(`Unknown transformation for column ${column}`);
  }
}

function createProcessor(rules = {}) {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) {
    throw new Error('process must be an object keyed by column name');
  }

  const transforms = Object.entries(rules).map(([column, rule]) => ({
    column,
    transform: createTransform(column, rule),
    generate: rule.transformation === 'uuidGenerate',
  }));
  if (!transforms.length) {
    return (rows) => rows;
  }

  return (rows) => rows.map((row) => {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      throw new Error('Processing requires a source with object rows');
    }
    const updates = transforms
      .filter(({ column, generate }) => generate || Object.hasOwn(row, column))
      .map(({ column, transform }) => [column, transform(row[column])]);
    return { ...row, ...Object.fromEntries(updates) };
  });
}

module.exports = createProcessor;
