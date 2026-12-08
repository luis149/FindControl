import { Component, input } from '@angular/core';

/** Ilustración decorativa local; no indica disponibilidad ni activa IA. */
@Component({
  selector: 'app-mascot',
  template: `<img src="assets/illustrations/assistant-cat.svg" alt="" aria-hidden="true"
    width="144" height="164" [class.compact]="compact()" draggable="false">`,
  styles: [`
    :host { display:inline-flex; align-items:center; justify-content:center; flex:none; pointer-events:none; }
    img { display:block; width:144px; height:164px; object-fit:contain; filter:drop-shadow(0 8px 12px #03061044); }
    img.compact { width:44px; height:44px; object-fit:contain; }
    @media(max-width:350px) { img:not(.compact) { width:112px; height:128px; } }
  `],
})
export class MascotComponent {
  readonly compact = input(false);
}
