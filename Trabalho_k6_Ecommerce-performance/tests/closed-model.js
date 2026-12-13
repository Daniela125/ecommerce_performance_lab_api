import { COMMON_THRESHOLDS, envDuration, envNumber } from '../src/config.js';
import { getProducts, login } from '../src/client.js';
import { runEcommerceFlow } from '../src/flow.js';

const vus = envNumber('VUS', 5);
const rampUp = envDuration('RAMP_UP', '30s');
const hold = envDuration('HOLD', '1m');
const rampDown = envDuration('RAMP_DOWN', '30s');

export const options = {
  scenarios: {
    closed_vus: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: rampUp, target: vus },
        { duration: hold, target: vus },
        { duration: rampDown, target: 0 },
      ],
      gracefulRampDown: '10s',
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
