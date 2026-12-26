import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { authInterceptor } from './auth.interceptor';
import { AuthService, Role } from './auth.service';

/** Remplace Keycloak : `roles` null = visiteur non connecté. */
function fakeAuth(roles: Role[] | null, unavailable = false) {
  return {
    init: vi.fn().mockResolvedValue(undefined),
    login: vi.fn().mockResolvedValue(undefined),
    token: vi.fn().mockResolvedValue(roles ? 'jeton' : undefined),
    unavailable: () => unavailable,
    user: () => (roles ? { id: 'sub-1', name: 'Lina', roles } : null),
    has: (...wanted: Role[]) => wanted.some((role) => roles?.includes(role)),
  };
}

describe('authGuard', () => {
  const run = (auth: ReturnType<typeof fakeAuth>, ...roles: Role[]) => {
    TestBed.configureTestingModule({ providers: [{ provide: AuthService, useValue: auth }] });
    return TestBed.runInInjectionContext(() =>
      authGuard(...roles)({} as ActivatedRouteSnapshot, { url: '/voyages' } as RouterStateSnapshot),
    );
  };

  it('envoie un visiteur vers Keycloak, puis le ramène sur la page demandée', async () => {
    const auth = fakeAuth(null);
    expect(await run(auth)).toBe(false);
    expect(auth.login).toHaveBeenCalledWith('/voyages');
  });

  it('revient à l’accueil si Keycloak est arrêté', async () => {
    const auth = fakeAuth(null, true);
    expect(String((await run(auth)) as UrlTree)).toBe('/');
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('laisse passer le bon rôle et refuse les autres', async () => {
    expect(await run(fakeAuth(['CLIENT']), 'CLIENT')).toBe(true);
    TestBed.resetTestingModule();
    expect(String(await run(fakeAuth(['CLIENT']), 'ADMIN'))).toBe('/acces-refuse');
  });
});

describe('authInterceptor', () => {
  it('ajoute le jeton aux appels de la Gateway, jamais ailleurs', async () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: AuthService, useValue: fakeAuth(['CLIENT']) },
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    const http = TestBed.inject(HttpClient);
    const backend = TestBed.inject(HttpTestingController);

    http.get('/api/voyage/api/travels/mine').subscribe();
    http.get('https://exemple.test/api/').subscribe();
    await Promise.resolve();
    await Promise.resolve();

    const gateway = backend.expectOne('/api/voyage/api/travels/mine');
    expect(gateway.request.headers.get('Authorization')).toBe('Bearer jeton');
    const other = backend.expectOne('https://exemple.test/api/');
    expect(other.request.headers.has('Authorization')).toBe(false);
  });
});
