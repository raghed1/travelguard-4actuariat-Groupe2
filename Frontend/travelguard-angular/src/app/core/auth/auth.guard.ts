import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService, Role } from './auth.service';

/**
 * Demande la connexion, puis vérifie le rôle s'il y en a un.
 * Ce contrôle ne fait que guider l'utilisateur : la Gateway et les microservices restent l'autorité.
 */
export function authGuard(...roles: Role[]): CanActivateFn {
  return async (_route, state) => {
    const auth = inject(AuthService);
    const router = inject(Router);
    await auth.init();
    if (!auth.user()) {
      if (auth.unavailable()) return router.createUrlTree(['/']);
      await auth.login(state.url);
      return false;
    }
    return roles.length === 0 || auth.has(...roles) || router.createUrlTree(['/acces-refuse']);
  };
}
