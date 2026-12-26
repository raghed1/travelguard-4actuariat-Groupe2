import { Component, inject, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NewDocument } from '../../core/api/reclamation.service';
import { DOCUMENT_TYPE, entries } from '../../core/labels';
import { DocumentType } from '../../core/models';
import { filled, webAddress } from '../../core/validators';
import { FieldError } from '../../shared/field-error';

/** Saisie d'un justificatif. MS3 enregistre un lien vers le document, pas le fichier lui-même. */
@Component({
  selector: 'app-document-form',
  imports: [ReactiveFormsModule, FieldError],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="submit()">
      <div class="form-row">
        <div class="field">
          <label for="doc-name">Nom du document</label>
          <input
            id="doc-name"
            formControlName="documentName"
            autocomplete="off"
            placeholder="Facture de la clinique"
            aria-describedby="doc-name-error"
          />
          <app-field-error id="doc-name-error" [control]="form.controls.documentName" />
        </div>
        <div class="field">
          <label for="doc-type">Type</label>
          <select id="doc-type" formControlName="documentType">
            @for (type of types; track type[0]) {
              <option [value]="type[0]">{{ type[1] }}</option>
            }
          </select>
        </div>
      </div>
      <div class="field">
        <label for="doc-url">Lien vers le document</label>
        <input
          id="doc-url"
          type="url"
          inputmode="url"
          formControlName="documentUrl"
          autocomplete="off"
          placeholder="https://drive.google.com/…"
          aria-describedby="doc-url-hint doc-url-error"
        />
        <span class="hint" id="doc-url-hint">
          Déposez le fichier sur votre espace en ligne (Drive, OneDrive…), puis collez son lien de
          partage.
        </span>
        <app-field-error
          id="doc-url-error"
          [control]="form.controls.documentUrl"
          [messages]="{ url: 'Collez un lien complet, qui commence par https://' }"
        />
      </div>
      <div><button class="btn quiet" type="submit">Ajouter le justificatif</button></div>
    </form>
  `,
})
export class DocumentForm {
  readonly added = output<NewDocument>();
  protected readonly types = entries(DOCUMENT_TYPE);

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    documentName: ['', filled],
    documentType: this.fb.control<DocumentType>('INVOICE'),
    documentUrl: ['', [Validators.required, webAddress]],
  });

  /** Vrai si l'utilisateur a commencé une saisie sans l'ajouter. */
  hasDraft(): boolean {
    const { documentName, documentUrl } = this.form.getRawValue();
    return Boolean(documentName.trim() || documentUrl.trim());
  }

  submit(): boolean {
    this.form.markAllAsTouched();
    if (this.form.invalid) return false;
    const { documentName, documentType, documentUrl } = this.form.getRawValue();
    this.added.emit({
      documentName: documentName.trim(),
      documentType,
      documentUrl: documentUrl.trim(),
    });
    this.form.reset();
    return true;
  }
}
