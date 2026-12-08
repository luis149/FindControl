import { ChangeDetectorRef, Component, HostListener, inject, type OnInit, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MascotComponent } from '../shared/mascot.component';
import { AuthService } from '../core/auth.service';
import { AssistantFlow } from '../core/assistant';
import { wallTime } from '../core/ledger';

@Component({
  selector: 'app-assistant',
  imports: [FormsModule, MascotComponent],
  templateUrl: './assistant.component.html',
  styleUrl: './assistant.component.css',
})
export class AssistantComponent implements OnInit, OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly changes = inject(ChangeDetectorRef);
  private readonly model = new AssistantFlow(this.auth.session, () => this.changes.markForCheck());
  get flow(): AssistantFlow { this.model.validateSession(); return this.model; }
  readonly questions = ['Analiza mis gastos del mes', '¿Cómo puedo ahorrar más?', '¿En qué categorías gasto más?'];
  question = '';
  month = wallTime(new Date().toISOString(), 'America/Guayaquil').slice(0, 7);
  ngOnInit(): void { void this.flow.check(); }
  ngOnDestroy(): void { this.question = ''; this.flow.dispose(); }
  @HostListener('window:fincontrol:background')
  clear(): void { this.question = ''; this.flow.clear(); }
  @HostListener('window:fincontrol:foreground')
  foreground(): void { void this.flow.check(); }
  async send(): Promise<void> {
    await this.flow.ask(this.month, this.question);
    if (!this.flow.error && this.flow.messages.length) this.question = '';
  }
}
