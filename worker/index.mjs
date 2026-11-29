import {handle} from './feedback.mjs';

export default {fetch(request, env) { return handle(request, env); }};
