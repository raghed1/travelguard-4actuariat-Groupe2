import { DatePipe } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { environment } from '../../../environments/environment';
import { query } from '../../core/api/query';
import { AuthService } from '../../core/auth/auth.service';
import { RISK_LEVEL } from '../../core/labels';
import { RiskLevel } from '../../core/models';
import { Badge } from '../../shared/badge';
import { LoadState } from '../../shared/load-state';

interface Assessment {
  kind: 'travel' | 'contract' | 'claim';
  id: number;
  date: string;
  level: RiskLevel;
  score: number;
  reasons: string[];
  advice: string[];
}

@Component({
  selector: 'app-assessments',
  imports: [DatePipe, RouterLink, Badge, LoadState],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>Intelligence artificielle</h1>
          <p>Les 100 dernières analyses. Les scores suivent des règles métier et la décision reste humaine.</p>
        </div>
        <button class="btn" [disabled]="results.loading()" (click)="results.reload()">Actualiser</button>
      </div>
      <app-load-state [queries]="[results]" />
      @if (results.loaded()) {
        <div class="row">
          <select aria-label="Type de dossier" #type (change)="kind.set(type.value)">
            <option value="">Tous les dossiers</option>
            <option value="travel">Voyages</option>
            <option value="contract">Contrats</option>
            <option value="claim">Réclamations</option>
          </select>
          <button class="btn quiet" (click)="filter.set('')" [attr.aria-pressed]="!filter()">Tous ({{ group().length }})</button>
          @for (level of levels; track level) {
            <button class="btn quiet" [attr.aria-pressed]="filter() === level" (click)="filter.set(level)">
              {{ labels[level].text }} ({{ count(level) }})
            </button>
          }
        </div>
        @for (a of visible(); track a.kind + a.id) {
          <article class="panel stack-tight" [attr.data-level]="a.level">
            <div class="row">
              <h2>{{ names[a.kind] }} #{{ a.id }}</h2>
              <app-badge [label]="labels[a.level]" />
              <span class="muted">{{ a.date | date:'dd/MM/yyyy · HH:mm' }}</span>
            </div>
            <div class="row">
              <progress aria-label="Score de risque" max="100" [value]="a.score"></progress>
              <strong>{{ a.score }} / 100</strong>
            </div>
            <div class="details">
              <div><strong>Facteurs du score</strong>
                @for (reason of a.reasons; track $index) { <p>{{ reason }}</p> }
              </div>
              <div><strong>Recommandations</strong>
                @for (tip of a.advice; track $index) { <p>{{ tip }}</p> }
              </div>
            </div>
            @if (a.kind === 'claim') {
              <a [routerLink]="['/reclamations', a.id]">Voir la réclamation →</a>
            } @else if (a.kind === 'contract' && auth.isManager()) {
              <a [routerLink]="['/contrats', a.id]">Voir le contrat →</a>
            }
          </article>
        } @empty { <p class="panel">Aucune analyse pour cette sélection.</p> }
      }
    </div>
  `,
  styles: `
    .row { flex-wrap: wrap; }
    select { width: auto; }
    [aria-pressed=true] { background: var(--night); color: white; }
    .details { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr)); gap:1rem; }
    .details p { color:var(--slate); margin-top:.35rem; }
    progress { accent-color:var(--green); width:min(65%,24rem); }
    [data-level=HIGH] progress { accent-color:var(--red); }
    [data-level=MEDIUM] progress { accent-color:var(--amber); }
  `,
})
export class Assessments {
  private readonly http = inject(HttpClient);
  readonly auth = inject(AuthService);
  readonly results = query(() => this.http.get<Assessment[]>(environment.apiUrl + '/api/ai/assessments'), []);
  readonly names = { travel: 'Voyage', contract: 'Contrat', claim: 'Réclamation' };
  readonly labels = RISK_LEVEL;
  readonly levels: RiskLevel[] = ['HIGH', 'MEDIUM', 'LOW'];
  readonly kind = signal('');
  readonly filter = signal('');
  readonly group = computed(() => this.results.data().filter(a => !this.kind() || a.kind === this.kind()));
  readonly visible = computed(() => this.group().filter(a => !this.filter() || a.level === this.filter()));
  count(level: RiskLevel) { return this.group().filter(a => a.level === level).length; }
}
