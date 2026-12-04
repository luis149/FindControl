import { Component } from '@angular/core';

@Component({
  selector: 'app-brand',
  template: `<div class="brand"><svg viewBox="0 0 64 64" aria-hidden="true">
    <path fill="#166534" d="M57 3C44 14 17 6 8 28-3 55 20 68 40 57 59 46 56 25 57 3Z"/>
    <path d="M13 48C18 28 33 23 47 17" stroke="white" fill="none" stroke-width="3"/>
    <path fill="white" d="M24 43h6v11h-6zm10-8h6v19h-6zm10-9h6v28h-6z"/>
    </svg><div><strong>FinControl</strong><small>Tu dinero, en buenas manos</small></div></div>`,
})
export class BrandComponent {}
