/*
 * wts-ui sortable table enhancement (TanStack Table-inspired minimal core).
 * Mark header buttons with data-wts-sort="text|number" inside th elements.
 * Rows can provide data-value on cells for numeric/date sorting.
 */
export function compareCells(a, b, type = 'text', direction = 'asc') {
  const dir = direction === 'desc' ? -1 : 1;
  if (type === 'number') {
    const na = Number.parseFloat(String(a).replace(',', '.'));
    const nb = Number.parseFloat(String(b).replace(',', '.'));
    const fa = Number.isFinite(na) ? na : -Infinity;
    const fb = Number.isFinite(nb) ? nb : -Infinity;
    return (fa - fb) * dir;
  }
  const sa = String(a ?? '').trim();
  const sb = String(b ?? '').trim();
  return (
    sa.localeCompare(sb, undefined, { numeric: true, sensitivity: 'base' }) * dir
  );
}

export function enhanceTable(table) {
  if (!table || table._wtsTableEnhanced) return table;
  table._wtsTableEnhanced = true;

  table.addEventListener('click', (event) => {
    const button = event.target instanceof Element
      ? event.target.closest('button[data-wts-sort]')
      : null;
    if (!button || !table.contains(button)) return;
    const th = button.closest('th');
    const row = th?.parentElement;
    const headerRow = row ?? table.tHead?.rows[0];
    if (!th || !headerRow) return;
    const columnIndex = [...headerRow.children].indexOf(th);
    if (columnIndex < 0) return;

    const nextDirection =
      th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    for (const header of headerRow.children) header.removeAttribute('aria-sort');
    th.setAttribute('aria-sort', nextDirection);

    const body = table.tBodies[0];
    if (!body) return;
    const type = button.dataset.wtsSort || 'text';
    const rows = [...body.rows];
    rows.sort((rowA, rowB) => {
      const cellA = rowA.cells[columnIndex];
      const cellB = rowB.cells[columnIndex];
      const valueA = cellA?.dataset.value ?? cellA?.textContent ?? '';
      const valueB = cellB?.dataset.value ?? cellB?.textContent ?? '';
      return compareCells(valueA, valueB, type, nextDirection);
    });
    for (const tr of rows) body.append(tr);
    table.dispatchEvent(
      new CustomEvent('wts-sort', {
        bubbles: true,
        detail: { column: columnIndex, direction: nextDirection, type },
      })
    );
  });

  return table;
}

export function enhanceTables(root = document) {
  root.querySelectorAll('table.wts-table').forEach((table) => enhanceTable(table));
}

if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => enhanceTables(), { once: true });
  } else {
    enhanceTables();
  }
}
