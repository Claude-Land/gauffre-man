// Gaufre Monsieur — présentation : sert les fichiers statiques de public/.
export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },
};
