import { HttpErrorResponse } from '@angular/common/http';

const BY_STATUS: Record<number, string> = {
  0: 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.',
  400: 'Certaines informations sont incorrectes. Vérifiez le formulaire.',
  401: 'Votre session a expiré. Reconnectez-vous pour continuer.',
  403: 'Votre compte n’a pas accès à cette information.',
  404: 'Cet élément n’existe pas ou a été supprimé.',
  409: 'Action refusée : cet élément existe déjà, est utilisé ailleurs, ou son état ne le permet pas.',
  422: 'Le montant demandé dépasse le plafond de la garantie.',
  504: 'Le serveur ne répond pas. Réessayez dans un instant.',
};

/** Message lisible : celui du microservice s'il existe, sinon une phrase selon le code HTTP. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof HttpErrorResponse))
    return 'Une erreur inattendue est survenue. Réessayez.';
  const message: unknown = error.error?.message;
  if (typeof message === 'string' && message.trim()) return message;
  return (
    BY_STATUS[error.status] ?? 'Le service est momentanément indisponible. Réessayez plus tard.'
  );
}
