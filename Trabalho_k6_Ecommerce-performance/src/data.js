import { SharedArray } from 'k6/data';

export const SEARCH_CASES = new SharedArray('search-cases', () =>
  JSON.parse(open('./data/search-cases.json')),
);
