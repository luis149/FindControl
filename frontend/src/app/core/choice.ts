export interface ChoiceOption { value: string; label: string; disabled?: boolean }
export function namedChoices(rows: readonly { id: string; name: string; type?: string; active?: boolean }[],
  emptyLabel: string, showType = false): ChoiceOption[] {
  return [{ value: '', label: emptyLabel }, ...rows.map(row => ({
    value: row.id, label: row.name + (showType ? ` · ${row.type === 'income' ? 'Ingreso' : 'Gasto'}` : '')
      + (row.active === false ? ' (inactiva)' : ''),
  }))];
}
export function choiceLabel(options: readonly ChoiceOption[], value: string, placeholder: string): string {
  return options.find(option => option.value === value)?.label ?? placeholder;
}
/** Solo navegación visual: mover el foco nunca confirma ni cambia el formulario. */
export function choiceIndex(options: readonly ChoiceOption[], current: number, key: string): number {
  const enabled = options.flatMap((option, index) => option.disabled ? [] : [index]);
  if (!enabled.length) return -1;
  if (key === 'Home') return enabled[0] ?? -1;
  if (key === 'End') return enabled.at(-1) ?? -1;
  const position = enabled.indexOf(current);
  const step = key === 'ArrowUp' ? -1 : 1;
  return enabled[(position + step + enabled.length) % enabled.length] ?? -1;
}
