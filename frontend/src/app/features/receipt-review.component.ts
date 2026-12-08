import { Component, ElementRef, HostListener, inject, output, signal, viewChild, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChoiceComponent } from '../shared/choice.component';
import { namedChoices } from '../core/choice';
import { ReceiptReviewScreen, type ReceiptReviewFields } from '../core/receipt-review-screen';
import { ReceiptPreviewComponent } from './receipt-preview.component';
import { ReceiptExtractionComponent } from './receipt-extraction.component';

@Component({
  selector: 'app-receipt-review',
  imports: [FormsModule, ChoiceComponent, ReceiptPreviewComponent, ReceiptExtractionComponent],
  templateUrl: './receipt-review.component.html',
  styleUrl: './receipt-review.component.css',
})
export class ReceiptReviewComponent implements OnDestroy {
  readonly choices = namedChoices;
  readonly navigate = output<string>();
  readonly normalizedImage = signal<Blob | undefined>(undefined);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly revision = signal(0);
  private readonly photo = viewChild(ReceiptPreviewComponent);
  private destroyed = false;
  private readonly screen = new ReceiptReviewScreen(() => this.revision.update(value => value + 1));
  get vm(): ReceiptReviewScreen { this.revision(); return this.screen; }
  async start(): Promise<void> {
    await this.screen.start();
    this.focus(this.screen.stage === 'review' ? '#receipt-editor-title' : '#receipt-error');
  }
  edit(field: keyof ReceiptReviewFields, value: unknown): void { this.screen.edit(field, value); }
  prepare(): void {
    this.screen.prepare();
    this.focus(this.screen.stage === 'prepared' ? '#receipt-draft-title' : '#receipt-error');
  }
  cancel(): void { this.photo()?.vm.clear(); this.screen.cancel(); this.focus('#receipt-demo-consent'); }
  leave(destination: 'Perfil' | 'Movimientos'): void {
    this.screen.background(); this.navigate.emit(destination);
  }
  @HostListener('window:fincontrol:background')
  background(): void { this.screen.background(); }
  ngOnDestroy(): void { this.destroyed = true; this.screen.dispose(); }
  private focus(selector: string): void {
    requestAnimationFrame(() => { if (!this.destroyed) this.element.nativeElement.querySelector<HTMLElement>(selector)?.focus(); });
  }
}
