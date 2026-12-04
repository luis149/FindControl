import { Capacitor, registerPlugin } from '@capacitor/core';
import { record } from './api-client';
import { CsvOutputFailure, type CsvDestination, type CsvOutputResult } from './csv-export';

interface CsvExportBridge {
  save(options: { csv: string; confirmed: true }): Promise<unknown>;
  share(options: { csv: string; confirmed: true }): Promise<unknown>;
  cancel(options: { confirmed: true }): Promise<unknown>;
  clear(options: { confirmed: true }): Promise<unknown>;
}
const bridge = registerPlugin<CsvExportBridge>('CsvExport');
const available = () => Capacitor.getPlatform() === 'android' && Capacitor.isPluginAvailable('CsvExport');
function failure(error: unknown): CsvOutputFailure {
  const code = record(error) ? error['code'] : undefined;
  return new CsvOutputFailure(code === 'CSV_EXPORT_WRITE_FAILED' ? 'write_failed'
    : code === 'CSV_EXPORT_CLEANUP_FAILED' ? 'cleanup_failed' : 'unavailable');
}
export const csvDestination: CsvDestination = {
  available,
  async output(mode, csv): Promise<CsvOutputResult> {
    if (!available()) throw new CsvOutputFailure('unavailable');
    try {
      const result = await bridge[mode]({ csv, confirmed: true });
      if (!record(result)) throw new CsvOutputFailure('unavailable');
      if (mode === 'share' && result['status'] === 'chooser_opened') return { status: 'chooser_opened' };
      if (['saved', 'cancelled'].includes(String(result['status'])) && typeof result['temporary_cleanup'] === 'boolean'
        && (mode === 'save' || result['status'] === 'cancelled')) {
        return { status: result['status'] as 'saved' | 'cancelled', temporary_cleanup: result['temporary_cleanup'] };
      }
      throw new CsvOutputFailure('unavailable');
    } catch (error) { throw error instanceof CsvOutputFailure ? error : failure(error); }
  },
  async cancel() {
    if (!available()) return;
    try { await bridge.cancel({ confirmed: true }); } catch (error) { throw failure(error); }
  },
  async clear() {
    if (!available()) return;
    try {
      const result = await bridge.clear({ confirmed: true });
      if (!record(result) || result['cleared'] !== true) throw new CsvOutputFailure('cleanup_failed');
    } catch { throw new CsvOutputFailure('cleanup_failed'); }
  },
};
