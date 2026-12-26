import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Refuse un texte vide ou composé d'espaces. */
export function filled(control: AbstractControl<string>): ValidationErrors | null {
  return control.value?.trim() ? null : { required: true };
}

/** Compare des dates AAAA-MM-JJ ; une borne vide est ignorée. */
export function dateBetween(min: () => string | null, max: () => string | null): ValidatorFn {
  return (control) => {
    const value: string = control.value;
    if (!value) return null;
    const from = min();
    const to = max();
    if (from && value < from) return { dateMin: from };
    if (to && value > to) return { dateMax: to };
    return null;
  };
}

/** Le lien d'un justificatif doit être une adresse web. */
export function webAddress(control: AbstractControl<string>): ValidationErrors | null {
  const value = control.value?.trim();
  if (!value) return null;
  return /^https?:\/\/\S+$/i.test(value) && URL.canParse(value) ? null : { url: true };
}
