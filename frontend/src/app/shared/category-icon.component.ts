import { Component, input } from '@angular/core';
import { categoryVisual } from '../core/category-visual';

@Component({
  selector: 'app-category-icon',
  template: `<span [class]="'icon ' + visual().tone" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path [attr.d]="visual().path" /></svg></span>`,
  styles: [`
    :host { display: inline-flex; flex: none; }
    .icon { display: grid; place-items: center; width: 48px; height: 48px; border-radius: 17px; position:relative; isolation:isolate; border:1px solid transparent; box-shadow:inset 0 2px 2px var(--fc-icon-highlight),0 5px 12px var(--fc-shadow); }
    .icon::before { content:''; position:absolute; inset:0; border-radius:inherit; background:linear-gradient(145deg,var(--fc-icon-sheen),transparent 70%); z-index:-1; }
    svg { width: 26px; height: 26px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
    .orange { background: var(--fc-icon-orange-bg); color: var(--fc-icon-orange); } .blue { background: var(--fc-icon-blue-bg); color: var(--fc-icon-blue); }
    .violet { background: var(--fc-icon-violet-bg); color: var(--fc-icon-violet); } .amber { background: var(--fc-icon-amber-bg); color: var(--fc-icon-amber); }
    .rose { background: var(--fc-icon-rose-bg); color: var(--fc-icon-rose); } .green { background: var(--fc-icon-green-bg); color: var(--fc-icon-green); }
  `],
})
export class CategoryIconComponent {
  readonly name = input.required<string>();
  readonly global = input(false);
  visual(): { path: string; tone: string } { return categoryVisual(this.name(), this.global()); }
}
