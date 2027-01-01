import assert from 'node:assert/strict';
import {test} from 'node:test';
import {firstFlow, flowReducer, type Flow, type FlowEvent} from '../src/flow.ts';
import type {Details} from '../src/logic/note.ts';

const product = {hi: 'नींबू का अचार', en: 'Lemon pickle'};
const heard = (details: Partial<Details>, said = 'note'): FlowEvent => ({type: 'heard', note: {said, details}});
const play = (...events: FlowEvent[]) => events.reduce<Flow>(flowReducer, firstFlow);
const last = (flow: Flow) => flow.moments[flow.moments.length - 1];

test('a missing price gets one question, and the answer completes the note', () => {
  const asked = play({type: 'listen'}, heard({product, kgPerWeek: 10}));
  assert.equal(last(asked).step, 'unclear');
  const done = [{type: 'listen'} as const, heard({pricePerKg: 165}, '165')].reduce<Flow>(flowReducer, asked);
  assert.equal(last(done).step, 'readback');
  assert.deepEqual(last(done).note?.details, {product, kgPerWeek: 10, pricePerKg: 165});
});

test('her details stay with the later screens', () => {
  const flow = play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165}), {type: 'confirm'}, {type: 'showBuyers'});
  assert.equal(last(flow).step, 'buyers');
  assert.equal(last(flow).note?.details.pricePerKg, 165);
});

test('saying it again after the read-back starts with nothing', () => {
  const flow = play({type: 'listen'}, heard({product, kgPerWeek: 10, pricePerKg: 165}), {type: 'listen'}, heard({pricePerKg: 200}));
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {pricePerKg: 200});
});

test('cancel goes back to the question with the details kept', () => {
  const flow = play({type: 'listen'}, heard({product}), {type: 'listen'}, {type: 'back'});
  assert.equal(last(flow).step, 'unclear');
  assert.deepEqual(last(flow).note?.details, {product});
});

test('a late answer does nothing after she has cancelled', () => {
  const flow = play({type: 'listen'}, {type: 'back'}, heard({product}));
  assert.equal(last(flow).step, 'start');
});
