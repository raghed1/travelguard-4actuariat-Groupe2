import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

/** Page d'information : accès refusé ou adresse inconnue. */
@Component({
  selector: 'app-message',
  imports: [RouterLink],
  template: `
    <div class="stack">
      <div class="page-head">
        <div>
          <h1>{{ data['heading'] }}</h1>
          <p>{{ data['text'] }}</p>
        </div>
      </div>
      <div><a class="btn" routerLink="/tableau-de-bord">Revenir au tableau de bord</a></div>
    </div>
  `,
})
export class Message {
  protected readonly data = inject(ActivatedRoute).snapshot.data;
}
