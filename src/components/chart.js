/*
 * wts-ui chart helper — call prepareChart(svg) on inline SVG charts that use
 * .wts-chart-bar / .wts-chart-line / .wts-chart-dot classes to normalize line
 * paths for CSS draw animations and replay them on demand.
 */
export function prepareChart(svg) {
  if (!svg) return svg;
  svg.classList.add('wts-chart');
  svg.querySelectorAll('.wts-chart-line, .wts-chart-line-geo').forEach((line) => {
    try {
      line.setAttribute('pathLength', '1');
    } catch {
      // Ignore non-geometry elements.
    }
  });
  return svg;
}

export function replayChart(svg) {
  if (!svg) return;
  // Remove/re-add the class to restart CSS animations without inline styles.
  svg.classList.remove('wts-chart');
  void svg.getBoundingClientRect();
  svg.classList.add('wts-chart');
}
