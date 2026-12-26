import { formatNumber } from '@angular/common';
import { Pipe, PipeTransform } from '@angular/core';

/** 1500 → « 1 500 TND » */
@Pipe({ name: 'tnd' })
export class TndPipe implements PipeTransform {
  transform(value: number | null | undefined): string {
    return value == null ? 'Non calculé' : `${formatNumber(value, 'fr', '1.0-2')}\u00a0TND`;
  }
}
