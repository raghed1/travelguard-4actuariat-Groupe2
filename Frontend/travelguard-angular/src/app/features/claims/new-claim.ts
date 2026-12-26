import { DatePipe } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  inject,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, concatMap, from, map, Observable, of, reduce } from 'rxjs';
import { AssuranceService } from '../../core/api/assurance.service';
import { query } from '../../core/api/query';
import { NewDocument, ReclamationService } from '../../core/api/reclamation.service';
import { CLAIM_TYPE, DOCUMENT_TYPE } from '../../core/labels';
import { ClaimType, Contract } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ToastService } from '../../core/ui/toast.service';
import { Empty } from '../../shared/empty';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';
import { RouteLine, Stop } from '../../shared/route-line';
import { TndPipe } from '../../shared/tnd.pipe';
import { ClaimFields, claimForm, claimValue } from './claim-fields';
import { coveredTypes } from './coverage';
import { DocumentForm } from './document-form';

const STEPS = ['Le sinistre', 'Les justificatifs', 'Vérification'];

/** Déclaration en trois étapes. Rien n'est envoyé avant la dernière. */
@Component({
  selector: 'app-new-claim',
  imports: [
    RouterLink,
    DatePipe,
    TndPipe,
    ClaimFields,
    DocumentForm,
    Empty,
    Icon,
    LoadState,
    RouteLine,
  ],
  templateUrl: './new-claim.html',
})
export class NewClaimPage {
  private readonly assurance = inject(AssuranceService);
  private readonly reclamation = inject(ReclamationService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly requested = Number(inject(ActivatedRoute).snapshot.queryParamMap.get('contrat'));

  protected readonly types = CLAIM_TYPE;
  protected readonly documentTypes = DOCUMENT_TYPE;
  protected readonly action = actions();

  protected readonly contracts = query(() => this.assurance.myContracts(), []);
  protected readonly isReady = ready(this.contracts);
  /** Contrats qui permettent une déclaration : actifs, avec une garantie reconnue par MS3. */
  protected readonly usable = computed(() =>
    this.contracts
      .data()
      .filter((contract) => contract.status === 'ACTIVE' && coveredTypes(contract).length > 0),
  );
  protected readonly contract = linkedSignal<Contract | null>(() => {
    const usable = this.usable();
    return (
      usable.find(({ id }) => id === this.requested) ?? (usable.length === 1 ? usable[0] : null)
    );
  });

  protected readonly form = claimForm(() => this.contract());
  protected readonly documents = signal<NewDocument[]>([]);
  private readonly documentForm = viewChild(DocumentForm);
  private readonly heading = viewChild<ElementRef<HTMLElement>>('heading');

  protected readonly step = signal(0);
  protected readonly stepNames = STEPS;
  protected readonly stops = computed<Stop[]>(() =>
    STEPS.map((title, index) => ({
      title,
      state: index < this.step() ? 'done' : index === this.step() ? 'current' : 'todo',
    })),
  );

  protected chooseContract(id: string): void {
    const contract = this.usable().find((item) => item.id === Number(id)) ?? null;
    this.contract.set(contract);
    const { claimType } = this.form.controls;
    if (contract && !coveredTypes(contract).includes(claimType.value as ClaimType)) {
      claimType.setValue('');
    }
    // Les dates et le plafond dépendent du contrat
    this.form.updateValueAndValidity();
  }

  protected next(): void {
    if (this.step() === 0) {
      this.form.markAllAsTouched();
      if (this.form.invalid) return;
    }
    // Un justificatif saisi mais pas encore ajouté ne doit pas être perdu
    const documentForm = this.documentForm();
    if (documentForm?.hasDraft() && !documentForm.submit()) return;
    this.goTo(this.step() + 1);
  }

  protected goTo(step: number): void {
    this.step.set(step);
    setTimeout(() => this.heading()?.nativeElement.focus());
  }

  protected addDocument(document: NewDocument): void {
    this.documents.update((list) => [...list, document]);
  }

  protected removeDocument(index: number): void {
    this.documents.update((list) => list.filter((_, position) => position !== index));
  }

  protected value() {
    return claimValue(this.form);
  }

  protected send(): void {
    const contract = this.contract();
    if (!contract) return;
    this.action.run(
      this.reclamation
        .create({ contractId: contract.id, travelId: contract.travelId, ...this.value() })
        .pipe(concatMap((claim) => this.sendDocuments(claim.id))),
      'Réclamation envoyée.',
      ({ claimId, failed }) => {
        // La réclamation existe déjà : on n'en crée pas une seconde, on complète celle-ci
        if (failed.length > 0) {
          this.toast.error(`À ajouter de nouveau dans la réclamation : ${failed.join(', ')}.`);
        }
        this.router.navigate(['/reclamations', claimId]);
      },
    );
  }

  /** Envoie les justificatifs un par un et renvoie le nom de ceux qui ont échoué. */
  private sendDocuments(claimId: number): Observable<{ claimId: number; failed: string[] }> {
    return from(this.documents()).pipe(
      concatMap((document) =>
        this.reclamation.addDocument(claimId, document).pipe(
          map(() => null),
          catchError(() => of(document.documentName)),
        ),
      ),
      reduce((failed, name) => (name ? [...failed, name] : failed), [] as string[]),
      map((failed) => ({ claimId, failed })),
    );
  }
}
