// Static host for Rift City: every request is a file in ./dist.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  }
};
