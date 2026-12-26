import { Component, computed, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { startWith, switchMap } from 'rxjs';

/** Message d'erreur d'un champ, affiché une fois le champ visité ou le formulaire envoyé. */
@Component({
  selector: 'app-field-error',
  template: `@if (message(); as text) {
    <span class="invalid">{{ text }}</span>
  }`,
})
export class FieldError {
  readonly control = input.required<AbstractControl>();
  /** Remplace le message par défaut pour une règle, par exemple { max: 'Au plus 3 000 TND.' } */
  readonly messages = input<Record<string, string>>({});

  private readonly change = toSignal(
    toObservable(this.control).pipe(switchMap((control) => control.events.pipe(startWith(null)))),
  );

  protected readonly message = computed(() => {
    this.change();
    const { touched, errors } = this.control();
    if (!touched || !errors) return null;
    const rule = Object.keys(errors)[0];
    return this.messages()[rule] ?? this.fallback(rule, errors[rule]);
  });

  private fallback(rule: string, detail: { min?: number; max?: number }): string {
    switch (rule) {
      case 'required':
        return 'Ce champ est obligatoire.';
      case 'min':
        return `La valeur minimale est ${detail.min}.`;
      case 'max':
        return `La valeur maximale est ${detail.max}.`;
      default:
        return 'Cette valeur n’est pas valide.';
    }
  }
}
