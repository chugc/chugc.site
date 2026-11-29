import {handle as feedback} from './feedback.mjs';
import {serveSite} from './site.mjs';

export default {
  fetch(request, env) {
    return new URL(request.url).pathname === '/api/feedback'
      ? feedback(request, env) : serveSite(request, env);
  },
};
