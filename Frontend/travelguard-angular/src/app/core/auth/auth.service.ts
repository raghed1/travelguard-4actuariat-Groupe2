import { computed, Injectable, signal } from '@angular/core';
import Keycloak from 'keycloak-js';
import { environment } from '../../../environments/environment';

export type Role = 'CLIENT' | 'GESTIONNAIRE' | 'AGENT' | 'ADMIN';

export interface User {
  /** Champ « sub » du jeton : c'est le clientId des réclamations dans MS3. */
  id: string;
  name: string;
  roles: Role[];
}

const ROLES: Role[] = ['CLIENT', 'GESTIONNAIRE', 'AGENT', 'ADMIN'];

/** Connexion Keycloak (Authorization Code + PKCE). Les droits réels restent vérifiés par le backend. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly keycloak = new Keycloak(environment.keycloak);
  private started?: Promise<void>;

  readonly user = signal<User | null>(null);
  /** Vrai si Keycloak ne répond pas au démarrage. */
  readonly unavailable = signal(false);

  /** Personnel : consulte les dossiers de tous les clients. */
  readonly isStaff = computed(() => this.has('GESTIONNAIRE', 'AGENT', 'ADMIN'));
  /** Gestion des contrats, garanties et destinations, décisions et paiements. */
  readonly isManager = computed(() => this.has('GESTIONNAIRE', 'ADMIN'));
  readonly isAdmin = computed(() => this.has('ADMIN'));

  /** Reprend la session Keycloak si elle existe. Peut être appelée plusieurs fois. */
  init(): Promise<void> {
    this.started ??= this.start().catch(() => this.unavailable.set(true));
    return this.started;
  }

  has(...roles: Role[]): boolean {
    return this.user()?.roles.some((role) => roles.includes(role)) ?? false;
  }

  login(path = '/tableau-de-bord'): Promise<void> {
    return this.keycloak.login({ redirectUri: location.origin + path });
  }

  logout(): Promise<void> {
    return this.keycloak.logout({ redirectUri: location.origin });
  }

  /** Jeton valable au moins 30 secondes, renouvelé si nécessaire. */
  async token(): Promise<string | undefined> {
    await this.init();
    if (!this.keycloak.authenticated) return undefined;
    try {
      await this.keycloak.updateToken(30);
    } catch {
      // La session Keycloak est terminée : on revient sur la même page après connexion
      await this.login(location.pathname + location.search);
    }
    return this.keycloak.token;
  }

  private async start(): Promise<void> {
    // Si le serveur est arrêté, keycloak-js attendrait sans fin : on vérifie d'abord qu'il répond
    const { url, realm } = environment.keycloak;
    await fetch(`${url}/realms/${realm}`, { mode: 'no-cors', signal: AbortSignal.timeout(8000) });

    await this.keycloak.init({
      onLoad: 'check-sso',
      pkceMethod: 'S256',
      checkLoginIframe: false,
      silentCheckSsoRedirectUri: `${location.origin}/silent-check-sso.html`,
    });
    this.readUser();
  }

  private readUser(): void {
    const token = this.keycloak.tokenParsed;
    if (!this.keycloak.authenticated || !token?.sub) return;
    this.user.set({
      id: token.sub,
      name: token['given_name'] ?? token['preferred_username'] ?? 'Utilisateur',
      roles: ROLES.filter((role) => token.realm_access?.roles.includes(role)),
    });
  }
}
