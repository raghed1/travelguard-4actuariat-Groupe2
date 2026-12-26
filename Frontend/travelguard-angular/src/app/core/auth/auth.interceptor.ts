import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { from, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';

/** Ajoute le jeton Keycloak aux appels vers la Gateway, et seulement à ceux-là. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const toGateway = ['/api/', '/actuator/'].some((path) =>
    request.url.startsWith(environment.apiUrl + path),
  );
  if (!toGateway) return next(request);
  return from(inject(AuthService).token()).pipe(
    switchMap((token) =>
      next(token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request),
    ),
  );
};
