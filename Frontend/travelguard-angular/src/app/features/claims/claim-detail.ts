import { DatePipe, PercentPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { map, Observable } from 'rxjs';
import { AssuranceService } from '../../core/api/assurance.service';
import { IndemnisationService } from '../../core/api/indemnisation.service';
import { query } from '../../core/api/query';
import { NewDocument, ReclamationService } from '../../core/api/reclamation.service';
import { AuthService } from '../../core/auth/auth.service';
import { CLAIM_STATUS, CLAIM_TYPE, DOCUMENT_TYPE, RISK_LEVEL } from '../../core/labels';
import { Claim, ClaimHistory, Compensation, Contract } from '../../core/models';
import { actions } from '../../core/ui/action';
import { ConfirmService } from '../../core/ui/confirm.service';
import { Badge } from '../../shared/badge';
import { ClientRefPipe } from '../../shared/client-ref.pipe';
import { Dialog } from '../../shared/dialog';
import { Icon } from '../../shared/icon';
import { LoadState, ready } from '../../shared/load-state';
import { RouteLine } from '../../shared/route-line';
import { TndPipe } from '../../shared/tnd.pipe';
import { ClaimFields, claimForm, claimValue, fillClaim } from './claim-fields';
import { claimStops } from './claim-stops';
import { DocumentForm } from './document-form';

@Component({
  selector: 'app-claim-detail',
  imports: [
    RouterLink,
    DatePipe,
    PercentPipe,
    TndPipe,
    ClientRefPipe,
    Badge,
    ClaimFields,
    Dialog,
    DocumentForm,
    Icon,
    LoadState,
    RouteLine,
  ],
  templateUrl: './claim-detail.html',
  styleUrl: './claim-detail.scss',
})
export class ClaimDetail {
  protected readonly auth = inject(AuthService);
  private readonly reclamation = inject(ReclamationService);
  private readonly assurance = inject(AssuranceService);
  private readonly indemnisation = inject(IndemnisationService);
  private readonly confirm = inject(ConfirmService);
  private readonly router = inject(Router);
  private readonly id = Number(inject(ActivatedRoute).snapshot.paramMap.get('id'));

  protected readonly types = CLAIM_TYPE;
  protected readonly status = CLAIM_STATUS;
  protected readonly risk = RISK_LEVEL;
  protected readonly documentTypes = DOCUMENT_TYPE;
  protected readonly action = actions();

  protected readonly claim = query<Claim | null>(() => this.reclamation.claim(this.id), null);
  protected readonly documents = query(() => this.reclamation.documents(this.id), []);
  protected readonly history = query(() => this.reclamation.history(this.id), []);
  /** Complément d'information : si MS4 est arrêté, la réclamation reste consultable. */
  protected readonly compensation = query<Compensation | null>(() => this.findCompensation(), null);
  protected readonly isReady = ready(this.claim, this.documents, this.history);

  private readonly knownCompensation = computed(() =>
    this.compensation.error() ? undefined : this.compensation.data(),
  );
  protected readonly stops = computed(() => {
    const claim = this.claim.data();
    return claim ? claimStops(claim, this.knownCompensation(), this.history.data()) : [];
  });

  /** Le score IA est une aide interne : il n'est pas montré au client. */
  protected readonly events = computed(() =>
    this.history
      .data()
      .filter((event) => this.auth.isStaff() || !event.comment?.startsWith('Score de risque IA'))
      .map((event) => ({ ...event, title: this.eventTitle(event) }))
      .reverse(),
  );
  protected readonly refusal = computed(
    () => this.history.data().find((event) => event.newStatus === 'REJECTED')?.comment ?? null,
  );

  protected readonly isOpen = computed(() =>
    ['SUBMITTED', 'IN_REVIEW'].includes(this.claim.data()?.status ?? ''),
  );
  private readonly isOwner = computed(() => this.claim.data()?.clientId === this.auth.user()?.id);
  protected readonly canEdit = computed(
    () => this.isOwner() && this.claim.data()?.status === 'SUBMITTED',
  );
  protected readonly canAddDocument = computed(() => this.isOwner() && this.isOpen());
  protected readonly canDecide = computed(() => this.auth.isManager() && this.isOpen());

  // ---------- Décision ----------
  protected readonly comment = signal('');
  protected readonly commentMissing = signal(false);

  protected review(): void {
    this.decide('IN_REVIEW', 'Réclamation en cours d’examen.');
  }

  protected approve(claim: Claim): void {
    this.confirm.ask({
      title: 'Approuver cette réclamation ?',
      text: `La demande de ${claim.requestedAmount} TND passera au calcul de l’indemnisation. Cette décision est définitive.`,
      action: 'Approuver',
      proceed: () => this.decide('APPROVED', 'Réclamation approuvée.'),
    });
  }

  protected reject(): void {
    this.commentMissing.set(!this.comment().trim());
    if (this.commentMissing()) return;
    this.confirm.ask({
      title: 'Refuser cette réclamation ?',
      text: 'Le client verra le motif que vous avez écrit. Cette décision est définitive.',
      action: 'Refuser',
      proceed: () => this.decide('REJECTED', 'Réclamation refusée.'),
    });
  }

  private decide(status: 'IN_REVIEW' | 'APPROVED' | 'REJECTED', message: string): void {
    this.action.run(
      this.reclamation.changeStatus(this.id, status, this.comment().trim()),
      message,
      () => {
        this.comment.set('');
        this.refresh();
      },
    );
  }

  // ---------- Modification par le client ----------
  protected readonly editing = signal<Contract | null>(null);
  protected readonly form = claimForm(() => this.editing());

  protected edit(claim: Claim): void {
    this.assurance.contract(claim.contractId).subscribe({
      next: (contract) => {
        this.editing.set(contract);
        fillClaim(this.form, claim);
      },
      error: (failure) => this.action.fail(failure),
    });
  }

  protected save(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.action.run(
      this.reclamation.update(this.id, claimValue(this.form)),
      'Réclamation modifiée.',
      () => {
        this.editing.set(null);
        this.refresh();
      },
    );
  }

  protected remove(): void {
    this.confirm.ask({
      title: 'Supprimer cette réclamation ?',
      text: 'La déclaration et ses justificatifs seront supprimés définitivement.',
      action: 'Supprimer la réclamation',
      proceed: () =>
        this.action.run(this.reclamation.delete(this.id), 'Réclamation supprimée.', () =>
          this.router.navigate(['/reclamations']),
        ),
    });
  }

  protected addDocument(document: NewDocument): void {
    this.action.run(this.reclamation.addDocument(this.id, document), 'Justificatif ajouté.', () => {
      this.documents.reload();
      this.history.reload();
    });
  }

  /** Seul un lien http(s) est cliquable : l'adresse a été saisie par un utilisateur. */
  protected isWebLink(url: string): boolean {
    return /^https?:\/\//i.test(url);
  }

  protected refresh(): void {
    this.claim.reload();
    this.history.reload();
    this.compensation.reload();
  }

  private eventTitle(event: ClaimHistory): string {
    return event.previousStatus === event.newStatus
      ? (event.comment ?? 'Mise à jour')
      : CLAIM_STATUS[event.newStatus].text;
  }

  private findCompensation(): Observable<Compensation | null> {
    const list = this.auth.isStaff() ? this.indemnisation.all() : this.indemnisation.mine();
    return list.pipe(map((items) => items.find((item) => item.claimId === this.id) ?? null));
  }
}
