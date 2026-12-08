import { Component, ElementRef, HostListener, effect, forwardRef, input, viewChild, type DoCheck, type OnDestroy } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';
import { choiceIndex, choiceLabel, type ChoiceOption } from '../core/choice';

let sequence = 0;
@Component({
  selector: 'app-choice',
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ChoiceComponent), multi: true }],
  template: `
    <button #trigger class="choice-trigger" type="button" [id]="controlId()"
      [disabled]="disabled() || formDisabled" aria-haspopup="dialog" [attr.aria-expanded]="opened"
      [attr.aria-controls]="panelId" [attr.aria-label]="label() + ': ' + selectedLabel()"
      (click)="open()"><span>{{ selectedLabel() }}</span><span class="choice-chevron" aria-hidden="true">⌄</span></button>
    @if (unsupported) { <p class="hint" role="alert">Este WebView necesita actualizarse para mostrar el selector.</p> }
    <dialog #panel class="choice-panel" [id]="panelId" [attr.aria-labelledby]="panelId + '-title'"
      (cancel)="close()" (click)="backdrop($event)">
      <header class="choice-heading"><div><p class="eyebrow">ELIGE UNA OPCIÓN</p><h2 [id]="panelId + '-title'">{{ label() }}</h2></div>
        <button type="button" class="choice-close" (click)="close()" aria-label="Cerrar sin cambiar">×</button></header>
      <div class="choice-list" role="listbox" [attr.aria-label]="label()" (keydown)="key($event)">
        @for (option of options(); track option.value; let index = $index) {
          <button type="button" role="option" [attr.aria-selected]="value === option.value"
            [disabled]="option.disabled" [attr.tabindex]="index === focused ? 0 : -1"
            (focus)="focused = index" (click)="choose(option.value)">
            <span>{{ option.label }}</span><span class="choice-check" aria-hidden="true">{{ value === option.value ? '✓' : '' }}</span>
          </button>
        } @empty { <p role="status">No hay opciones disponibles.</p> }
      </div>
      <p class="choice-footer">Puedes cerrar sin cambiar tu selección.</p>
    </dialog>`,
  styles: [`:host {display:block;min-width:0;width:100%}`],
})
export class ChoiceComponent implements ControlValueAccessor, DoCheck, OnDestroy {
  readonly controlId = input.required<string>();
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption[]>();
  readonly placeholder = input('Selecciona una opción');
  readonly disabled = input(false);
  readonly panelId = `fc-choice-${++sequence}`;
  private readonly panel = viewChild<ElementRef<HTMLDialogElement>>('panel');
  private readonly trigger = viewChild<ElementRef<HTMLButtonElement>>('trigger');
  value = '';
  focused = 0;
  opened = false;
  formDisabled = false;
  unsupported = false;
  private destroyed = false;
  private change: (value: string) => void = () => {};
  private touched: () => void = () => {};
  constructor() { effect(() => { if (this.disabled()) this.close(); }); }
  selectedLabel(): string { return choiceLabel(this.options(), this.value, this.placeholder()); }
  writeValue(value: unknown): void { this.value = typeof value === 'string' ? value : ''; }
  registerOnChange(callback: (value: string) => void): void { this.change = callback; }
  registerOnTouched(callback: () => void): void { this.touched = callback; }
  setDisabledState(disabled: boolean): void { this.formDisabled = disabled; if (disabled) this.close(); }
  private blocked(): boolean {
    return this.destroyed || this.disabled() || this.formDisabled || this.trigger()?.nativeElement.matches(':disabled') === true;
  }
  open(): void {
    if (this.blocked() || this.opened) return;
    const panel = this.panel()?.nativeElement;
    if (!panel || typeof panel.showModal !== 'function') { this.unsupported = true; return; }
    this.focused = this.options().findIndex(option => option.value === this.value && !option.disabled);
    if (this.focused < 0) this.focused = choiceIndex(this.options(), -1, 'Home');
    this.opened = true; panel.showModal(); this.focusOption();
  }
  close(restoreFocus = true): void {
    const wasOpen = this.opened;
    this.panel()?.nativeElement.close();
    if (this.opened) this.touched();
    this.opened = false;
    const trigger = this.trigger()?.nativeElement;
    if (wasOpen && restoreFocus && !this.destroyed && trigger?.isConnected && !trigger.matches(':disabled')) {
      trigger.focus({ preventScroll: true });
    }
  }
  choose(value: string): void {
    if (this.blocked() || !this.options().some(option => option.value === value && !option.disabled)) { this.close(); return; }
    if (value !== this.value) { this.value = value; this.change(value); }
    this.close();
  }
  key(event: KeyboardEvent): void {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const option = this.options()[this.focused];
      if (option && !option.disabled) this.choose(option.value);
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
      event.preventDefault(); this.focused = choiceIndex(this.options(), this.focused, event.key); this.focusOption();
    }
  }
  private focusOption(): void {
    this.panel()?.nativeElement.querySelectorAll<HTMLButtonElement>('[role="option"]')[this.focused]?.focus();
  }
  backdrop(event: MouseEvent): void {
    const panel = this.panel()?.nativeElement;
    if (event.target !== panel || !panel) return;
    const bounds = panel.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) this.close();
  }
  @HostListener('window:fincontrol:background') background(): void { this.close(false); }
  ngDoCheck(): void { if (this.opened && this.blocked()) this.close(); }
  ngOnDestroy(): void { this.destroyed = true; this.close(false); this.change = () => {}; this.touched = () => {}; }
}
