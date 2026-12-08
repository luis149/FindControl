import { Component, ElementRef, HostListener, inject, signal, type OnInit, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Platform } from '@ionic/angular';
import type { Subscription } from 'rxjs';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import { LedgerService } from '../core/ledger.service';
import { CategoryIconComponent } from '../shared/category-icon.component';
import { ChoiceComponent } from '../shared/choice.component';
import { namedChoices } from '../core/choice';
import { categoryName, money, wallTime, zonedInstant, type Category, type Movement, type MovementFilters, type MovementType, type LedgerWrite } from '../core/ledger';

@Component({
  selector: 'app-movements',
  imports: [FormsModule, CategoryIconComponent, ChoiceComponent],
  templateUrl: './movements.component.html',
  styleUrl: './movements.component.css',
})
export class MovementsComponent implements OnInit, OnDestroy {
  readonly choices = namedChoices;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly ledger = inject(LedgerService);
  private readonly platform = inject(Platform);
  private back?: Subscription;
  private generation = 0;
  private destroyed = false;
  private filter: MovementFilters = {};
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly notice = signal('');
  readonly categories = signal<Category[]>([]);
  readonly movements = signal<Movement[]>([]);
  readonly next = signal<string | null>(null);
  readonly uncertain = signal(false);
  readonly retryable = signal(false);
  zone = 'America/Guayaquil';
  mode: 'list' | 'movement' | 'categories' | 'category' = 'list';
  showFilters = false;
  search = '';
  typeFilter: '' | MovementType = '';
  categoryFilter = '';
  from = '';
  to = '';
  editing?: Movement;
  editingCategory?: Category;
  form = { type: 'expense' as MovementType, amount: '', category_id: '', local: '', description: '' };
  categoryForm = { name: '', type: 'expense' as MovementType, active: true, replacement: '' };
  ngOnInit(): void {
    this.syncPending();
    this.back = this.platform.backButton.subscribeWithPriority(20, next => {
      if (this.saving()) return;
      if (this.mode !== 'list') this.closeEditor(); else next();
    });
    void this.load();
  }
  ngOnDestroy(): void { this.destroyed = true; this.back?.unsubscribe(); this.clear(); }
  @HostListener('window:fincontrol:background')
  clear(): void {
    this.generation++;
    this.movements.set([]); this.categories.set([]); this.next.set(null);
    this.editing = undefined; this.editingCategory = undefined;
    this.form = { type: 'expense', amount: '', category_id: '', local: '', description: '' };
    this.categoryForm = { name: '', type: 'expense', active: true, replacement: '' };
    this.search = ''; this.typeFilter = ''; this.categoryFilter = ''; this.from = ''; this.to = ''; this.filter = {};
    this.error.set(''); this.notice.set(''); this.loading.set(false); this.saving.set(false);
    this.mode = 'list';
    this.ledger.writes.redact(); this.syncPending();
  }
  @HostListener('window:fincontrol:foreground')
  foreground(): void { if (!this.destroyed) { this.syncPending(); void this.load(); } }
  private syncPending(): void {
    this.uncertain.set(this.ledger.writes.uncertain);
    this.retryable.set(this.ledger.writes.retryable);
  }
  async load(more = false): Promise<void> {
    if (this.loading() || this.destroyed) return;
    const generation = ++this.generation;
    this.loading.set(true); this.error.set('');
    if (!more) { this.movements.set([]); this.categories.set([]); this.next.set(null); }
    try {
      const profile = await this.auth.session.profile();
      if (generation !== this.generation || this.destroyed) return;
      const [categories, page] = await Promise.all([
        this.ledger.client.categories(), this.ledger.client.movements(this.filter, more ? this.next() ?? undefined : undefined),
      ]);
      if (generation !== this.generation || this.destroyed) return;
      this.zone = profile.timezone; this.categories.set(categories);
      const rows = more ? [...this.movements(), ...page.data] : page.data;
      this.movements.set([...new Map(rows.map(row => [row.id, row])).values()]); this.next.set(page.next);
    } catch (error) {
      if (generation === this.generation && !this.destroyed) await this.fail(error);
    } finally { if (generation === this.generation) this.loading.set(false); }
  }
  apply(): void {
    this.filter = { ...(this.search ? { q: this.search } : {}), ...(this.typeFilter ? { type: this.typeFilter } : {}),
      ...(this.categoryFilter ? { category_id: this.categoryFilter } : {}), ...(this.from ? { from: this.from } : {}), ...(this.to ? { to: this.to } : {}) };
    void this.load();
  }
  selectType(type: '' | MovementType): void { this.typeFilter = type; this.apply(); }
  categoryLabel(id: string): string { return this.categories().find(category => category.id === id)?.name ?? 'Categoría'; }
  globalCategory(id: string): boolean { return this.categories().find(category => category.id === id)?.is_global ?? false; }
  private focus(selector: string): void {
    requestAnimationFrame(() => {
      if (!this.destroyed) this.element.nativeElement.querySelector<HTMLElement>(selector)?.focus();
    });
  }
  showCategories(): void { this.mode = 'categories'; this.focus('h2'); }
  groups(): { date: string; label: string; rows: Movement[] }[] {
    const groups: { date: string; label: string; rows: Movement[] }[] = [];
    for (const row of this.movements()) {
      const date = wallTime(row.occurred_at, this.zone).slice(0, 10);
      let group = groups.at(-1);
      if (group?.date !== date) {
        group = { date, label: new Intl.DateTimeFormat('es-EC', { timeZone: this.zone, dateStyle: 'full' }).format(new Date(row.occurred_at)), rows: [] };
        groups.push(group);
      }
      group.rows.push(row);
    }
    return groups;
  }
  time(instant: string): string { return wallTime(instant, this.zone).slice(11); }
  openMovement(row?: Movement): void {
    if (this.loading() || this.saving() || this.uncertain()) return;
    this.editing = row;
    this.form = { type: row?.type ?? 'expense', amount: row?.amount ?? '', category_id: row?.category_id ?? '',
      local: wallTime(row?.occurred_at ?? new Date().toISOString(), this.zone), description: row?.description ?? '' };
    this.mode = 'movement'; this.error.set(''); this.notice.set('');
    this.focus('h2');
  }
  movementCategories(): Category[] {
    return this.categories().filter(category => category.type === this.form.type
      && (category.active || category.id === this.editing?.category_id));
  }
  changeType(): void { this.form.category_id = ''; }
  async saveMovement(): Promise<void> {
    try {
      const input = { type: this.form.type, amount: money(this.form.amount), category_id: this.form.category_id,
        occurred_at: this.editing && this.form.local === wallTime(this.editing.occurred_at, this.zone)
          ? this.editing.occurred_at : zonedInstant(this.form.local, this.zone), description: this.form.description };
      if (!this.movementCategories().some(category => category.id === input.category_id)) throw new ApiFailure(422);
      if ([...input.description].length > 1000 || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\uD800-\uDFFF]/u.test(input.description)) throw new ApiFailure(422);
      await this.write({ path: this.editing ? `/transactions/${this.editing.id}` : '/transactions',
        method: this.editing ? 'PATCH' : 'POST', body: input, idempotent: true });
    } catch (error) { await this.fail(error); }
  }
  async deleteMovement(): Promise<void> {
    if (!this.editing || !window.confirm('¿Eliminar este movimiento? Esta acción modifica tus registros y no se puede deshacer.')) return;
    await this.write({ path: `/transactions/${this.editing.id}`, method: 'DELETE', idempotent: true });
  }
  openCategory(category?: Category): void {
    if (this.loading() || this.saving() || this.uncertain() || category?.is_global) return;
    this.editingCategory = category;
    this.categoryForm = { name: category?.name ?? '', type: category?.type ?? 'expense', active: category?.active ?? true, replacement: '' };
    this.mode = 'category'; this.error.set(''); this.notice.set('');
    this.focus('h2');
  }
  replacements(): Category[] {
    return this.categories().filter(category => !category.is_global && category.active && category.id !== this.editingCategory?.id
      && category.type === this.editingCategory?.type);
  }
  async saveCategory(): Promise<void> {
    try {
      const name = categoryName(this.categoryForm.name);
      await this.write({ path: this.editingCategory ? `/categories/${this.editingCategory.id}` : '/categories',
        method: this.editingCategory ? 'PATCH' : 'POST', idempotent: false,
        body: this.editingCategory ? { name, active: this.categoryForm.active } : { name, type: this.categoryForm.type } });
    } catch (error) { await this.fail(error); }
  }
  async deleteCategory(): Promise<void> {
    if (!this.editingCategory || !window.confirm('¿Eliminar esta categoría? Solo se permite si no tiene movimientos ni presupuestos asociados.')) return;
    await this.write({ path: `/categories/${this.editingCategory.id}`, method: 'DELETE', idempotent: false });
  }
  async reassignCategory(): Promise<void> {
    if (!this.editingCategory || !this.replacements().some(category => category.id === this.categoryForm.replacement)) return;
    if (!window.confirm('¿Reasignar los movimientos y presupuestos a la categoría elegida y eliminar la categoría actual? No se fusionarán presupuestos coincidentes.')) return;
    await this.write({ path: `/categories/${this.editingCategory.id}/reassign`, method: 'POST', idempotent: true,
      body: { replacement_category_id: this.categoryForm.replacement, confirm: true } });
  }
  async write(operation?: LedgerWrite): Promise<void> {
    if (this.saving() || this.loading()) return;
    const generation = this.generation;
    this.saving.set(true); this.error.set(''); this.notice.set('');
    try {
      await this.ledger.writes.send(operation);
      if (generation !== this.generation || this.destroyed) return;
      this.closeEditor(); this.notice.set('Operación confirmada por la API.'); this.saving.set(false); await this.load();
    } catch (error) { if (generation === this.generation && !this.destroyed) await this.fail(error); }
    finally { this.syncPending(); if (generation === this.generation) this.saving.set(false); }
  }
  acknowledge(): void {
    if (!window.confirm('Una respuesta perdida puede ocultar una operación ya guardada. Revisa el listado antes de volver a registrar. Esto NO revierte ni cancela lo guardado. ¿Ya lo revisaste?')) return;
    this.ledger.writes.acknowledge(); this.syncPending(); this.closeEditor(); void this.load();
  }
  closeEditor(): void {
    this.ledger.writes.redact(); this.syncPending();
    this.mode = 'list'; this.editing = undefined; this.editingCategory = undefined;
    this.form = { type: 'expense', amount: '', category_id: '', local: '', description: '' };
    this.categoryForm = { name: '', type: 'expense', active: true, replacement: '' };
    this.focus('.add-movement');
  }
  private async fail(error: unknown): Promise<void> {
    if (!this.auth.session.active || error instanceof ApiFailure && error.status === 401) {
      this.clear(); this.auth.signedIn.set(false); await this.router.navigateByUrl('/acceso', { replaceUrl: true }); return;
    }
    const status = error instanceof ApiFailure ? error.status : 0;
    this.error.set(status === 422 || status === 400 ? 'Revisa monto, categoría y fecha. Las horas ambiguas o inexistentes por cambio de horario no se aceptan.'
      : status === 409 ? 'No se pudo completar: categoría en uso, presupuestos coincidentes o conflicto de operación. Revisa tus registros.'
      : status === 404 || status === 403 ? 'El recurso ya no está disponible o es de solo lectura.'
      : status === 429 ? 'Demasiadas solicitudes. Espera un momento antes de reintentar.'
      : 'No pudimos confirmar la operación. Comprueba la conexión con la API.');
    this.syncPending();
    this.focus('.error');
  }
}
