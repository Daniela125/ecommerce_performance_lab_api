const rawBaseUrl = __ENV.BASE_URL || 'http://localhost:3000';
export const BASE_URL = rawBaseUrl.replace(/\/$/, '');
export const LOGIN_EMAIL = __ENV.LOGIN_EMAIL || 'admin@ecommerce.local';
export const LOGIN_PASSWORD = __ENV.LOGIN_PASSWORD || '123456';
export const THINK_TIME = Math.max(0, Number(__ENV.THINK_TIME === undefined ? 1 : __ENV.THINK_TIME));

export const HTTP_PARAMS = {
  headers: { 'Content-Type': 'application/json' },
  timeout: __ENV.HTTP_TIMEOUT || '30s',
};

export const COMMON_THRESHOLDS = {
  http_req_duration: ['p(95)<2000'],
  http_req_failed: ['rate<0.05'],
  business_success_rate: ['rate>0.90'],
  flow_duration: ['p(95)<10000'],
};

export function envNumber(name, fallback, minimum = 1) {
  const value = Number(__ENV[name] === undefined ? fallback : __ENV[name]);
  if (!Number.isFinite(value) || value < minimum) {
    throw new Error(`${name} precisa ser um número maior ou igual a ${minimum}.`);
  }
  return value;
}

export function envDuration(name, fallback) {
  const value = __ENV[name] || fallback;
  if (!/^\d+(\.\d+)?(ms|s|m|h)$/.test(value)) {
    throw new Error(`${name} deve ser uma duração como 30s ou 1m (recebido: ${value}).`);
  }
  return value;
}
