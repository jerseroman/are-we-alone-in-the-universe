// Display metadata and accessible controls only. Population profiles, selection state,
// numerical integration and result invalidation are owned by calculator-core/app.
(function initialiseGalacticObservationUi(global) {
  'use strict';

  const sourceOrder = Object.freeze(['gaia', 'vvv', 'twomass', 'apogee']);
  const sources = Object.freeze({
    gaia: Object.freeze({ id: 'gaia', label: 'Gaia DR3', inventory: 'About 1.8 billion catalogue sources' }),
    vvv: Object.freeze({ id: 'vvv', label: 'VVV / VVVX', inventory: 'More than 1.5 billion detected objects' }),
    twomass: Object.freeze({ id: 'twomass', label: '2MASS', inventory: 'About 471 million point sources' }),
    apogee: Object.freeze({ id: 'apogee', label: 'APOGEE - Imig et al. (2025)', inventory: '203,197 red giant branch tracers' })
  });
  global.GALACTIC_DATA_SOURCES = sources;
  global.GALACTIC_DATA_SOURCE_ORDER = sourceOrder;

  const countFormatter = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 });
  const compactCountFormatter = new Intl.NumberFormat('en-US', {
    notation: 'compact', compactDisplay: 'short', maximumSignificantDigits: 4
  });
  const labelFor = id => sources[id]?.label || String(id || 'the existing model');
  const getState = () => typeof global.getGalacticDataSourceState === 'function'
    ? global.getGalacticDataSourceState()
    : { selectedId: 'gaia', appliedId: null, supported: false,
      reason: 'A regional profile is not currently available for this source.' };

  const formatCount = value => Number.isFinite(value) && value >= 0
    ? countFormatter.format(value) : 'Unavailable';

  // These diagnostics never select a source or modify a calculation input. Only
  // table bodies are replaced; the disclosure, controls and keyboard focus stay.
  function replaceDiagnosticRows(targetId, rows, columns) {
    const target = document.getElementById(targetId);
    if (!target) return;
    const key = JSON.stringify(rows);
    if (target.dataset.rows === key) return;
    target.replaceChildren(...rows.map(row => {
      const tr = document.createElement('tr');
      tr.dataset.profileId = row.id;
      tr.dataset.applied = String(row.selected === true);
      const label = document.createElement('th');
      label.scope = 'row';
      label.textContent = labelFor(row.id);
      if (row.selected) {
        const badge = document.createElement('span');
        badge.className = 'galaxy-diagnostics-applied';
        badge.textContent = 'Applied';
        label.append(' ', badge);
      }
      tr.append(label);
      columns.forEach(column => {
        const cell = document.createElement('td');
        const value = row[column];
        cell.dataset.diagnosticValue = column;
        if (Number.isFinite(value) && value >= 0) cell.dataset.value = String(value);
        cell.textContent = column === 'relativeToSelected'
          ? Number.isFinite(value) ? `${value.toFixed(3)}×` : '-'
          : Number.isFinite(value) && value >= 0 ? compactCountFormatter.format(value) : 'Unavailable';
        if (Number.isFinite(value) && value >= 0 && column !== 'relativeToSelected') {
          cell.title = `${countFormatter.format(value)} stars (B = billion, M = million)`;
          cell.setAttribute('aria-label', `${countFormatter.format(value)} stars`);
        }
        tr.append(cell);
      });
      return tr;
    }));
    target.dataset.rows = key;
  }

  function replaceDiagnosticList(targetId, items) {
    const target = document.getElementById(targetId);
    if (!target) return;
    const notes = Array.isArray(items) ? items.filter(item => typeof item === 'string' && item.trim()) : [];
    const key = JSON.stringify(notes);
    if (target.dataset.notes === key) return;
    target.replaceChildren(...notes.map(note => {
      const item = document.createElement('li');
      item.textContent = note;
      return item;
    }));
    target.dataset.notes = key;
  }

  function renderGalacticModelDiagnostics() {
    if (typeof document === 'undefined' || !document.getElementById('galaxy-model-diagnostics')) return;
    const report = typeof global.getGalacticModelDiagnostics === 'function'
      ? global.getGalacticModelDiagnostics() : null;
    const context = document.getElementById('galaxy-diagnostics-context');
    const status = document.getElementById('galaxy-diagnostics-status');
    const results = document.getElementById('galaxy-diagnostics-results');
    const rows = Array.isArray(report?.comparisonRows) ? report.comparisonRows : [];
    const available = report?.available === true && rows.length > 0;
    if (context) {
      const annulus = report?.annulusKpc;
      const bounds = Array.isArray(annulus) && annulus.length === 2 && annulus.every(Number.isFinite)
        ? `${annulus[0].toFixed(1)}-${annulus[1].toFixed(1)} kpc` : 'the selected annulus';
      context.textContent = report
        ? `All comparison profiles use the same assumed ${formatCount(report.assumedTotalStars)} stars on the modelled 3-20 kpc disk, evaluated in ${bounds}. ` +
          (report.activeProfileId
            ? `${labelFor(report.activeProfileId)} is applied; other rows are hypothetical alternatives.`
            : 'No compared profile is applied. These hypothetical rows do not replace the current count source.')
        : 'Scientific diagnostics are not available yet. The active calculation is unchanged.';
    }
    if (status) {
      status.hidden = available;
      status.textContent = available ? '' : report?.reason || 'Comparison unavailable until the model inputs are ready.';
    }
    if (results) results.hidden = !available;
    replaceDiagnosticRows('galaxy-diagnostics-comparison-rows', available ? rows : [],
      ['geometricCount', 'weightedCount', 'relativeToSelected']);
    replaceDiagnosticRows('galaxy-diagnostics-weight-rows', available ? rows : [],
      ['geometricCount', 'metallicityOnlyCount', 'supernovaOnlyCount', 'weightedCount']);
    const spread = document.getElementById('galaxy-diagnostics-spread');
    const range = report?.betweenModelRange;
    if (spread) spread.textContent = available && Number.isFinite(range?.min) && Number.isFinite(range?.max)
      ? `Weighted-count spread between these profile scenarios: ≈ ${formatCount(range.min)}-${formatCount(range.max)} stars` +
        (Number.isFinite(range.ratio) ? ` (largest/smallest ${range.ratio.toFixed(3)}×).` : '.') : '';
    replaceDiagnosticList('galaxy-diagnostics-included', report?.uncertaintyBudget?.included);
    replaceDiagnosticList('galaxy-diagnostics-excluded', report?.uncertaintyBudget?.excluded);

    const sensitivity = report?.normalizationSensitivity;
    const rangeStatus = document.getElementById('galaxy-normalization-status');
    const rangeResults = document.getElementById('galaxy-normalization-results');
    const sensitivityValid = available && sensitivity?.status === 'valid';
    if (rangeStatus) {
      rangeStatus.textContent = sensitivityValid
        ? `Deterministic what-if: ${formatCount(sensitivity.minTotal)}-${formatCount(sensitivity.maxTotal)} total stars on 3-20 kpc. No probability is assigned to this range; the active result and Monte Carlo inputs are unchanged.`
        : !available && sensitivity?.status === 'valid'
        ? report?.reason || 'The sensitivity comparison is unavailable for the current annulus.'
        : sensitivity?.reason || (sensitivity?.status === 'invalid'
          ? 'Enter a finite, non-negative lower total and upper total enclosing the current assumed total.'
          : 'No sensitivity range has been supplied.');
      rangeStatus.dataset.state = sensitivity?.status || 'not-configured';
    }
    ['galaxy-normalization-low', 'galaxy-normalization-high'].forEach(id => {
      const input = document.getElementById(id);
      if (input) input.setAttribute('aria-invalid', String(sensitivity?.status === 'invalid'));
    });
    if (rangeResults) rangeResults.hidden = !sensitivityValid;
    replaceDiagnosticRows('galaxy-normalization-rows', sensitivityValid
      ? (sensitivity.rows || []).map(row => ({ ...row, selected: row.id === report.activeProfileId })) : [],
    ['minCount', 'maxCount']);
  }

  function renderGalacticDataSourceUi() {
    if (typeof document === 'undefined') return;
    const root = document.getElementById('galactic-data-sources');
    if (!root) return;
    const state = getState() || {};
    const selectedId = sourceOrder.includes(state.selectedId) ? state.selectedId : 'gaia';
    const focusedId = root.querySelector('.galaxy-data-tabs')?.contains(document.activeElement)
      ? document.activeElement.dataset.galacticSource : null;
    const rovingId = sourceOrder.includes(focusedId) ? focusedId : selectedId;
    const geometry = typeof global.getRadialDistanceGeometry === 'function'
      ? global.getRadialDistanceGeometry() : null;
    const region = geometry && Number.isFinite(geometry.innerKpc) && Number.isFinite(geometry.outerKpc)
      ? `${geometry.innerKpc.toFixed(1)}-${geometry.outerKpc.toFixed(1)} kpc` : 'Regional bounds unavailable';
    const selectedApplied = state.appliedId === selectedId;
    const activeHere = state.supported === true && selectedApplied;
    const usableCount = activeHere && typeof state.count === 'number' && Number.isFinite(state.count) && state.count >= 0;
    const status = document.getElementById('galaxy-data-state');
    if (status) {
      status.textContent = state.status === 'outside-profile-support' && selectedApplied
        ? `${labelFor(selectedId)} remains selected, but its annulus is outside calculation support. Calculation is blocked. ${state.reason || ''}`.trim()
        : activeHere
        ? `${labelFor(selectedId)} profile applied to the calculation. ${state.profileLabel || ''}`.trim()
        : `${labelFor(selectedId)} is displayed, not applied. ` + (state.appliedId
          ? `The current calculation uses ${labelFor(state.appliedId)}.`
          : 'The current calculation retains its existing count source.');
    }
    const referenceButton = document.getElementById('galaxy-data-reference');
    if (referenceButton) referenceButton.disabled = !state.appliedId;
    const normalizationLink = root.querySelector('[data-galaxy-data-normalization-link]');
    if (normalizationLink) normalizationLink.hidden = !state.appliedId;

    sourceOrder.forEach(id => {
      const selected = id === selectedId;
      const tab = document.getElementById('galaxy-data-tab-' + id);
      const panel = document.getElementById('galaxy-data-panel-' + id);
      if (tab) {
        tab.setAttribute('aria-selected', String(selected));
        tab.tabIndex = id === rovingId ? 0 : -1;
      }
      if (!panel) return;
      panel.hidden = !selected;
      const regionOutput = panel.querySelector('[data-galaxy-data-region]');
      if (regionOutput) regionOutput.textContent = region;
      if (!selected) return;

      const result = panel.querySelector('[data-galaxy-data-result]');
      const support = panel.querySelector('[data-galaxy-data-support]');
      const uncertainty = panel.querySelector('[data-galaxy-data-uncertainty]');
      const unweighted = panel.querySelector('[data-galaxy-data-unweighted]');
      const limitations = panel.querySelector('[data-galaxy-data-profile-limits]');
      const limitationsDetails = panel.querySelector('[data-galaxy-data-profile-details]');
      if (result) {
        if (usableCount) {
          result.textContent = `${state.quantityLabel || 'Estimated stars in the selected annulus'}: ≈ ${countFormatter.format(state.count)}`;
          result.dataset.count = String(state.count);
        } else {
          result.textContent = selectedApplied ? 'Regional estimate unavailable for these settings.' : 'No count from this source is applied.';
          delete result.dataset.count;
        }
      }
      if (support) support.textContent = [state.supportText, state.normalizationText,
        !usableCount ? state.reason : ''].filter(Boolean).join(' ') ||
        'A catalogue inventory is not a completeness-corrected count of all stars in this annulus.';
      if (uncertainty) uncertainty.textContent = state.uncertaintyText ||
        'Published profile-parameter uncertainty is not propagated by the current Monte Carlo calculation.';
      if (unweighted) {
        const usableUnweighted = usableCount && typeof state.unweightedCount === 'number' &&
          Number.isFinite(state.unweightedCount) && state.unweightedCount >= 0;
        unweighted.hidden = !usableUnweighted;
        unweighted.textContent = usableUnweighted
          ? `Before metallicity and supernova-survival weights: ≈ ${countFormatter.format(state.unweightedCount)} stars` : '';
        if (usableUnweighted) unweighted.dataset.count = String(state.unweightedCount);
        else delete unweighted.dataset.count;
      }
      if (limitations) {
        const notes = Array.isArray(state.profileLimitations) ? state.profileLimitations.filter(note => typeof note === 'string' && note.trim()) : [];
        limitations.hidden = notes.length === 0;
        if (limitationsDetails) limitationsDetails.hidden = notes.length === 0;
        const markupKey = JSON.stringify(notes);
        if (limitations.dataset.notes !== markupKey) {
          limitations.replaceChildren(...notes.map(note => {
            const item = document.createElement('li');
            item.textContent = note;
            return item;
          }));
          limitations.dataset.notes = markupKey;
        }
      }
    });
    renderGalacticModelDiagnostics();
  }

  function initGalacticDataSourceUi() {
    if (typeof document === 'undefined') return;
    const root = document.getElementById('galactic-data-sources');
    const tabs = root?.querySelector('.galaxy-data-tabs');
    if (!tabs || tabs.dataset.sourceTabsBound === 'true') return;
    tabs.dataset.sourceTabsBound = 'true';
    root.querySelectorAll('[data-galaxy-diagnostic-control]').forEach(input => {
      input.addEventListener('input', renderGalacticModelDiagnostics);
      input.addEventListener('change', renderGalacticModelDiagnostics);
    });
    const reference = document.getElementById('galaxy-data-reference');
    reference?.addEventListener('click', () => {
      if (typeof global.restoreGalacticReferenceDensity === 'function') global.restoreGalacticReferenceDensity();
      renderGalacticDataSourceUi();
    });
    root.querySelector('[data-galaxy-data-normalization-link]')?.addEventListener('click', event => {
      const target = document.getElementById('adv_N_total_stars');
      if (!target || target.disabled || target.getBoundingClientRect().height === 0) return;
      event.preventDefault();
      // Centre the existing control below the sticky equation instead of leaving
      // the native fragment target concealed at the very top of the viewport.
      target.scrollIntoView({ behavior: 'instant', block: 'center' });
      target.focus({ preventScroll: true });
    });
    tabs.addEventListener('click', event => {
      const tab = event.target.closest('[data-galactic-source]');
      if (!tab || !tabs.contains(tab)) return;
      const id = tab.dataset.galacticSource;
      if (!sourceOrder.includes(id)) return;
      if (typeof global.selectGalacticDataSource === 'function') global.selectGalacticDataSource(id);
      renderGalacticDataSourceUi();
    });
    tabs.addEventListener('keydown', event => {
      const tab = event.target.closest('[data-galactic-source]');
      if (!tab || !tabs.contains(tab)) return;
      const current = sourceOrder.indexOf(tab.dataset.galacticSource);
      let next;
      if (event.key === 'ArrowRight') next = (current + 1) % sourceOrder.length;
      else if (event.key === 'ArrowLeft') next = (current + sourceOrder.length - 1) % sourceOrder.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = sourceOrder.length - 1;
      else return;
      // Manual activation: arrows move focus only; Enter/Space activate the native
      // button and explicitly select/recalculate, preventing accidental model edits.
      event.preventDefault();
      tabs.querySelectorAll('[data-galactic-source]').forEach(button => { button.tabIndex = -1; });
      const nextTab = document.getElementById('galaxy-data-tab-' + sourceOrder[next]);
      if (nextTab) { nextTab.tabIndex = 0; nextTab.focus(); }
    });
    renderGalacticDataSourceUi();
  }

  global.renderGalacticDataSourceUi = renderGalacticDataSourceUi;
  global.renderGalacticModelDiagnostics = renderGalacticModelDiagnostics;
  global.initGalacticDataSourceUi = initGalacticDataSourceUi;
  if (typeof global.addEventListener === 'function') global.addEventListener('load', initGalacticDataSourceUi);
})(globalThis);
