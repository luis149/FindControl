import { Component, input } from '@angular/core';
import { uiIconPath } from '../core/ui-icons';

@Component({
  selector: 'app-ui-icon',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path [attr.d]="path()" /></svg>`,
  styles: [`
    :host { display:inline-flex; align-items:center; justify-content:center; flex:none; width:24px; height:24px; vertical-align:middle; pointer-events:none; }
    svg { width:100%; height:100%; fill:none; stroke:currentColor; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round; }
  `],
})
export class UiIconComponent {
  readonly name = input.required<string>();
  path(): string { return uiIconPath(this.name()); }
}
