import { Component, ElementRef, HostListener, inject, output, signal, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ReceiptPreview } from '../core/receipt-preview';
import { receiptPreviewBrowser } from '../core/receipt-preview-browser';
import { ReceiptCamera } from '../core/receipt-camera';
import { receiptCamera } from '../core/native-receipt-camera';

@Component({
  selector: 'app-receipt-preview',
  imports: [FormsModule],
  template: `
    <section class="card" aria-labelledby="receipt-photo-title" [attr.aria-busy]="vm.stage === 'decoding' || vm.stage === 'rendering'">
      <p class="eyebrow">VISTA LOCAL · SIN OCR</p>
      <h2 id="receipt-photo-title">Previsualizar una imagen de ejemplo</h2>
      <p>Usa solo un comprobante ficticio. Las imágenes locales JPEG o PNG admiten hasta 5 MiB y 12 megapíxeles.
        No se enviará a la API desde estos botones ni se usará para rellenar los campos de la demostración.
        La lectura OCR tiene consentimiento y botón de envío separados más abajo.</p>
      <p class="hint">La cámara se abre solo al pulsar Tomar foto de ejemplo en Android.
        No hay reconocimiento. El selector puede mostrar proveedores externos: elige una imagen local.</p>
      <p class="hint">La cámara del sistema puede conservar copias fuera de FinControl. Usa solo comprobantes ficticios.
        FinControl reduce las fotos de cámara automáticamente a un máximo de 2048 px por lado y 5 MiB,
        sin guardar metadatos. La captura original admite hasta 48 MiB y 200 megapíxeles.</p>
      <label class="photo-consent" for="receipt-photo-consent">
        <input id="receipt-photo-consent" type="checkbox" [ngModel]="vm.consent" (ngModelChange)="vm.setConsent($event)">
        <span>Permito abrir cámara, elegir o previsualizar una imagen ficticia en este dispositivo, sin activar OCR ni subirla.</span>
      </label>
      <input #photo type="file" accept="image/jpeg,image/png" aria-label="Seleccionar imagen de ejemplo"
        hidden (change)="selected($event)" (cancel)="vm.clear('Selección cancelada. No se cargó ninguna imagen.')">
      <div class="photo-actions">
        <button type="button" (click)="choose(photo)" [disabled]="!vm.consent || camera.busy || vm.stage === 'choosing' || vm.stage === 'decoding' || vm.stage === 'rendering'">
          Elegir imagen local
        </button>
        <button type="button" (click)="takePhoto()" [disabled]="!vm.consent || !camera.available || camera.busy || camera.cleanupRequired || vm.stage === 'choosing' || vm.stage === 'decoding' || vm.stage === 'rendering'">
          Tomar foto de ejemplo
        </button>
        @if (vm.stage === 'selected') {
          <button type="button" class="primary" (click)="preview()" [disabled]="!vm.consent">Previsualizar</button>
        }
        <button type="button" (click)="vm.clear(); photo.value = ''">Cancelar y retirar imagen</button>
        @if (camera.available) { <button type="button" (click)="clearCamera()">Retirar temporales de cámara</button> }
      </div>
      @if (vm.stage === 'choosing') { <p role="status">Esperando el selector del sistema (máximo 60 segundos)…</p> }
      @if (vm.stage === 'decoding') { <p role="status">Preparando vista previa local…</p> }
      @if (vm.notice) { <p role="status">{{ vm.notice }}</p> }
      @if (vm.error) { <p id="receipt-photo-error" class="error" role="alert" tabindex="-1">{{ vm.error }}</p> }
      @if (!camera.available) { <p class="hint">Cámara no disponible aquí. Usa el APK Android actualizado o elige una imagen local.</p> }
      @if (camera.error) { <p class="error" role="alert">{{ camera.error }}</p> }
      @if (vm.image; as image) {
        <figure>
          <img [src]="image.url" (load)="vm.rendered(image.url)" (error)="vm.renderFailed(image.url)"
            alt="Vista previa del comprobante de ejemplo seleccionado">
          @if (vm.stage === 'ready') {
            <figcaption>Vista local reducida: {{ image.width }} × {{ image.height }} px. Sin reconocimiento.</figcaption>
          }
        </figure>
      }
      <p class="hint">Se retira al cancelar, cambiar de pantalla o enviar la app al fondo.
        Esto no elimina el original elegido. No se promete borrado seguro de la memoria del sistema.</p>
    </section>
  `,
  styles: `
    :host { display:block; min-width:0; }
    h2 { margin-top:0; }
    .photo-consent { display:flex; align-items:flex-start; gap:12px; min-height:48px; font-weight:400; }
    .photo-consent input { width:24px; min-width:24px; min-height:24px; height:24px; margin:2px 0 0; }
    .photo-actions { display:flex; flex-wrap:wrap; gap:12px; }
    button { min-height:48px; }
    figure { margin:16px 0; } img { display:block; max-width:100%; max-height:420px; object-fit:contain; margin:auto; }
    figcaption { margin-top:12px; color:var(--fc-muted); font-size:14px; }
  `,
})
export class ReceiptPreviewComponent implements OnDestroy {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly revision = signal(0);
  private destroyed = false;
  readonly normalized = output<Blob | undefined>();
  private normalizedBlob?: Blob;
  readonly camera = new ReceiptCamera(receiptCamera, () => this.revision.update(v => v + 1));
  private readonly model = new ReceiptPreview(receiptPreviewBrowser, () => {
    this.revision.update(v => v + 1);
    if (this.camera.busy && this.model.stage !== 'choosing') void this.camera.cancel();
    const image = this.model.normalizedImage();
    if (image !== this.normalizedBlob) { this.normalizedBlob = image; this.normalized.emit(image); }
  });
  get vm(): ReceiptPreview { this.revision(); return this.model; }
  choose(input: HTMLInputElement): void {
    if (this.camera.busy) return;
    if (!this.model.choose()) return;
    input.value = '';
    try { input.click(); } catch { this.model.clear('No se pudo abrir el selector de imágenes.'); }
  }
  async takePhoto(): Promise<void> {
    if (this.camera.busy || this.camera.cleanupRequired || !this.camera.available || !this.model.choose()) return;
    const image = await this.camera.take(true);
    if (!this.destroyed) this.model.selected(image, 'camera');
  }
  async clearCamera(): Promise<void> {
    this.model.clear();
    await this.camera.clear();
  }
  selected(event: Event): void {
    const input = event.target;
    if (!(input instanceof HTMLInputElement)) return;
    this.model.selected(input.files?.length === 1 ? input.files[0] : undefined);
    input.value = '';
  }
  async preview(): Promise<void> {
    await this.model.preview();
    requestAnimationFrame(() => {
      if (!this.destroyed) this.element.nativeElement.querySelector<HTMLElement>('#receipt-photo-error')?.focus();
    });
  }
  @HostListener('window:fincontrol:background') background(): void { this.model.background(); }
  @HostListener('window:fincontrol:foreground') foreground(): void { this.model.foreground(); }
  ngOnDestroy(): void { this.destroyed = true; this.normalized.emit(undefined); this.normalizedBlob = undefined; this.model.dispose(); this.camera.dispose(); }
}
