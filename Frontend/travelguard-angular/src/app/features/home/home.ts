import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { COVERAGE_TYPE, IconName } from '../../core/labels';
import { Icon } from '../../shared/icon';
import { Logo } from '../../shared/logo';
import { RouteLine, Stop } from '../../shared/route-line';

@Component({
  selector: 'app-home',
  imports: [RouterLink, Icon, Logo, RouteLine],
  templateUrl: './home.html',
  styleUrl: './home.scss',
})
export class Home {
  protected readonly auth = inject(AuthService);

  protected readonly steps: Stop[] = [
    {
      title: 'Vous enregistrez votre voyage',
      detail: 'Destination, date de départ, date de retour.',
      state: 'done',
    },
    {
      title: 'Un gestionnaire active votre contrat',
      detail: 'Il y ajoute les garanties, avec un plafond et une franchise pour chacune.',
      state: 'done',
    },
    {
      title: 'Un imprévu ? Vous le déclarez en ligne',
      detail: 'Vos justificatifs restent dans le même dossier.',
      state: 'current',
    },
    {
      title: 'Vous suivez la décision et le remboursement',
      detail: 'Chaque étape est datée, du dépôt au versement.',
      state: 'todo',
    },
  ];

  protected readonly coverList: { icon: IconName; name: string; text: string }[] = [
    {
      ...this.cover('FRAIS_MEDICAUX'),
      text: 'Consultation, soins ou hospitalisation pendant votre séjour.',
    },
    {
      ...this.cover('ANNULATION'),
      text: 'Vous devez renoncer au voyage, même avant le départ.',
    },
    {
      ...this.cover('PERTE_BAGAGES'),
      text: 'Vos affaires sont perdues pendant le trajet ou sur place.',
    },
  ];

  protected retry(): void {
    location.reload();
  }

  private cover(type: keyof typeof COVERAGE_TYPE) {
    return { icon: COVERAGE_TYPE[type].icon, name: COVERAGE_TYPE[type].text };
  }
}
