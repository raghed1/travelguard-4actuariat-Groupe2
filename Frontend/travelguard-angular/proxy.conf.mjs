// En developpement, Angular (4200) relaie /api et /actuator vers la Gateway (8020).
// Le navigateur ne voit qu'une seule origine : aucun reglage CORS n'est necessaire dans la Gateway.
const gateway = {
  target: process.env.GATEWAY_URL ?? 'http://localhost:8020',
  changeOrigin: true,
  configure: (proxy) => {
    // Sans en-tete Origin, les microservices traitent l'appel comme une requete normale, y compris PATCH
    proxy.on('proxyReq', (request) => request.removeHeader('origin'));
  },
};

export default { '/api': gateway, '/actuator': gateway };
