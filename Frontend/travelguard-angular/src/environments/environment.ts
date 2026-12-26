export const environment = {
  /** Vide : meme origine que l'application, relayee vers la Gateway (voir proxy.conf.mjs). */
  apiUrl: '',
  keycloak: {
    url: 'http://localhost:8180',
    realm: 'travelguard',
    clientId: 'travelguard-front',
  },
};
