import { COMMON_THRESHOLDS, envDuration, envNumber } from '../src/config.js';
import { getProducts, login } from '../src/client.js';
import { runEcommerceFlow } from '../src/flow.js';

const startRate = envNumber('START_RATE', 1, 0);
const targetRate = envNumber('TARGET_RATE', 2);
const timeUnit = envDuration('TIME_UNIT', '1s');
const preAllocatedVUs = envNumber('PRE_ALLOCATED_VUS', 10);
const maxVUs = envNumber('MAX_VUS', 30);
const rampUp = envDuration('RAMP_UP', '30s');
const hold = envDuration('HOLD', '1m');
const rampDown = envDuration('RAMP_DOWN', '30s');

if (maxVUs < preAllocatedVUs) {
  throw new Error('MAX_VUS deve ser maior ou igual a PRE_ALLOCATED_VUS.');
}

export const options = {
  scenarios: {
    open_throughput: {
      executor: 'ramping-arrival-rate',
      startRate,
      timeUnit,
      preAllocatedVUs,
      maxVUs,
      stages: [
        { duration: rampUp, target: targetRate },
        { duration: hold, target: targetRate },
        { duration: rampDown, target: 0 },
      ],
      gracefulStop: '30s',
    },
  },
  thresholds: COMMON_THRESHOLDS,
};

export function setup() {
  return { token: login(), productId: getProducts() };
}

export default function (setupData) {
  runEcommerceFlow(setupData);
}
