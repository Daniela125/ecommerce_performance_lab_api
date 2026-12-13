import { check } from 'k6';
import http from 'k6/http';
import { BASE_URL, LOGIN_EMAIL, LOGIN_PASSWORD, HTTP_PARAMS } from './config.js';

export function login() {
  const response = http.post(
    `${BASE_URL}/auth/login`,
    JSON.stringify({ email: LOGIN_EMAIL, password: LOGIN_PASSWORD }),
    HTTP_PARAMS,
  );
  const passed = check(response, {
    'login retorna HTTP 200': (res) => res.status === 200,
    'login retorna token': (res) => Boolean(res.json('token')),
  });

  if (!passed) {
    throw new Error(`Falha no login de setup: HTTP ${response.status}. Confira BASE_URL e credenciais.`);
  }
  return response.json('token');
}

export function getProducts() {
  const response = http.get(`${BASE_URL}/products?page=1&limit=1`, HTTP_PARAMS);
  const valid = check(response, {
    'setup lista produtos com HTTP 200': (res) => res.status === 200,
    'setup recebe ao menos um produto': (res) => Array.isArray(res.json('items')) && res.json('items').length > 0,
  });

  if (!valid) {
    throw new Error(`Falha ao obter produto para o cenário: HTTP ${response.status}.`);
  }
  const items = response.json('items');
  return items[0].id;
}
