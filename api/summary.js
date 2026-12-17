import { onRequest } from '../functions/api/summary.js';

export default {
  fetch(request) {
    return onRequest({ request, env: process.env });
  }
};