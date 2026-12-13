import { check, group, sleep } from 'k6';
import http from 'k6/http';
import { BASE_URL, HTTP_PARAMS, THINK_TIME } from './config.js';
import { SEARCH_CASES } from './data.js';
import { businessSuccessRate, flowDuration, registrationsCreated } from './metrics.js';

function authParams(token) {
  return {
    ...HTTP_PARAMS,
    headers: { ...HTTP_PARAMS.headers, Authorization: `Bearer ${token}` },
  };
}

function checkBusiness(response, assertions, onSuccess) {
  const passed = check(response, assertions);
  businessSuccessRate.add(passed);
  if (passed && onSuccess) onSuccess();
  return passed;
}

function uniqueUser() {
  const salt = Math.random().toString(36).slice(2, 10);
  const unique = `${Date.now()}-${__VU}-${__ITER}-${salt}`;
  return {
    name: `K6 Load ${__VU}-${__ITER}`,
    email: `k6-${unique}@example.test`,
    password: 'K6test!2026',
  };
}

export function runEcommerceFlow(setupData) {
  const startedAt = Date.now();
  const searchCase = SEARCH_CASES[(__VU + __ITER) % SEARCH_CASES.length];
  const params = authParams(setupData.token);

  group('navegação e pesquisa de catálogo', () => {
    const listing = http.get(`${BASE_URL}/products?page=1&limit=10`, HTTP_PARAMS);
    checkBusiness(listing, {
      'listagem de produtos retorna HTTP 200': (res) => res.status === 200,
      'listagem contém itens e paginação': (res) => Array.isArray(res.json('items')) && res.json('page') === 1,
    });

    sleep(THINK_TIME);
    const query = `q=${encodeURIComponent(searchCase.q)}&minPrice=${searchCase.minPrice}&maxPrice=${searchCase.maxPrice}&page=1&limit=10`;
    const search = http.get(`${BASE_URL}/search/products?${query}`, HTTP_PARAMS);
    checkBusiness(search, {
      'busca retorna HTTP 200': (res) => res.status === 200,
      'busca retorna lista paginada': (res) => Array.isArray(res.json('items')) && typeof res.json('total') === 'number',
    });

    sleep(THINK_TIME);
    const stock = http.get(`${BASE_URL}/products/${setupData.productId}/stock`, HTTP_PARAMS);
    checkBusiness(stock, {
      'consulta de estoque retorna HTTP 200': (res) => res.status === 200,
      'estoque pertence ao produto esperado': (res) => res.json('productId') === setupData.productId && typeof res.json('stock') === 'number',
    });
  });

  group('autenticação e cadastro', () => {
    const profile = http.get(`${BASE_URL}/auth/me`, params);
    checkBusiness(profile, {
      'perfil autenticado retorna HTTP 200': (res) => res.status === 200,
      'perfil autenticado contém usuário': (res) => Boolean(res.json('user.id')),
    });

    sleep(THINK_TIME);
    const cart = http.get(`${BASE_URL}/cart`, params);
    checkBusiness(cart, {
      'consulta do carrinho autenticado retorna HTTP 200': (res) => res.status === 200,
      'carrinho contém lista de itens': (res) => Array.isArray(res.json('items')),
    });

    sleep(THINK_TIME);
    const user = uniqueUser();
    const registration = http.post(`${BASE_URL}/auth/register`, JSON.stringify(user), HTTP_PARAMS);
    checkBusiness(registration, {
      'cadastro dinâmico retorna HTTP 201': (res) => res.status === 201,
      'cadastro retorna o e-mail enviado': (res) => res.json('user.email') === user.email,
    }, () => registrationsCreated.add(1));
  });

  flowDuration.add(Date.now() - startedAt);
  sleep(THINK_TIME);
}
