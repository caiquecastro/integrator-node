const assert = require('assert');
const { t } = require('./helpers');
const Integrator = require('../src/Integrator');

function createIntegrator(process) {
  return new Integrator({
    source: { type: 'csv', options: { path: 'input.csv' } },
    destination: { type: 'csv', options: { path: 'output.csv' } },
    process,
  });
}

describe('Integrator', () => {
  it('It requires source and destination', async () => {
    try {
      const integrator = new Integrator();
      await integrator.run();

      t.fail();
    } catch (err) {
      t.is(err.message, 'It is required to provide source and destination config');
    }
  });

  it('It requires source and destination types', async () => {
    try {
      const integrator = new Integrator({
        source: {},
        destination: {},
      });
      await integrator.run();

      t.fail();
    } catch (err) {
      t.is(err.message, 'It is required to provide source and destination types');
    }
  });

  it('It requires valid type for source and destination', async () => {
    try {
      const integrator = new Integrator({
        source: {
          type: 'invalid',
        },
        destination: {
          type: 'invalid',
        },
      });
      await integrator.run();

      t.fail();
    } catch (err) {
      t.is(err.message, 'Invalid type: invalid');
    }
  });

  it('Processes each row before writing without changing the source', async () => {
    const integrator = createIntegrator({
      id: { transformation: 'uuidGenerate' },
      admission: { transformation: 'dateFormat', parameters: { format: 'DD/MM/YYYY' } },
      approverId: { transformation: 'nullIfEmpty' },
    });
    const rows = [
      { name: 'John', admission: '2024-02-29', approverId: '' },
      { name: 'Mary', admission: '2024-09-01T01:00:00+02:00', approverId: 0 },
    ];
    integrator.source.fetch = async () => rows;
    integrator.destination.write = async (processed) => processed;

    const output = await integrator.run();

    output.forEach(({ id }) => {
      assert.match(id, /^[a-f\d]{8}-[a-f\d]{4}-4[a-f\d]{3}-[89ab][a-f\d]{3}-[a-f\d]{12}$/i);
    });
    assert.notStrictEqual(output[0].id, output[1].id);
    t.deepEqual(output, [
      {
        ...rows[0], id: output[0].id, admission: '29/02/2024', approverId: null,
      },
      { ...rows[1], id: output[1].id, admission: '31/08/2024' },
    ]);
    t.deepEqual(rows[0], { name: 'John', admission: '2024-02-29', approverId: '' });
  });

  it('Leaves missing fields, null dates and non-empty values alone', async () => {
    const integrator = createIntegrator({
      admission: { transformation: 'dateFormat', parameters: { format: 'MM-DD-YYYY' } },
      approved: { transformation: 'nullIfEmpty' },
    });
    integrator.source.fetch = async () => [
      { admission: new Date('2020-01-05'), approved: false },
      { admission: null, approved: 'no' },
      {},
    ];
    integrator.destination.write = async (processed) => processed;

    t.deepEqual(await integrator.run(), [
      { admission: '01-05-2020', approved: false },
      { admission: null, approved: 'no' },
      {},
    ]);
  });

  it('Passes the fetched result straight through without processing rules', async () => {
    const integrator = createIntegrator();
    const rows = [{ id: 'original', value: '' }];
    integrator.source.fetch = async () => rows;
    integrator.destination.write = async (result) => result;

    t.is(await integrator.run(), rows);
  });

  it('Rejects unknown transformations and missing date formats before fetching', () => {
    assert.throws(() => createIntegrator({ id: { transformation: 'unknown' } }), /id/);
    assert.throws(() => createIntegrator({ birth: { transformation: 'dateFormat' } }), /birth/);
  });

  it('Closes both adapters without writing any rows if a date is invalid', async () => {
    const integrator = createIntegrator({
      admission: { transformation: 'dateFormat', parameters: { format: 'YYYY-MM-DD' } },
    });
    const closed = [];
    integrator.source.fetch = async () => [{ admission: '2023-01-01' }, { admission: '2023-02-29' }];
    integrator.destination.write = () => t.fail();
    integrator.source.close = () => closed.push('source');
    integrator.destination.close = () => closed.push('destination');

    await assert.rejects(integrator.run(), /admission/);
    t.deepEqual(closed, ['source', 'destination']);
  });
});
