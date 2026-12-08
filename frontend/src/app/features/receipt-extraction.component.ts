import { Component, HostListener, Input, inject, signal, type OnChanges, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChoiceComponent } from '../shared/choice.component';
import { namedChoices } from '../core/choice';
import { AuthService } from '../core/auth.service';
import { LedgerService } from '../core/ledger.service';
import { ReceiptExtraction } from '../core/receipt-extraction';

@Component({
  selector: 'app-receipt-extraction',
  imports: [FormsModule, ChoiceComponent],
  template: `
    <section class="card" aria-labelledby="real-ocr-title" [attr.aria-busy]="vm.busy">
      <p class="eyebrow">LECTURA DE FACTURAS · REVISIÓN MANUAL</p>
      <h2 id="real-ocr-title">Leer campos de la imagen</h2>
      <p>Esta sección usa tu imagen; la demostración ficticia inferior es independiente.
        Se envían píxeles reducidos a la API HTTPS de tu computadora.
        Si el proveedor es Google Gemini, la imagen también se enviará a Google y consumirá cuota.
        No se almacena la imagen en FinControl ni se registra un gasto; el tratamiento externo depende de las condiciones de Google.</p>
      @if (!vm.hasImage) { <p role="status">Primero previsualiza una imagen ficticia arriba.</p> }
      <button type="button" (click)="vm.check()" [disabled]="vm.busy">Comprobar lectura</button>
      <label for="receipt-api-consent">
        <input id="receipt-api-consent" type="checkbox" aria-describedby="receipt-api-consent-hint"
          [disabled]="!vm.canAuthorize" [ngModel]="vm.consent" (ngModelChange)="vm.setConsent($event)">
        @if (vm.provider === 'google-gemini') {
          Autorizo enviar esta imagen ficticia a Google Gemini a través de mi computadora para leer campos, con consumo de cuota y sin guardar un gasto.
        } @else {
          Autorizo enviar esta imagen ficticia a la API de mi computadora para extraer campos localmente, sin guardar un gasto.
        }
      </label>
      <p id="receipt-api-consent-hint" class="hint" role="status">{{ vm.consentHint }}</p>
      <button type="button" class="primary" (click)="vm.extract()" [disabled]="vm.busy || !vm.available || !vm.hasImage || !vm.consent">
        Enviar imagen y extraer campos
      </button>
      <button type="button" (click)="vm.cancel()">Cancelar lectura y borrar campos</button>
      @if (vm.busy) { <p role="status">Esperando respuesta del servidor local…</p> }
      @if (vm.notice) { <p role="status">{{ vm.notice }}</p> }
      @if (vm.error) { <p class="error" role="alert">{{ vm.error }}</p> }
      @if (vm.stage === 'review' || vm.stage === 'confirmed') {
        <label for="ocr-merchant">Establecimiento
          <input id="ocr-merchant" maxlength="120" [ngModel]="vm.fields.merchant" (ngModelChange)="vm.edit('merchant', $event)">
        </label>
        <label for="ocr-total">Total USD
          <input id="ocr-total" inputmode="decimal" [ngModel]="vm.fields.total" (ngModelChange)="vm.edit('total', $event)">
        </label>
        <label for="ocr-date">Fecha
          <input id="ocr-date" type="date" [ngModel]="vm.fields.date" (ngModelChange)="vm.edit('date', $event)">
        </label>
        <label for="ocr-time">Hora (completar manualmente)
          <input id="ocr-time" type="time" [ngModel]="vm.fields.time" (ngModelChange)="vm.edit('time', $event)">
        </label>
        <label for="ocr-category">Categoría de gasto
          <app-choice controlId="ocr-category" label="Categoría de gasto" [ngModel]="vm.fields.category_id" (ngModelChange)="vm.edit('category_id', $event)" [options]="choices(vm.categories, 'Selecciona una categoría')" />
        </label>
        <label for="ocr-reviewed">
          <input id="ocr-reviewed" type="checkbox" [ngModel]="vm.reviewed" (ngModelChange)="vm.setReviewed($event)">
          Revisé y corregí todos los campos; entiendo que confirmar no los guarda.
        </label>
        <button type="button" (click)="vm.prepare()" [disabled]="!vm.canPrepare">Confirmar revisión (sin guardar)</button>
        @if (vm.draft; as draft) {
          <p><strong>NO GUARDADO</strong> · {{ draft.amount }} USD · {{ draft.description }} · {{ draft.occurred_at }}</p>
        }
      }
    </section>
  `,
  styles: `label {display:block;margin:16px 0} input,app-choice {min-height:48px;max-width:100%} input[type=checkbox] {width:24px;vertical-align:middle;margin-right:8px} button {min-height:48px;margin:8px 8px 0 0}`,
})
export class ReceiptExtractionComponent implements OnChanges, OnDestroy {
  readonly choices = namedChoices;
  @Input() image: Blob | undefined = undefined;
  private readonly auth = inject(AuthService);
  private readonly ledger = inject(LedgerService);
  private readonly revision = signal(0);
  private readonly model = new ReceiptExtraction(this.auth.session, () => this.ledger.client.categories(),
    () => this.revision.update(value => value + 1));
  get vm(): ReceiptExtraction { this.revision(); this.model.validateSession(); return this.model; }
  ngOnChanges(): void { this.model.setImage(this.image); }
  @HostListener('window:fincontrol:background') background(): void { this.model.clear(); }
  ngOnDestroy(): void { this.model.dispose(); }
}
