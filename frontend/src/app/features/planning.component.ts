import { Component, ElementRef, HostListener, Input, inject, signal, type OnInit, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Platform } from '@ionic/angular';
import type { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import { LedgerService } from '../core/ledger.service';
import { PlanningService } from '../core/planning.service';
import { money, wallTime, zonedInstant, type Category, type LedgerWrite } from '../core/ledger';
import { budgetMoney, civilDate, goalName, monthValue, progress, total, type Budget, type Goal, type GoalEntry } from '../core/planning';
import { CategoryIconComponent } from '../shared/category-icon.component';
import { UiIconComponent } from '../shared/ui-icon.component';
import { ChoiceComponent } from '../shared/choice.component';
import { namedChoices } from '../core/choice';

@Component({
  selector: 'app-planning',
  imports: [FormsModule, CategoryIconComponent, UiIconComponent, ChoiceComponent],
  templateUrl: './planning.component.html',
  styleUrl: './planning.component.css',
})
export class PlanningComponent implements OnInit, OnDestroy {
  readonly choices = namedChoices;
  @Input({ required: true }) section: 'budgets' | 'goals' = 'budgets';
  private readonly auth = inject(AuthService);
  private readonly ledger = inject(LedgerService);
  private readonly planning = inject(PlanningService);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly platform = inject(Platform);
  private back?: Subscription;
  private generation = 0;
  private destroyed = false;
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly budgets = signal<Budget[]>([]);
  readonly goals = signal<Goal[]>([]);
  readonly entries = signal<GoalEntry[]>([]);
  readonly categories = signal<Category[]>([]);
  readonly next = signal<string | null>(null);
  readonly entryNext = signal<string | null>(null);
  readonly uncertain = signal(false);
  readonly retryable = signal(false);
  readonly progress = progress;
  mode: 'list' | 'budget' | 'goal' | 'entry' | 'history' = 'list';
  zone = 'America/Guayaquil';
  month = '';
  editingBudget?: Budget;
  editingGoal?: Goal;
  budgetForm = { amount: '', category_id: '' };
  goalForm = { name: '', target_amount: '', target_date: '' };
  entryForm = { type: 'contribution' as GoalEntry['type'], amount: '', local: '' };
  ngOnInit(): void {
    this.sync();
    this.back = this.platform.backButton.subscribeWithPriority(20, next => {
      if (this.saving()) return;
      if (this.mode !== 'list') this.close(); else next();
    });
    void this.load();
  }
  ngOnDestroy(): void { this.destroyed = true; this.back?.unsubscribe(); this.clear(); }
  @HostListener('window:fincontrol:background')
  clear(): void {
    this.generation++; this.budgets.set([]); this.goals.set([]); this.entries.set([]); this.categories.set([]);
    this.next.set(null); this.entryNext.set(null); this.month = ''; this.error.set(''); this.notice.set('');
    this.loading.set(false); this.saving.set(false); this.resetEditor(); this.ledger.writes.redact(); this.sync();
  }
  @HostListener('window:fincontrol:foreground')
  foreground(): void { if (!this.destroyed) void this.load(); }
  private sync(): void { this.uncertain.set(this.ledger.writes.uncertain); this.retryable.set(this.ledger.writes.retryable); }
  private focus(selector: string): void {
    requestAnimationFrame(() => { if (!this.destroyed) this.element.nativeElement.querySelector<HTMLElement>(selector)?.focus(); });
  }
  async load(more = false): Promise<void> {
    if (this.loading() || this.destroyed) return;
    const generation = ++this.generation;
    this.loading.set(true); this.error.set('');
    if (!more) { this.budgets.set([]); this.goals.set([]); this.categories.set([]); this.next.set(null); }
    try {
      const profile = await this.auth.session.profile();
      if (generation !== this.generation || this.destroyed) return;
      this.zone = profile.timezone; this.month ||= wallTime(new Date().toISOString(), this.zone).slice(0, 7);
      const cursor = more ? this.next() ?? undefined : undefined;
      const categories = await this.ledger.client.categories();
      if (generation !== this.generation || this.destroyed) return;
      if (this.section === 'budgets') {
        const page = await this.planning.client.budgets(monthValue(this.month), cursor);
        if (generation !== this.generation || this.destroyed) return;
        this.budgets.set(this.merge(more ? this.budgets() : [], page.data)); this.next.set(page.next);
      } else {
        const page = await this.planning.client.goals(cursor);
        if (generation !== this.generation || this.destroyed) return;
        this.goals.set(this.merge(more ? this.goals() : [], page.data)); this.next.set(page.next);
      }
      this.categories.set(categories); this.sync();
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.loading.set(false); }
  }
  private merge<T extends { id: string }>(old: T[], rows: T[]): T[] { return [...new Map([...old, ...rows].map(row => [row.id, row])).values()]; }
  general(): Budget | undefined { return this.budgets().find(row => row.category_id === null); }
  selectMonth(value: string): void {
    this.month = value; this.budgets.set([]); this.next.set(null);
    this.notice.set('Pulsa Consultar mes para cargar el periodo seleccionado.');
  }
  categoryLabel(id: string | null): string { return id === null ? 'Presupuesto general' : this.categories().find(row => row.id === id)?.name ?? 'Categoría'; }
  globalCategory(id: string): boolean { return this.categories().find(row => row.id === id)?.is_global === true; }
  budgetCategories(): Category[] { return this.categories().filter(row => row.type === 'expense' && row.active); }
  virtualTotal(): string { return total(this.goals().filter(row => row.status === 'active').map(row => row.accumulated)); }
  private canEdit(): boolean { return !this.loading() && !this.saving() && !this.ledger.writes.busy && !this.uncertain(); }
  openBudget(row?: Budget): void {
    if (!this.canEdit()) return;
    this.editingBudget = row; this.budgetForm = { amount: row?.amount ?? '', category_id: row?.category_id ?? '' };
    this.mode = 'budget'; this.error.set(''); this.focus('h2');
  }
  openGoal(row?: Goal): void {
    if (!this.canEdit()) return;
    this.editingGoal = row;
    this.goalForm = { name: row?.name ?? '', target_amount: row?.target_amount ?? '', target_date: row?.target_date ?? '' };
    this.mode = 'goal'; this.error.set(''); this.focus('h2');
  }
  openEntry(row: Goal): void {
    if (!this.canEdit() || row.status === 'archived') return;
    this.editingGoal = row; this.entryForm = { type: 'contribution', amount: '', local: wallTime(new Date().toISOString(), this.zone) };
    this.mode = 'entry'; this.error.set(''); this.focus('h2');
  }
  async history(row: Goal, more = false): Promise<void> {
    if (this.loading() || this.saving()) return;
    const generation = ++this.generation;
    this.mode = 'history'; this.editingGoal = row; this.loading.set(true); this.error.set('');
    if (!more) { this.entries.set([]); this.entryNext.set(null); this.focus('h2'); }
    try {
      const page = await this.planning.client.entries(row.id, more ? this.entryNext() ?? undefined : undefined);
      if (generation !== this.generation || this.destroyed) return;
      this.entries.set(this.merge(more ? this.entries() : [], page.data)); this.entryNext.set(page.next);
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { if (generation === this.generation) this.loading.set(false); }
  }
  async saveBudget(): Promise<void> {
    try {
      const amount = budgetMoney(this.budgetForm.amount);
      if (this.budgetForm.category_id && !this.budgetCategories().some(row => row.id === this.budgetForm.category_id) && !this.editingBudget) throw new ApiFailure(422);
      await this.write({ method: this.editingBudget ? 'PATCH' : 'POST', path: this.editingBudget ? `/budgets/${this.editingBudget.id}` : '/budgets',
        body: this.editingBudget ? { amount } : { amount, month: monthValue(this.month), category_id: this.budgetForm.category_id || null }, idempotent: true });
    } catch (error) { await this.fail(error); }
  }
  async saveGoal(): Promise<void> {
    try {
      const body = { name: goalName(this.goalForm.name), target_amount: money(this.goalForm.target_amount), target_date: civilDate(this.goalForm.target_date) };
      await this.write({ method: this.editingGoal ? 'PATCH' : 'POST', path: this.editingGoal ? `/goals/${this.editingGoal.id}` : '/goals', body, idempotent: true });
    } catch (error) { await this.fail(error); }
  }
  async saveEntry(): Promise<void> {
    if (!this.editingGoal || this.editingGoal.status !== 'active') return;
    try {
      await this.write({ method: 'POST', path: `/goals/${this.editingGoal.id}/entries`, idempotent: true,
        body: { type: this.entryForm.type, amount: money(this.entryForm.amount), occurred_at: zonedInstant(this.entryForm.local, this.zone) } });
    } catch (error) { await this.fail(error); }
  }
  async archive(row: Goal): Promise<void> {
    if (!this.canEdit() || !window.confirm(row.status === 'active' ? '¿Archivar esta meta? No podrás aportar o retirar hasta reactivarla.' : '¿Reactivar esta meta?')) return;
    await this.write({ method: 'PATCH', path: `/goals/${row.id}`, body: { status: row.status === 'active' ? 'archived' : 'active' }, idempotent: true });
  }
  async remove(): Promise<void> {
    const budget = this.editingBudget, goal = this.editingGoal;
    if (!this.canEdit() || !budget && !goal || !window.confirm(budget
      ? '¿Eliminar este presupuesto y sus alertas? No modifica tus movimientos ni tu saldo.'
      : '¿Eliminar esta meta y todo su historial virtual? No modifica tus movimientos ni tu saldo.')) return;
    await this.write({ method: 'DELETE', path: budget ? `/budgets/${budget.id}` : `/goals/${goal!.id}`, idempotent: true });
  }
  async write(operation?: LedgerWrite): Promise<void> {
    if (this.saving() || this.loading()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(''); this.notice.set('');
    try {
      await this.ledger.writes.send(operation);
      if (generation !== this.generation || this.destroyed) return;
      this.close(); this.notice.set('Operación confirmada por la API.'); this.saving.set(false); await this.load();
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { this.sync(); if (generation === this.generation) this.saving.set(false); }
  }
  acknowledge(): void {
    if (!window.confirm('Una operación puede estar guardada aunque no recibieras respuesta. Revisa tus registros antes de repetirla. Esto no cancela ni revierte datos. ¿Ya los revisaste?')) return;
    this.ledger.writes.acknowledge(); this.sync(); this.close(); void this.load();
  }
  private resetEditor(): void {
    this.mode = 'list'; this.editingBudget = undefined; this.editingGoal = undefined; this.entries.set([]); this.entryNext.set(null);
    this.budgetForm = { amount: '', category_id: '' }; this.goalForm = { name: '', target_amount: '', target_date: '' };
    this.entryForm = { type: 'contribution', amount: '', local: '' };
  }
  close(): void { this.resetEditor(); this.ledger.writes.redact(); this.sync(); this.focus('.create-planning'); }
  private async fail(error: unknown): Promise<void> {
    if (!this.auth.session.active || error instanceof ApiFailure && error.status === 401) {
      this.clear(); this.auth.signedIn.set(false); await this.router.navigateByUrl('/acceso', { replaceUrl: true }); return;
    }
    const status = error instanceof ApiFailure ? error.status : 0;
    this.error.set(status === 400 || status === 422 ? 'Revisa los campos: monto, nombre y fecha válidos. El objetivo y las entradas deben ser mayores que cero.'
      : status === 409 ? 'No se pudo completar: presupuesto duplicado, retiro superior al acumulado, meta archivada o conflicto de operación. Actualiza y revisa tus registros.'
      : status === 404 || status === 403 ? 'El recurso ya no está disponible para tu sesión.'
      : status === 429 ? 'Demasiadas solicitudes. Espera un momento antes de reintentar.'
      : 'No pudimos confirmar la solicitud. Comprueba la conexión con la API y vuelve a consultar.');
    this.sync(); this.focus('.error');
  }
}
