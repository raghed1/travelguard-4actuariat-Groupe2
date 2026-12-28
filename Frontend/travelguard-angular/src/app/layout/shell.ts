import { Component, computed, inject, signal } from '@angular/core';
import {
  NavigationStart,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
} from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService, Role } from '../core/auth/auth.service';
import { IconName } from '../core/labels';
import { Icon } from '../shared/icon';
import { Logo } from '../shared/logo';

interface NavItem {
  path: string;
  label: string;
  icon: IconName;
}

const ROLE_NAME: Record<Role, string> = {
  CLIENT: 'Client',
  GESTIONNAIRE: 'Gestionnaire',
  AGENT: 'Agent',
  ADMIN: 'Administrateur',
};

/** Cadre de l'espace connecté : navigation selon le rôle et page courante. */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly auth = inject(AuthService);
  protected readonly menuOpen = signal(false);

  protected readonly roleName = computed(() => {
    const roles = this.auth.user()?.roles ?? [];
    return roles.map((role) => ROLE_NAME[role]).join(', ');
  });

  protected readonly nav = computed<NavItem[]>(() => {
    const home: NavItem = { path: '/tableau-de-bord', label: 'Tableau de bord', icon: 'home' };
    const guarantees: NavItem = { path: '/garanties', label: 'Garanties', icon: 'heart' };
    if (!this.auth.isStaff()) {
      return [
        home,
        { path: '/voyages', label: 'Mes voyages', icon: 'plane' },
        { path: '/contrats', label: 'Mes contrats', icon: 'shield' },
        { path: '/reclamations', label: 'Mes réclamations', icon: 'file' },
        { path: '/indemnisations', label: 'Mes indemnisations', icon: 'bank' },
        guarantees,
      ];
    }
    const items: NavItem[] = [
      home,
      { path: '/reclamations', label: 'Réclamations', icon: 'file' },
      { path: '/intelligence-artificielle', label: 'Intelligence artificielle', icon: 'pulse' },
      { path: '/indemnisations', label: 'Indemnisations', icon: 'bank' },
      { path: '/voyages', label: 'Voyages', icon: 'plane' },
    ];
    if (this.auth.isManager()) items.push({ path: '/contrats', label: 'Contrats', icon: 'shield' });
    items.push(guarantees);
    if (this.auth.isManager())
      items.push({ path: '/destinations', label: 'Destinations', icon: 'map' });
    if (this.auth.isAdmin())
      items.push({ path: '/services', label: 'État des services', icon: 'pulse' });
    return items;
  });

  constructor() {
    inject(Router)
      .events.pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.menuOpen.set(false));
  }
}
