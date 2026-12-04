import { Component, input } from '@angular/core';
import { categoryVisual } from '../core/category-visual';

@Component({
  selector: 'app-category-icon',
  template: `<span [class]="'icon ' + visual().tone" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="visual().path" /></svg></span>`,
  styles: [`
    :host { display: inline-flex; flex: none; }
    .icon { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; }
    svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .orange { background: #ffedd5; color: #9a3412; } .blue { background: #dbeafe; color: #1e40af; }
    .violet { background: #ede9fe; color: #5b21b6; } .amber { background: #fef3c7; color: #92400e; }
    .rose { background: #ffe4e6; color: #9f1239; } .green { background: #dcfce7; color: #166534; }
  `],
})
export class CategoryIconComponent {
  readonly name = input.required<string>();
  readonly global = input(false);
  visual(): { path: string; tone: string } { return categoryVisual(this.name(), this.global()); }
}
