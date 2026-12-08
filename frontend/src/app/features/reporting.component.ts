import { Component, ElementRef, HostListener, Input, inject, output, signal, type OnInit, type OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { UiIconComponent } from '../shared/ui-icon.component';
import { MascotComponent } from '../shared/mascot.component';
import { ChoiceComponent } from '../shared/choice.component';
import { namedChoices } from '../core/choice';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { ApiFailure } from '../core/api-client';
import { LedgerService } from '../core/ledger.service';
import { ReportsService } from '../core/reports.service';
import { csvDestination } from '../core/native-csv-export';
import { CsvExportCancelled, CsvExportFlow, CsvOutputFailure } from '../core/csv-export';
import { wallTime, type Category, type MovementType } from '../core/ledger';
import { chartWidth, donutBackground, greetingDate, leadingSlice, monthRange, percentageLabel, reportCents, sliceColors, type Dashboard, type ReportSummary, type ReportFilter } from '../core/reports';

@Component({
  selector: 'app-reporting',
  imports: [FormsModule, UiIconComponent, ChoiceComponent, MascotComponent],
  templateUrl: './reporting.component.html',
  styleUrl: './reporting.component.css',
})
export class ReportingComponent implements OnInit, OnDestroy {
  readonly choices = namedChoices;
  @Input() section: 'dashboard' | 'summary' = 'dashboard';
  readonly navigate = output<string>();
  private readonly auth = inject(AuthService);
  private readonly reports = inject(ReportsService);
  private readonly ledger = inject(LedgerService);
  private readonly router = inject(Router);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly csvFlow = new CsvExportFlow(this.auth.session, filter => this.reports.client.csv(filter), csvDestination);
  private appliedFilter?: ReportFilter;
  private generation = 0;
  private destroyed = false;
  readonly dashboard = signal<Dashboard | undefined>(undefined);
  readonly summary = signal<ReportSummary | undefined>(undefined);
  readonly categories = signal<Category[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly hidden = signal(true);
  readonly name = signal('');
  readonly today = signal('');
  readonly leading = leadingSlice;
  readonly percentage = percentageLabel;
  readonly exporting = signal(false);
  readonly exportMessage = signal('');
  readonly csvAvailable = () => csvDestination.available();
  readonly colors = sliceColors;
  readonly donut = donutBackground;
  readonly width = chartWidth;
  month = '';
  from = '';
  to = '';
  type: '' | MovementType = '';
  category = '';
  zone = 'America/Guayaquil';
  ngOnInit(): void { void this.load(); }
  ngOnDestroy(): void { this.destroyed = true; this.csvFlow.dispose(); this.clear(); }
  @HostListener('window:fincontrol:background')
  clear(): void {
    this.generation++;
    this.csvFlow.redact(); this.appliedFilter = undefined;
    this.dashboard.set(undefined); this.summary.set(undefined); this.categories.set([]);
    this.name.set(''); this.today.set(''); this.hidden.set(true); this.error.set(''); this.loading.set(false);
    this.month = ''; this.from = ''; this.to = ''; this.type = ''; this.category = '';
    this.zone = 'America/Guayaquil';
    // Aviso genérico de la última exportación: no contiene cifras, rutas ni CSV.
    // Conservarlo al volver del selector Android para no ocultar su resultado.
  }
  @HostListener('window:fincontrol:foreground')
  foreground(): void { if (!this.destroyed) void this.load(); }
  async load(): Promise<void> {
    if (this.loading() || this.destroyed) return;
    const generation = ++this.generation, current = () => !this.destroyed && generation === this.generation;
    this.loading.set(true); this.error.set(''); this.dashboard.set(undefined); this.summary.set(undefined);
    this.appliedFilter = undefined;
    try {
      const profile = await this.auth.session.profile();
      if (!current()) return;
      this.zone = profile.timezone; this.name.set(profile.name);
      this.today.set(greetingDate(new Date().toISOString(), profile.timezone));
      if (!this.month) this.month = wallTime(new Date().toISOString(), profile.timezone).slice(0, 7);
      const range = monthRange(this.month);
      if (!this.from) this.from = range.from;
      if (!this.to) this.to = range.to;
      if (this.section === 'dashboard') {
        const value = await this.reports.client.dashboard(this.month);
        if (current()) { this.zone = value.period.timezone; this.dashboard.set(value); }
      } else {
        const [value, categories] = await Promise.all([
          this.reports.client.summary({ from: this.from, to: this.to,
            ...(this.type ? { type: this.type } : {}), ...(this.category ? { category_id: this.category } : {}) }),
          this.ledger.client.categories(),
        ]);
        if (current()) {
          this.zone = value.period.timezone; this.summary.set(value); this.categories.set(categories);
          this.appliedFilter = { from: value.period.from, to: value.period.to,
            ...(value.filters.type ? { type: value.filters.type } : {}),
            ...(value.filters.category_id ? { category_id: value.filters.category_id } : {}) };
        }
      }
    } catch (error) {
      if (!current()) return;
      if (!this.auth.session.active || error instanceof ApiFailure && error.status === 401) {
        this.auth.signedIn.set(false);
        await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      } else {
        this.error.set(error instanceof ApiFailure && error.status === 422
          ? 'Revisa las fechas y los filtros. La fecha final es exclusiva y debe ser posterior a la inicial.'
          : 'No pudimos cargar tus estadísticas. Comprueba la conexión con la API y vuelve a intentarlo.');
        queueMicrotask(() => { if (current()) this.element.nativeElement.querySelector<HTMLElement>('#report-error')?.focus(); });
      }
    } finally { if (current()) this.loading.set(false); }
  }
  async exportCsv(mode: 'save' | 'share'): Promise<void> {
    if (this.loading() || this.exporting() || !this.appliedFilter || this.destroyed) return;
    const version = this.auth.session.version;
    this.exporting.set(true); this.exportMessage.set('Preparando tu reporte…');
    try {
      const result = await this.csvFlow.export(mode, this.appliedFilter);
      if (this.destroyed || version !== this.auth.session.version) return;
      this.exportMessage.set(result.status === 'chooser_opened'
        ? 'Se abrió el selector de Android. Esto no confirma que el archivo se haya enviado.'
        : result.status === 'saved' ? result.temporary_cleanup
          ? 'Reporte guardado en el destino elegido. Esa copia queda bajo tu control.'
          : 'Reporte guardado, pero no se confirmó la retirada de su copia temporal. Usa Retirar copias temporales.'
        : result.temporary_cleanup ? 'Exportación cancelada; no se confirmó ningún guardado.'
          : 'Exportación cancelada. No se confirmó la retirada de su copia temporal.');
    } catch (error) {
      if (this.destroyed || version !== this.auth.session.version) return;
      if (error instanceof ApiFailure && error.status === 401) {
        this.auth.signedIn.set(false);
        await this.router.navigateByUrl('/acceso', { replaceUrl: true });
      } else this.exportMessage.set(error instanceof CsvExportCancelled
        ? 'Exportación cancelada al salir de la vista o enviar la app al fondo.'
        : error instanceof CsvOutputFailure && error.reason === 'write_failed'
          ? 'No se pudo completar el guardado. Revisa si quedó un archivo incompleto en el destino antes de reintentar.'
          : error instanceof ApiFailure && [413, 422].includes(error.status)
            ? 'El reporte es demasiado grande. Elige un periodo más corto o aplica más filtros.'
            : 'No se pudo preparar el reporte. Comprueba la conexión y las copias temporales antes de reintentar.');
    } finally { if (!this.destroyed) this.exporting.set(false); }
  }
  async clearExports(): Promise<void> {
    if (this.exporting() || this.destroyed) return;
    this.exporting.set(true);
    try {
      await csvDestination.clear();
      if (!this.destroyed) this.exportMessage.set('Copias temporales privadas retiradas. Las copias guardadas o enviadas fuera de FinControl no se eliminan.');
    } catch {
      if (!this.destroyed) this.exportMessage.set('No se pudo confirmar la retirada de todas las copias temporales.');
    } finally { if (!this.destroyed) this.exporting.set(false); }
  }
  maximum(value: Dashboard): string {
    return value.trend.reduce((max, item) => [item.income, item.expense].reduce(
      (current, amount) => reportCents(amount) > reportCents(current) ? amount : current, max), '0.00');
  }
  date(instant: string): string { return wallTime(instant, this.zone).replace('T', ' · '); }
}
