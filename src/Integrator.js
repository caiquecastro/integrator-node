const AdapterFactory = require('./AdapterFactory');
const createProcessor = require('./createProcessor');

function validateConfig(config = {}) {
  if (!config.source || !config.destination) {
    throw new Error('It is required to provide source and destination config');
  }

  const { source, destination } = config;

  if (!source.type || !destination.type) {
    throw new Error('It is required to provide source and destination types');
  }

  return config;
}

class Integrator {
  constructor(config) {
    this.config = validateConfig(config);
    this.processRows = createProcessor(this.config.process);

    this.source = AdapterFactory(this.config.source);
    this.destination = AdapterFactory(this.config.destination);
  }

  async run() {
    try {
      const rows = await this.source.fetch();
      return await this.destination.write(this.processRows(rows));
    } finally {
      await Promise.all([this.source.close(), this.destination.close()]);
    }
  }
}

module.exports = Integrator;
