function toggleSection(btn) {
  const body = btn.previousElementSibling;
  if (!body) return;
  const isOpen = body.classList.contains('open');
  body.classList.toggle('open', !isOpen);
  btn.textContent = isOpen ? 'Read more ↓' : 'Read less ↑';
}
window.toggleSection = toggleSection;

function toggleInterval(id) {
  const row = byId('interval-' + id);
  if (!row) return;

  const btn = document.querySelector('#card-' + id + ' .interval-toggle');
  const visible = row.classList.contains('visible');

  row.classList.toggle('visible', !visible);
  if (btn) {
    btn.classList.toggle('active', !visible);
    btn.setAttribute('aria-expanded', String(!visible));
  }
}
window.toggleInterval = toggleInterval;

function toggleAllIntervals() {
  intervalsVisible = !intervalsVisible;

  document
    .querySelectorAll('.interval-row')
    .forEach(r => r.classList.toggle('visible', intervalsVisible));

  document
    .querySelectorAll('.interval-toggle')
    .forEach(b => b.classList.toggle('active', intervalsVisible));

  const btn = byId('global-interval-btn');
  if (btn) {
    btn.textContent = intervalsVisible ? 'Hide intervals' : 'Show ±min/max';
    btn.classList.toggle('active', intervalsVisible);
  }
}
window.toggleAllIntervals = toggleAllIntervals;

function getVisibleIntervalMap() {
  const out = {};
  document.querySelectorAll('.interval-row[id^="interval-"]').forEach(row => {
    out[row.id.replace(/^interval-/, '')] = row.classList.contains('visible');
  });
  return out;
}
window.getVisibleIntervalMap = getVisibleIntervalMap;

const LEGACY_RESEARCH_FILTER_TOGGLE_IDS = Object.freeze({
  f_H2O: 'H2O-toggle',
  f_CHNOPS: 'CHNOPS-toggle',
  f_complex_life: 'complex-life-toggle',
  f_x: 'x-toggle'
});

const PRIMARY_RESEARCH_FILTER_IDS = Object.freeze([
  'N_GHZ',
  'f_sun_type',
  'f_sun_age'
]);

function initIntroductionDropdownLayout() {
  if (typeof document.querySelector !== 'function' || typeof document.createElement !== 'function') return;
  const page = document.querySelector('.page');
  const header = document.querySelector('.header');
  const intro = document.querySelector('.intro-dropdown');
  const equationPanel = byId('research-equation-panel');
  if (!page || !header || !intro || !equationPanel) return;

  let staticShell = document.querySelector('.static-research-shell');
  if (!staticShell) {
    staticShell = document.createElement('div');
    staticShell.className = 'static-research-shell';
    equationPanel.parentNode.insertBefore(staticShell, equationPanel);
  }

  // Keep the page in this visual order:
  // site header -> Read Introduction dropdown -> sticky Active Research Equation.
  // Only the equation panel is sticky; everything above it scrolls away naturally.
  if (header.parentNode !== page) page.insertBefore(header, page.firstChild);
  if (staticShell.parentNode !== page) page.insertBefore(staticShell, equationPanel);
  if (intro.parentNode !== page || intro.nextElementSibling !== staticShell) page.insertBefore(intro, staticShell);
  if (equationPanel.parentNode !== staticShell) staticShell.appendChild(equationPanel);
}

function initFullscreenControl() {
  const root = document.documentElement;
  const button = byId('fullscreen-toggle');
  if (!button || !document.fullscreenEnabled || !root.requestFullscreen || !document.exitFullscreen) return;
  const status = byId('fullscreen-status');
  const sync = () => {
    const active = document.fullscreenElement === root;
    button.querySelector('span').textContent = active ? 'Exit fullscreen' : 'Fullscreen';
    button.title = active ? 'Exit fullscreen (Esc)' : 'Use the full screen';
    status.textContent = '';
  };
  button.hidden = false;
  button.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await root.requestFullscreen();
    } catch {
      status.textContent = 'Fullscreen unavailable. Check your browser permissions.';
    }
  });
  document.addEventListener('fullscreenchange', sync);
  sync();
}

function initAdaptiveWorkspace() {
  const rail = byId('workspace-rail');
  if (!rail || typeof window.matchMedia !== 'function') return;
  const root = document.documentElement;
  const controls = document.querySelector('.layout-switch');
  const nav = document.querySelector('.workspace-nav');
  const main = nav.parentElement;
  const equation = byId('research-equation-panel');
  const insights = byId('model-insights');
  const disclosure = byId('equation-alerts-disclosure');
  const desktop = window.matchMedia('(min-width: 1440px)');
  const preference = 'exoearth.workspace.layout';
  let choice = 'wide';
  try {
    if (localStorage.getItem(preference) === 'standard') choice = 'standard';
  } catch { /* Storage is optional for local files and private sessions. */ }

  // Use one set of live controls. Moving them keeps listeners, input values and
  // scientific state intact. The inline and sidebar disclosures open independently.
  const expanded = { standard: false, wide: true };
  const syncShellHeight = () => {
    root.style.setProperty('--shell-height', Math.ceil(getStaticResearchShellHeight()) + 'px');
  };
  function applyLayout() {
    const wide = desktop.matches && choice === 'wide';
    const layout = wide ? 'wide' : 'standard';
    controls.hidden = !desktop.matches;
    controls.querySelectorAll('button').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.layoutChoice === layout));
    });
    const previous = root.dataset.layout;
    if (previous === layout) return;
    if (previous) expanded[previous] = disclosure.open;
    root.dataset.layout = layout;
    if (wide || previous === 'wide') {
      const focused = document.activeElement;
      const keepOpen = disclosure.contains(focused) && disclosure.open;
      rail.hidden = !wide;
      const host = wide ? insights : equation;
      host.append(byId('equation-state-note'), byId('model-gap'), disclosure);
      (wide ? rail : main).prepend(nav);
      disclosure.open = keepOpen || expanded[layout];
      if (focused && focused !== document.body && document.activeElement !== focused) {
        focused.focus({ preventScroll: true });
      }
    }
    syncShellHeight();
  }
  controls.querySelectorAll('button').forEach(button => button.addEventListener('click', () => {
    choice = button.dataset.layoutChoice;
    try { localStorage.setItem(preference, choice); } catch { /* Session only. */ }
    applyLayout();
  }));
  desktop.addEventListener('change', applyLayout);
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(syncShellHeight).observe(equation.parentElement);
  }
  applyLayout();
  initFullscreenControl();
}

function initFilterWorkspaceLayout() {
  const filterPanel = byId('astronomic-filters-panel');
  const advancedPanel = byId('adv-panel');
  const simulationPanel = byId('simulation-controls-panel');
  const primaryGrid = byId('astronomic-filter-grid');
  const hypotheticalGrid = byId('hypothetical-filter-grid');
  if (!filterPanel) return;

  // Collect the base cards before the overlap-prone ones become optional rows.
  if (primaryGrid && hypotheticalGrid && hypotheticalGrid.parentNode) {
    while (hypotheticalGrid.firstChild) primaryGrid.appendChild(hypotheticalGrid.firstChild);
    hypotheticalGrid.remove();
  }

  // Keep all modules in the same workspace as the base controls.
  if (advancedPanel && advancedPanel.parentNode !== filterPanel) filterPanel.appendChild(advancedPanel);

  // Monte Carlo settings are controls, not filters, so keep them in their own peer panel.
  if (simulationPanel && simulationPanel.parentNode === filterPanel && filterPanel.parentNode) {
    filterPanel.parentNode.insertBefore(simulationPanel, filterPanel.nextSibling);
  }
}

// Use the base side of each replacement rule, not just today's active warnings.
// Keep the original controls outside adv-options, which is serialized separately.
function initOptionalFilterRows() {
  const rows = byId('optional-filter-rows');
  if (!rows || !rows.append) return;
  // Show possible partners even when the second card is off. Include the
  // alternate sources of rocky composition and water retention, not just
  // whichever source is currently active.
  const partners = new Map();
  for (const rule of FACTOR_OVERLAP_RULES) {
    const pairs = typeof rule.filterIds === 'function'
      ? [false, true].map(on => rule.filterIds({ moduleOn: () => on }))
      : [rule.filterIds];
    for (const pair of pairs) {
      pair.forEach((id, i) => {
        if (!partners.has(id)) partners.set(id, new Set());
        partners.get(id).add(pair[1 - i]);
      });
    }
  }

  for (const { id } of RESEARCH_FILTER_DEFINITIONS) {
    if (!partners.has(id)) continue;
    const card = byId('card-' + id);
    const toggle = card?.querySelector('.research-filter-toggle');
    if (!toggle || card.parentElement === rows) continue;

    const label = card.querySelector('label');
    const name = document.createElement('span');
    name.className = 'adv-module-title';
    name.textContent = label.textContent;
    toggle.querySelector('.toggle-label-text').before(name);
    const badge = document.createElement('span');
    badge.className = 'adv-module-badge';
    badge.textContent = 'Overlap';
    toggle.append(badge);

    const body = document.createElement('div');
    body.className = 'optional-filter-body';
    body.id = 'optional-body-' + id;
    toggle.setAttribute('aria-controls', body.id);
    const fields = document.createElement('div');
    const info = document.createElement('div');
    for (const item of [...card.children]) {
      if (item === toggle || item.matches('.filter-overlap-note')) continue;
      const isField = item.matches('label, .param-inputs, .parameter-calibration');
      (isField ? fields : info).append(item);
    }
    const hint = document.createElement('div');
    hint.className = 'filter-pair-hint';
    hint.append('Possible overlap with: ');
    for (const other of partners.get(id)) {
      const { label, targetId } = getOverlapFilterMetadata(other, { moduleOn: () => true });
      if (hint.childElementCount) hint.append(', ');
      const link = document.createElement('a');
      link.href = '#' + targetId;
      link.textContent = label;
      hint.append(link);
    }
    info.append(hint);
    body.append(fields, info);
    card.append(body);
    rows.append(card);
  }
}

function syncResearchFilterUi() {
  if (typeof RESEARCH_FILTER_DEFINITIONS === 'undefined') return;
  RESEARCH_FILTER_DEFINITIONS.forEach(definition => {
    const enabled = isResearchFilterEnabled(definition.id);
    const control = typeof document.querySelector === 'function'
      ? document.querySelector(`[data-research-filter="${definition.id}"]`)
      : null;
    const card = byId('card-' + definition.id);
    if (control) {
      control.setAttribute('aria-checked', enabled ? 'true' : 'false');
      control.setAttribute('aria-label', `${enabled ? 'Remove' : 'Add'} ${definition.label} ${enabled ? 'from' : 'to'} the research model`);
      const box = control.querySelector('.toggle-box');
      const label = control.querySelector('.toggle-label-text');
      if (box) box.classList.toggle('enabled', enabled);
      if (label) label.textContent = enabled ? 'Selected' : 'Add filter';
    }
    if (card) card.classList.toggle('filter-excluded', !enabled);
    if (card) card.classList.toggle('filter-selected', enabled);
  });
  renderResearchEquation();
}

// The per-card selection describes numeric inputs, never a new multiplier.
// Preserve the origin of a manual edit, but do not attribute its value to a paper.
const cardCalibrationState = new Map();

function getCardCalibrationOptions(id, presetId = getScenarioOriginPreset()) {
  const parameter = globalThis.SCIENTIFIC_PARAMETERS?.[id];
  if (!parameter) return [];
  const preset = PRESETS[presetId] || PRESETS.kepler;
  const bounds = getPresetVisibleBounds(preset, id);
  const variants = [
    { id: 'scenario', label: 'Scenario values', value: preset[id], min: bounds.min, max: bounds.max },
    { id: 'reference', label: 'Registry reference', value: parameter.central, min: parameter.min, max: parameter.max },
    { id: 'lower', label: 'Lower sensitivity', value: parameter.min },
    { id: 'upper', label: 'Upper sensitivity', value: parameter.max }
  ];
  const specific = globalThis.PARAMETER_SOURCE_OPTIONS?.[id];
  if (specific) variants.push(specific);
  variants.push({ id: 'custom', label: 'Custom' });
  return variants.map(option => ({ min: option.value, max: option.value, ...option }));
}

function markCardCalibrationCustom(id) {
  const previous = cardCalibrationState.get(id);
  if (!previous || previous.selection === 'custom') return;
  cardCalibrationState.set(id, { selection: 'custom', origin: previous.selection });
}

function updateCalibrationSelection(id, selection) {
  const option = getCardCalibrationOptions(id).find(o => o.id === selection);
  if (!option) return;
  clearOccurrenceOverlayForManualEdit(id);
  if (selection === 'custom') {
    markCardCalibrationCustom(id);
  } else {
    cardCalibrationState.set(id, { selection, origin: null });
    for (const [suffix, value] of [['', option.value], ['_min', option.min], ['_max', option.max]]) {
      const field = byId(id + suffix);
      if (field) field.value = String(value);
      clearClampWarning(id + suffix);
    }
  }
  invalidateScenarioResults();
  renderResearchEquation();
}

function resetParameterCalibrations() {
  cardCalibrationState.clear();
  RESEARCH_FILTER_DEFINITIONS.forEach(({ id }) => cardCalibrationState.set(id, { selection: 'scenario', origin: null }));
  for (const key of Object.keys(CONDITIONAL_PHYSICS)) {
    const panel = byId('conditional-' + key + '-panel');
    panel?.querySelectorAll?.('input').forEach(el => {
      if (el.type === 'checkbox') el.checked = el.defaultChecked;
      else el.value = el.defaultValue;
    });
  }
}

function initParameterCalibrations() {
  if (!globalThis.SCIENTIFIC_PARAMETERS || !document.createElement) return;
  for (const { id, label } of RESEARCH_FILTER_DEFINITIONS) {
    const card = byId('card-' + id);
    if (!card || !card.appendChild || byId('parameter-calibration-' + id)) continue;
    const container = document.createElement('div');
    container.className = 'parameter-calibration';
    const title = document.createElement('label');
    const select = document.createElement('select');
    const description = document.createElement('small');
    select.id = 'parameter-calibration-' + id;
    select.setAttribute('data-workspace-only', '');
    title.htmlFor = select.id;
    title.textContent = 'Calibration';
    description.id = select.id + '-note';
    select.setAttribute('aria-label', label + ' calibration');
    select.setAttribute('aria-describedby', description.id);
    for (const choice of getCardCalibrationOptions(id)) {
      const option = document.createElement('option');
      option.value = choice.id;
      option.textContent = choice.label;
      select.appendChild(option);
    }
    if (BAYES.pre.overlay_fields.includes(id)) {
      const overlay = document.createElement('option');
      overlay.value = 'overlay';
      overlay.textContent = 'Occurrence overlay';
      overlay.disabled = true;
      overlay.hidden = true;
      select.appendChild(overlay);
    }
    select.addEventListener('change', () => updateCalibrationSelection(id, select.value));
    for (const suffix of ['', '_min', '_max']) {
      const field = byId(id + suffix);
      const markManual = () => markCardCalibrationCustom(id);
      field?.addEventListener('input', markManual);
      field?.addEventListener('change', markManual);
    }
    container.append(title, select, description);
    card.appendChild(container);
  }
}

function serializeParameterCalibrations() {
  const records = {};
  if (!globalThis.SCIENTIFIC_PARAMETERS) return records;
  const full = applyAdvancedModules(getInputs());
  const sources = getTermSources(full);
  const atm = getConditionalStatus('atmosphere') === 'active';
  const tilt = getConditionalStatus('tilt') === 'active';
  for (const { id } of RESEARCH_FILTER_DEFINITIONS) {
    const parameter = globalThis.SCIENTIFIC_PARAMETERS[id];
    if (!parameter) continue;
    const options = getCardCalibrationOptions(id);
    const state = cardCalibrationState.get(id) || { selection: 'scenario' };
    const value = rawNumber(id, null);
    const min = rawNumber(id + '_min', null);
    const max = rawNumber(id + '_max', null);
    const selected = options.find(o => o.id === state.selection);
    const overlay = BAYES[astronomyOverrideMode]?.overlay_fields?.includes(id) && BAYES[astronomyOverrideMode]?.fields?.[id] === value;
    const matches = selected && selected.value === value && selected.min === min && selected.max === max;
    const choice = overlay ? 'overlay' : matches ? selected.id : 'custom';
    const origin = choice === 'custom' ? (state.origin || (state.selection !== 'custom' ? state.selection : null)) : null;
    const originOption = options.find(o => o.id === origin);
    const specific = matches && selected.source;
    const keys = parameter.provenance.sourceKeys;
    const role = !isResearchFilterEnabled(id) ? 'off'
      : (id === 'f_magnetosphere' && atm || id === 'f_lunar_stability' && tilt) ? 'mixture_weight'
      : id === 'f_lunar_stability' && isAdvancedResearchModuleEnabled('spinObliquity') ? 'spin_boost'
      : sources[id] || (id === 'N_GHZ' && getNGHZSource() !== 'manual_raw_N_GHZ') ? 'replaced' : 'active';
    records[id] = {
      selection_id: choice,
      origin_selection_id: origin,
      current_value_source: choice === 'custom' ? 'user_defined' : specific ? 'source_transfer' : choice,
      source_keys: specific ? [specific] : choice === 'reference' ? [...keys] : [],
      origin_source_keys: originOption?.source ? [originOption.source] : origin === 'reference' ? [...keys] : [],
      source_note: specific ? selected.note : null,
      value, min, max, effective_role: role
    };
  }
  return records;
}

function refreshCalibrationControls() {
  if (!document.querySelector?.('.parameter-calibration select')) return;
  const state = getConditionalPhysicsSnapshot();
  const messages = {
    off: 'Off. Ordinary filters apply.',
    paused_by_spin: 'Paused: Spin replaces this branch.',
    requires_tilt_and_moon: 'Paused: select both Lunar Stabilizer and Favorable Tilt.',
    requires_magnetic_field: 'Paused: select Magnetic Field.',
    invalid_probability: 'Enter probabilities between 0 and 1.'
  };
  for (const [key, branch] of Object.entries(state)) {
    const status = byId('conditional-' + key + '-status');
    if (!status) continue;
    status.textContent = branch.active
      ? 'Active: ' + fmtConsoleValue(branch.effective) + (key === 'tilt'
        ? ' tilt suitability. The separate tilt value and overlap control are ignored.'
        : ' retention. The separate atmosphere factor is ignored.')
      : messages[branch.status];
  }
  for (const [id, info] of Object.entries(serializeParameterCalibrations())) {
    const select = byId('parameter-calibration-' + id);
    if (!select) continue;
    const option = info.selection_id;
    select.value = option;
    select.disabled = info.effective_role === 'replaced';
    const notes = [];
    if (select.disabled) notes.push('Replaced by the active model.');
    if (info.selection_id === 'overlay') notes.push(astronomyOverrideMode === 'pre' ? 'Conservative occurrence inputs.' : 'Updated Kepler/Gaia inputs.');
    if (info.selection_id === 'custom') notes.push('User value. References are context only.');
    if (info.selection_id === 'reference') notes.push('Registry value and bounds.');
    if (info.source_note) notes.push(info.source_note);
    if (['lower', 'upper'].includes(option) || info.source_note) notes.push('Fixed in sampling.');
    byId(select.id + '-note').textContent = notes.join(' ');
  }
}

function initResearchFilterControls() {
  if (typeof RESEARCH_FILTER_DEFINITIONS === 'undefined') return;

  RESEARCH_FILTER_DEFINITIONS.forEach(definition => {
    const card = byId('card-' + definition.id);
    if (!card) return;

    const legacyId = LEGACY_RESEARCH_FILTER_TOGGLE_IDS[definition.id];
    const legacyToggle = legacyId ? byId(legacyId) : null;
    const legacyRow = legacyToggle ? legacyToggle.closest('.toggle-row') : null;
    if (legacyRow) legacyRow.remove();

    let control = card.querySelector(`[data-research-filter="${definition.id}"]`);
    if (!control) {
      control = document.createElement('button');
      control.type = 'button';
      control.className = 'research-filter-toggle';
      control.dataset.researchFilter = definition.id;
      control.id = legacyId || 'filter-toggle-' + definition.id;
      control.setAttribute('role', 'switch');
      control.innerHTML =
        '<span class="toggle-box" aria-hidden="true"></span>' +
        '<span class="toggle-label-text"></span>';
      if (typeof card.insertBefore === 'function') card.insertBefore(control, card.firstChild);
      else card.appendChild(control);
    }

    if (control.dataset.filterBound !== 'true') {
      control.dataset.filterBound = 'true';
      control.addEventListener('click', () => {
        const id = control.dataset.researchFilter;
        setResearchFilterEnabled(id, !isResearchFilterEnabled(id));
        syncResearchFilterUi();
        invalidateScenarioResults();
      });
    }
  });

  syncResearchFilterUi();
}

window.syncResearchFilterUi = syncResearchFilterUi;

const PRESET_BOUNDS_NOTE =
  'The starting reference state supplies the initial values and local uncertainty bands. Research-card changes use visible custom bounds where applicable.';

function buildGalaxyOverridePresetNote() {
  if (!isGalaxySettingsEnabled) return '';
  const source = typeof getNGHZSource === 'function' ? getNGHZSource() : 'custom_galaxy_x';
  const effective = typeof getEffectiveNGHZ === 'function' ? getEffectiveNGHZ() : null;
  const value = effective && Number.isFinite(Number(effective.value)) ? fmtN(Number(effective.value)) : 'custom';
  return `<span style="display:block;margin-top:6px;font-size:10px;color:var(--orange);">Galaxy override active: N_GHZ source ${escapeHtml(source)}, effective N_GHZ ${escapeHtml(value)}. The scientific preset remains the origin, but the galaxy scale is custom.</span>`;
}

function syncPresetUi() {
  const scenario = getScenarioState();
  document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
    const isCleanPresetUi = scenario.isPreset && !scenario.isModified && !isGalaxySettingsEnabled;
    setPressedState(btn, isCleanPresetUi && btn.dataset.preset === activePreset);
  });

  const desc = byId('preset-description');
  if (!desc) return;
  const galaxyOverrideNote = buildGalaxyOverridePresetNote();

  if (scenario.isModified && PRESETS[scenario.originPreset]) {
    desc.innerHTML =
      `<strong>${scenario.label}.</strong> ` +
      `<em>${getModifiedPresetWarningText()} The central values may still resemble the loaded preset, but this is no longer the unchanged preset scenario.</em>` +
      galaxyOverrideNote +
      `<span style="display:block;margin-top:6px;font-size:10px;color:var(--text-dim);">${PRESET_BOUNDS_NOTE}</span>`;
  } else if (PRESETS[activePreset]) {
    const preset = PRESETS[activePreset];
    desc.innerHTML =
      `<strong>${preset.label}.</strong> ` +
      `<em>${preset.source}. ${preset.description}</em>` +
      galaxyOverrideNote +
      `<span style="display:block;margin-top:6px;font-size:10px;color:var(--text-dim);">${PRESET_BOUNDS_NOTE}</span>`;
  } else {
    desc.innerHTML =
      '<strong>Custom values active.</strong> ' +
      '<em>Manual input changes override the named scenario presets until you load one of the scenario cards again.</em>' +
      galaxyOverrideNote +
      `<span style="display:block;margin-top:6px;font-size:10px;color:var(--text-dim);">${PRESET_BOUNDS_NOTE}</span>`;
  }
}

function fmtActiveStateNumber(value) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 'n/a';
  if (n === 0) return '0';
  if (Math.abs(n) >= 1000) return fmtN(n);
  if (Math.abs(n) < 0.001) return n.toExponential(3);
  return Number(n.toPrecision(4)).toString();
}

// Map internal N_GHZ source enums to human-readable UI labels (display only; the enum is unchanged).
function formatNGHZSourceLabel(source) {
  switch (source) {
    case 'manual_raw_N_GHZ': return 'Visible N_GHZ field';
    case 'simple_galaxy_scaling': return 'Galaxy Settings / simple scaling';
    case 'radial_ghz_integrator': return 'Radial GHZ integrator';
    default: return source ? String(source).replace(/_/g, ' ') : 'Scenario value';
  }
}

// Map internal Monte Carlo basis enums to readable UI text. When the resolved basis differs only
// because an occurrence override is active, say that explicitly instead of leaking the raw enum.
function formatMonteCarloBasisDisplay(requested, resolved, occurrenceOverrideMode) {
  const labelFor = monteCarloBasisPlainLabel;
  if (requested === resolved) return `<strong>${escapeHtml(labelFor(resolved))}</strong>`;
  if (resolved === MONTE_CARLO_BASIS_MODES.modifiedPresetLocal && occurrenceOverrideMode) {
    const tail = 'preset-local with occurrence override';
    return `${escapeHtml(labelFor(requested))} → <strong>${escapeHtml(tail)}</strong>`;
  }
  return `${escapeHtml(labelFor(requested))} → <strong>${escapeHtml(labelFor(resolved))}</strong>`;
}

function renderActiveCalculationStateBox() {
  const body = byId('active-calculation-state-body');
  if (!body || typeof buildResolvedModelState !== 'function') return;

  const state = buildResolvedModelState();
  const occurrenceLabel = state.occurrenceOverlayMode
      ? `Factorized with <strong>${escapeHtml(state.occurrenceOverlayMode)}</strong> rocky/HZ overlay`
      : '<strong>Scenario factorized</strong>';
  const factorStatus = state.activeOccurrenceTerms.length
    ? `${state.activeOccurrenceLabel} = <strong>${fmtActiveStateNumber(state.occurrenceTerm_used)}</strong>`
    : 'No planetary occurrence terms selected';
  const mcBasis = formatMonteCarloBasisDisplay(
    state.monteCarlo.requestedBasisMode,
    state.monteCarlo.resolvedBasisMode,
    state.occurrenceOverlayMode
  );

  const rows = [
    ['Base scenario', `${escapeHtml(state.baseScenarioLabel)}${state.scenarioModified ? ' / modified' : ''}`],
    ['Occurrence mode', occurrenceLabel],
    ['N_GHZ used', `<strong>${fmtActiveStateNumber(state.N_GHZ_used)}</strong> / ${escapeHtml(formatNGHZSourceLabel(state.N_GHZ_source))}`],
    ['Occurrence controls', factorStatus],
    ['Active occurrence term', factorStatus]
  ];

  rows.push(['Monte Carlo basis', mcBasis]);

  body.innerHTML = rows.map(([label, value]) => (
    `<div class="active-state-item">` +
      `<span class="active-state-label">${escapeHtml(label)}</span>` +
      `<span class="active-state-value">${value}</span>` +
    `</div>`
  )).join('');
}

function syncBayesianUi() {
  // Only one astronomy-source button is active, and only while an override is actually applied.
  setPressedState(byId('bayes-pre'), astronomyOverrideMode === 'pre');
  setPressedState(byId('bayes-post'), astronomyOverrideMode === 'post');

  renderResearchEquation();

  const note = byId('bayes-note');
  if (!note) return;

  // No override: neutral message; the scenario astronomy values are in use.
  if (!astronomyOverrideMode) {
    note.innerHTML =
      `<strong>Scenario astronomy values active.</strong> No occurrence overlay applied. ` +
      `The scenario card supplies its own N_GHZ, host-star, planets-per-star, rocky, and habitable-zone values. ` +
      `Click an occurrence overlay above to adjust the rocky/HZ occurrence fractions only. The selected planet and size cards remain separate calculation factors.` +
      `<span style="display:block;margin-top:4px;">${ASTRONOMY_EXPORT_CAVEAT}</span>` +
      `<span style="display:block;margin-top:4px;">${PRESET_BOUNDS_NOTE}</span>`;
    renderActiveCalculationStateBox();
    return;
  }

  const model = getAstronomyPriorModel();
  const modeLead = `<strong>${model.shortLabel} active.</strong> `;
  const autoLead = 'Rocky/HZ occurrence overlay active; it adjusts only the rocky fraction (f_rocky) and habitable-zone fraction (f_HZ) inside the currently selected scenario. It does not replace the scenario GHZ scale, host-star fraction, stellar-age filter, or planets-per-star value. ';
  const occurrenceLine = `<span style="display:block;margin-top:4px;">Occurrence term: <strong>rocky/HZ occurrence overlay</strong> over scenario N_p - f_rocky × f_HZ overlaid; full occurrence N_p × f_rocky × f_HZ = ${getAstronomyOccurrenceProxyFromValues().toPrecision(3)}.</span>`;

  note.innerHTML =
    modeLead +
    autoLead +
    `${model.note}` +
    occurrenceLine +
    `<span style="display:block;margin-top:4px;">${ASTRONOMY_EXPORT_CAVEAT}</span>` +
    `<span style="display:block;margin-top:4px;">${PRESET_BOUNDS_NOTE}</span>`;
  renderActiveCalculationStateBox();
}

function renderInputValidationWarnings(warnings = []) {
  document.querySelectorAll('.input-validation-warning').forEach(el => el.remove());
  document.querySelectorAll('.input-card.validation-warning').forEach(card => {
    card.classList.remove('validation-warning');
  });

  warnings.forEach(warning => {
    const card = byId(`card-${warning.id}`);
    if (!card) return;

    card.classList.add('validation-warning');
    const warningEl = document.createElement('div');
    warningEl.className = 'input-validation-warning';
    warningEl.setAttribute('role', 'status');
    warningEl.textContent = warning.shortText || 'Input was normalized to the nearest valid value.';
    card.appendChild(warningEl);
  });
}

// Probability and fraction fields stop at 1.
// The field list lives in calculator-core.js; app.js only reads it here.
const CLAMP_PROBABILITY_FIELDS = typeof PROBABILITY_FIELDS_GLOBAL !== 'undefined'
  ? PROBABILITY_FIELDS_GLOBAL
  : new Set();

function _clampBaseId(controlId) {
  return controlId.replace(/_(min|max)$/, '');
}

function showClampWarning(baseId, message = 'Allowed range is 0 to 1. Value was set to the nearest valid value.') {
  const card = byId(`card-${baseId}`);
  if (!card || typeof card.querySelectorAll !== 'function') return;
  const existing = card.querySelectorAll('.input-clamp-warning');
  if (existing.length) {
    existing.forEach(el => { el.textContent = message; });
    return;
  }
  const el = document.createElement('div');
  el.className = 'input-clamp-warning';
  if (typeof el.setAttribute === 'function') el.setAttribute('role', 'status');
  el.textContent = message;
  card.appendChild(el);
}

function clearClampWarning(baseId) {
  const card = byId(`card-${baseId}`);
  if (!card || typeof card.querySelectorAll !== 'function') return;
  card.querySelectorAll('.input-clamp-warning').forEach(el => {
    el.remove();
    // Some test elements do not remove themselves from children.
    if (Array.isArray(card.children)) {
      const idx = card.children.indexOf(el);
      if (idx !== -1) card.children.splice(idx, 1);
    }
  });
}

function applyProbabilityClamp(controlId) {
  const baseId = _clampBaseId(controlId);
  if (!CLAMP_PROBABILITY_FIELDS.has(baseId)) return false;

  const el = byId(controlId);
  if (!el) return false;

  const raw = el.value;
  const val = parseFloat(raw);
  // Do not clamp half-typed input; validation handles it later.
  if (!Number.isFinite(val)) {
    if (Number.isFinite(val)) clearClampWarning(baseId);
    return false;
  }
  if (val < 0) {
    el.value = '0';
    showClampWarning(baseId, 'Minimum allowed value is 0. Value was set to 0.');
    return true;
  }
  if (val <= 1) {
    clearClampWarning(baseId);
    return false;
  }

  el.value = '1';
  showClampWarning(baseId, 'Maximum allowed value is 1. Value was set to 1.');
  return true;
}

// Preset loads should not keep old clamp warnings.
function clearAllClampWarnings(ids = []) {
  const visited = new Set();
  for (const id of ids) {
    const base = _clampBaseId(id);
    if (!visited.has(base)) { clearClampWarning(base); visited.add(base); }
  }
}
globalThis.clearAllClampWarnings = clearAllClampWarnings;

function allDistanceModelsDisabled() {
  return (
    !((byId('model-radial') || {}).checked) &&
    !((byId('model-2d') || {}).checked) &&
    !((byId('model-3d-disk') || {}).checked) &&
    !((byId('model-3d-sphere') || {}).checked)
  );
}

function renderConfigurationWarnings() {
  const box = byId('config-alerts');
  const body = byId('config-alerts-body');
  if (!box || !body) return;

  const warnings = getConfigurationWarnings();
  if (typeof getInputValidationWarnings === 'function') {
    const fieldWarnings = getInputValidationWarnings();
    const intervalWarnings =
      typeof getBoundIntervalWarnings === 'function' ? getBoundIntervalWarnings() : [];
    renderInputValidationWarnings([...fieldWarnings, ...intervalWarnings]);
  }
  if (!warnings.length) {
    box.style.display = 'none';
    body.innerHTML = '';
    return;
  }

  body.innerHTML = warnings
    .map(
      w => {
        const isBlocked = w.label === 'Monte Carlo blocked';
        const itemClass = isBlocked ? 'alert-item alert-item--blocked' : 'alert-item';
        const icon = '⚠';
        return `
        <div class="${itemClass}">
          <div class="alert-head">
            <div class="alert-title">${icon} Warning <span class="alert-label">/ ${w.label}</span></div>
          </div>
          <div class="alert-copy">${w.text}</div>
        </div>
      `;
      }
    )
    .join('');

  box.style.display = 'block';
}

function renderResultRealityCheck() {
  const scopeNote = byId('result-model-scope');
  const scopeCopy = byId('result-model-scope-copy');
  if (scopeNote && scopeCopy) {
    scopeNote.hidden = !hasDeterministicCalculation && !simulationCompleted;
    const radialCount = getNGHZSource() === 'radial_ghz_integrator';
    scopeCopy.textContent = 'Results are conditional model estimates, not observed object counts. ' +
      (simulationCompleted ? 'The sampled interval propagates the configured input-distribution assumptions; it is not an observational confidence interval or a calibrated posterior. ' : '') +
      (radialCount ? 'The radial normalization and geometry, density-profile fit errors, population conversion and heuristic radial weights are not sampled by Monte Carlo. ' :
        'The alternative spatial-profile comparison does not replace the active star-count source. ');
  }
  const box = byId('result-reality-check');
  const body = byId('result-reality-copy');
  if (!box || !body) return;

  const isMilkyWay = galaxyName === 'Milky Way (MW)';
  const triggered = [];
  const messages = [];

  if (hasDeterministicCalculation && Number.isFinite(deterministicPlanets) && deterministicPlanets < 1) {
    triggered.push('deterministic estimate');
  }
  if (simulationCompleted && Number.isFinite(mcMedianQ50) && mcMedianQ50 < 1) {
    triggered.push('Monte Carlo q50 median');
  }

  if (monteCarloIntervalComparison && monteCarloIntervalComparison.warning) {
    messages.push(
      `<strong>Monte Carlo basis check.</strong> ${monteCarloIntervalComparison.warning}`
    );
  }

  if (isMilkyWay && isComplexLifeEnabled && triggered.length && getDistanceApplicability().applicable) {
    const subject =
      triggered.length === 2
        ? 'Both the deterministic estimate and the Monte Carlo q50 median'
        : `The ${triggered[0]}`;

    messages.push(
      `<strong>Reality check.</strong> ${subject} falls below 1 even though the Milky Way is known ` +
      `to host at least one planet with complex life and intelligent life: Earth. ` +
      `Treat this scenario as an extreme prior rather than an Earth-conditioned baseline. ` +
      `Even with such a restrictive Milky Way estimate, the model can still imply very large totals on observable-universe scales; see the <strong>Universe scale</strong> section after running <strong>Where is Everyone?</strong>.`
    );
  }

  if (!messages.length) {
    box.style.display = 'none';
    body.innerHTML = '';
    return;
  }

  body.innerHTML = messages.join('<br><br>');
  box.style.display = 'block';
}

function buildConvergenceSparkline(checkpoints) {
  if (!checkpoints.length) return '';

  const width = 320;
  const height = 54;
  const padX = 10;
  const padY = 7;
  const means = checkpoints.map(p => p.mean);
  const minV = Math.min(...means);
  const maxV = Math.max(...means);
  const span = Math.max(maxV - minV, 1e-12);
  const innerWidth = width - 2 * padX;
  const innerHeight = height - 2 * padY;

  const points = checkpoints.map((p, idx) => {
    const x =
      checkpoints.length === 1
        ? width / 2
        : padX + (idx / (checkpoints.length - 1)) * innerWidth;
    const y =
      maxV === minV
        ? height / 2
        : height - padY - ((p.mean - minV) / span) * innerHeight;
    return { x, y };
  });

  function buildSmoothPath(pts) {
    if (!pts.length) return '';
    if (pts.length === 1) return `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;

    for (let i = 0; i < pts.length - 1; i++) {
      const curr = pts[i];
      const next = pts[i + 1];
      const mx = (curr.x + next.x) / 2;
      const my = (curr.y + next.y) / 2;
      d += ` Q ${curr.x.toFixed(1)} ${curr.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }

    const last = pts[pts.length - 1];
    d += ` T ${last.x.toFixed(1)} ${last.y.toFixed(1)}`;
    return d;
  }

  const linePath = buildSmoothPath(points);
  const baselineY = height - padY;
  const areaPath =
    `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY.toFixed(1)} ` +
    `L ${points[0].x.toFixed(1)} ${baselineY.toFixed(1)} Z`;
  const lastPoint = points[points.length - 1];

  return `
    <svg viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="convergence-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#63a3ff" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#63a3ff" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <line class="convergence-guide" x1="${padX}" y1="${(padY + innerHeight * 0.45).toFixed(1)}" x2="${width - padX}" y2="${(padY + innerHeight * 0.45).toFixed(1)}"/>
      <line class="convergence-axis" x1="${padX}" y1="${baselineY}" x2="${width - padX}" y2="${baselineY}"/>
      <path class="convergence-area" d="${areaPath}"/>
      <path class="convergence-line" d="${linePath}"/>
      <circle class="convergence-end-ring" cx="${lastPoint.x.toFixed(1)}" cy="${lastPoint.y.toFixed(1)}" r="3.1"/>
      <circle class="convergence-end-dot" cx="${lastPoint.x.toFixed(1)}" cy="${lastPoint.y.toFixed(1)}" r="1.8"/>
    </svg>
  `;
}

function renderConvergenceSummary() {
  const box = byId('convergence-box');
  const alert = byId('convergence-alert');
  const status = byId('convergence-status');
  const chart = byId('convergence-chart');
  const meta = byId('convergence-meta');
  if (!box || !alert || !status || !chart || !meta) return;

  if (!convergenceSummary) {
    box.style.display = 'none';
    alert.className = 'convergence-alert';
    alert.innerHTML = '';
    status.innerHTML = '';
    chart.innerHTML = '';
    meta.innerHTML = '';
    return;
  }

  const stable = convergenceSummary.stableAt;
  const tolerance = convergenceSummary.relTolPct.toFixed(0);
  status.innerHTML = stable !== null
    ? `All monitored summaries stayed within ±${tolerance}% of their final values from checkpoint <strong>${stable.toLocaleString('en-US')}</strong>. This is a stability check, not proof of convergence.`
    : `Stability not established: each statistic needs at least three final checkpoints within ±${tolerance}% of its final value.`;
  const statistics = Object.entries(convergenceSummary.statistics || {});
  if (statistics.length) {
    status.innerHTML += '<br>' + statistics.map(([key, stat]) => {
      const value = key === 'marginalExistenceProbability' ? fmtN(stat.finalValue * 100) + '%' : fmtN(stat.finalValue);
      return `<strong>${stat.label}</strong> ${value} (${stat.stableAt ? 'stable from ' + stat.stableAt.toLocaleString('en-US') : 'unsettled'})`;
    }).join(' - ');
    if (convergenceSummary.statistics.marginalExistenceProbability) {
      status.innerHTML += '<br>Mean P(≥1) averages the Poisson probability over draws, not at the median count.';
    }
  }
  const precision = convergenceSummary.precision;
  if (precision?.unavailable) {
    status.innerHTML += '<br>' + precision.unavailable;
  } else if (precision?.statistics) {
    const summary = Object.entries(precision.statistics).map(([key, stat]) => {
      const probability = key === 'marginalExistenceProbability';
      const sd = probability ? stat.sd * 100 : stat.sd;
      return `${stat.label}: ${sd.toPrecision(3)}${probability ? ' percentage points' : ''}`;
    });
    status.innerHTML += `<br><strong>Between-run SD - ${precision.runs.length} seeds × ${precision.iterationsPerRun.toLocaleString('en-US')} draws:</strong> ` +
      summary.join(' - ') + '. This estimates numerical scatter for a single run, not astrophysical uncertainty. Four runs give a rough estimate; the first run remains the result.';
  }
  if (convergenceSummary.adaptiveEndpointIds?.length) {
    const labels = convergenceSummary.adaptiveEndpointIds.map(id => SENS_LABELS[id] || id);
    status.innerHTML += `<br><strong>Endpoint inputs:</strong> ${labels.join(', ')}. For a nonzero interval, an endpoint is the adaptive distribution’s location before truncation, not its median. Its sampled median shifts inward.`;
  }

  const convergenceAlert = getConvergenceAlert(convergenceSummary);
  alert.className = 'convergence-alert';
  alert.innerHTML = '';
  if (convergenceAlert) {
    alert.classList.add('visible', convergenceAlert.level);
    alert.innerHTML =
      `<i class="fas fa-exclamation-triangle" aria-hidden="true"></i>` +
      `<div class="convergence-alert-copy"><strong>Re-run recommended.</strong> ${convergenceAlert.text}</div>`;
  }

  chart.innerHTML = buildConvergenceSparkline(convergenceSummary.checkpoints);
  meta.innerHTML =
    `<span class="convergence-pill">Final mean ${fmtN(convergenceSummary.finalMean)}</span>` +
    `<span class="convergence-pill">Mean tail drift ${Number.isFinite(convergenceSummary.tailDriftPct) ? convergenceSummary.tailDriftPct.toFixed(2) + '%' : 'n/a'}</span>` +
    `<span class="convergence-pill">${convergenceSummary.checkpoints.length} checkpoints sampled</span>`;

  box.style.display = 'block';
}

function invalidateResults(markCustom = true, clearDeterministic = true) {
  if (typeof clearInputValidationWarnings === 'function') clearInputValidationWarnings();
  // A completed Monte Carlo run no longer matches these inputs; a missing run stays "not-run".
  if (simulationCompleted) monteCarloState = 'stale';
  simulationCompleted = false;
  distanceCalculated = false;
  if (clearDeterministic) {
    deterministicPlanets = 0;
    hasDeterministicCalculation = false;
  }
  mcMedianQ50 = 0;
  mcArithmeticMean = 0;
  mcQ025 = 0;
  mcQ975 = 0;
  mostFrequent = 0;
  stdDev = 0;

  distance2D = distance3DDisk = distance3DSphere = distanceRadial = Infinity;
  minDistance2D = maxDistance2D = Infinity;
  minDistance3DDisk = maxDistance3DDisk = Infinity;
  minDistance3DSphere = maxDistance3DSphere = Infinity;
  minDistanceRadial = maxDistanceRadial = Infinity;
  if (typeof resetActiveDistanceSnapshot === 'function') resetActiveDistanceSnapshot();

  lastResults = [];
  lastMonteCarloRunMetadata = null;
  monteCarloYieldStats = null;
  universeSampledGHZ = [];
  convergenceSummary = null;
  simulationEnvelope = null;
  monteCarloBoundsMode = '';
  monteCarloUncertaintyBasisLabel = '';
  monteCarloIntervalComparison = null;
  lastMonteCarloDisplayConfig = null;
  if (typeof renderActiveMonteCarloConfig === 'function') renderActiveMonteCarloConfig(null);

  if (markCustom) {
    markScenarioModified();
    if (typeof reconcileScenarioStateWithVisiblePreset === 'function') {
      reconcileScenarioStateWithVisiblePreset();
    }
  }
  syncPresetUi();
  syncBayesianUi();
  renderConfigurationWarnings();
  fermiContexts = { mc: null, dt: null };
  renderConvergenceSummary();
  renderSimulationMethodSummary();

  if (clearDeterministic && byId('deterministicResult')) {
    byId('deterministicResult').textContent = '';
  }
  if (byId('calculation-status')) byId('calculation-status').textContent = '';
  if (byId('monteCarloResult')) byId('monteCarloResult').textContent = '';
  if (byId('monteCarloMedian')) byId('monteCarloMedian').textContent = '';
  if (byId('stats')) byId('stats').textContent = '';
  if (byId('result-reality-check')) byId('result-reality-check').style.display = 'none';
  if (byId('result-model-scope')) byId('result-model-scope').hidden = true;
  if (byId('result-reality-copy')) byId('result-reality-copy').innerHTML = '';
  if (byId('simulationModel')) byId('simulationModel').textContent = '';
  if (byId('robustEnvelopeResult')) byId('robustEnvelopeResult').textContent = '';
  if (byId('distance')) byId('distance').textContent = '';
  if (byId('fermi-box')) byId('fermi-box').classList.remove('visible');
  if (byId('fermi-summary')) byId('fermi-summary').innerHTML = '';
  if (byId('fermi-content')) byId('fermi-content').innerHTML = '';
  if (byId('fermi-tail')) byId('fermi-tail').innerHTML = '';
  if (byId('fermi-actions')) byId('fermi-actions').innerHTML = '';
  clearFermiOverviewDisclosure();
  if (typeof clearCharts === 'function') clearCharts();
  if (byId('adv-tornado-container')) byId('adv-tornado-container').innerHTML = '';

  
  if (byId('sobol-panel')) byId('sobol-panel').style.display = 'none';
  if (byId('temporal-nt-panel')) byId('temporal-nt-panel').style.display = 'none';
  if (byId('detection-panel')) byId('detection-panel').style.display = 'none';

  renderCalculationConsole();
  updateShareButtons();
  renderGalaxyAnnulusSelector();
}

function invalidateScenarioResults(clearDeterministic = true) {
  invalidateResults(true, clearDeterministic);
}

function invalidateResultsOnly(clearDeterministic = true) {
  invalidateResults(false, clearDeterministic);
}

function invalidateDisplayOrDistanceOnly(clearDeterministic = true) {
  invalidateResults(false, clearDeterministic);
}

function fmtConsoleValue(v) {
  if (!Number.isFinite(v)) return 'Infinity';
  if (v === 0) return '0';
  const abs = Math.abs(v);
  if (abs < 0.001 || abs >= 1e9) return v.toExponential(3);
  if (abs < 1) return v.toFixed(6).replace(/\.?0+$/, '');
  if (abs < 1000) return v.toFixed(4).replace(/\.?0+$/, '');
  return Math.round(v).toLocaleString('en-US');
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtLatexNumber(v) {
  if (!Number.isFinite(v)) return '\\infty';
  if (v === 0) return '0';

  const sign = v < 0 ? '-' : '';
  const abs = Math.abs(v);

  if (abs < 0.001 || abs >= 1e6) {
    const parts = abs.toExponential(3).split('e');
    const mantissa = parts[0].replace(/\.?0+$/, '');
    const exponent = parseInt(parts[1], 10);
    return `${sign}${mantissa} \\times 10^{${exponent}}`;
  }

  let body = '';
  if (abs < 1) body = abs.toFixed(6).replace(/\.?0+$/, '');
  else if (abs < 1000) body = abs.toFixed(4).replace(/\.?0+$/, '');
  else body = Math.round(abs).toLocaleString('en-US').replace(/,/g, '{,}');

  return sign + body;
}

function fmtEquationValueNumber(value) {
  const v = Number(value);
  if (!Number.isFinite(v)) return '';
  if (v === 0) return '0';

  const sign = v < 0 ? '-' : '';
  const abs = Math.abs(v);

  if (abs < 0.001 || abs >= 1e6) {
    const [rawMantissa, rawExponent] = abs.toExponential(2).split('e');
    const mantissa = rawMantissa.replace(/\.?0+$/, '');
    const exponent = parseInt(rawExponent, 10);
    return mantissa === '1'
      ? `${sign}10^{${exponent}}`
      : `${sign}${mantissa}\\!\\times\\!10^{${exponent}}`;
  }

  if (abs < 1) return sign + abs.toPrecision(3).replace(/\.?0+$/, '');
  if (abs < 1000) return sign + abs.toPrecision(4).replace(/\.?0+$/, '');
  return sign + Math.round(abs).toLocaleString('en-US').replace(/,/g, '{,}');
}

function buildResearchEquationToken(latex, value) {
  const valueLabel = fmtEquationValueNumber(value);
  return valueLabel ? `${latex}{\\scriptscriptstyle=${valueLabel}}` : latex;
}

function getResearchEquationFullInputs() {
  if (typeof getInputs !== 'function' || typeof applyAdvancedModules !== 'function') return null;
  try {
    return applyAdvancedModules(getInputs());
  } catch (_) {
    return null;
  }
}

function buildLatexProductEquation(lhs, tokens, wrapAfter = 6) {
  const parts = (tokens || []).filter(Boolean).map(String);
  if (!parts.length) return [`${lhs} &= 1`];

  const lines = [];
  for (let i = 0; i < parts.length; i += wrapAfter) {
    const chunk = parts.slice(i, i + wrapAfter).join(' \\cdot ');
    lines.push(i === 0 ? `${lhs} &= ${chunk}` : `&\\quad{}\\cdot ${chunk}`);
  }
  return lines;
}

function renderConsoleFormulaBlock(blockLines, note = '') {
  const aligned = (blockLines || []).filter(Boolean).join(' \\\\ ');
  return (
    `<div class="calc-console-formula">` +
    `\\[\\begin{aligned}${aligned}\\end{aligned}\\]` +
    (note ? `<div class="calc-console-note">${escapeHtml(note)}</div>` : '') +
    `</div>`
  );
}

function typesetMathInElement(el, retries = 8) {
  if (!el) return;

  if (window.MathJax && typeof window.MathJax.typesetPromise === 'function') {
    try {
      if (typeof window.MathJax.typesetClear === 'function') {
        window.MathJax.typesetClear([el]);
      }
    } catch (_) {}

    window.MathJax.typesetPromise([el]).catch(() => {});
    return;
  }

  if (retries > 0) {
    setTimeout(() => typesetMathInElement(el, retries - 1), 250);
  }
}

function getActiveResearchEquationState() {
  const enabled = id => typeof isResearchFilterEnabled === 'function' && isResearchFilterEnabled(id);
  const moduleOn = key =>
    typeof ADV !== 'undefined' && ADV.enabled && ADV.modules[key] && ADV.modules[key].enabled;
  const fullInputs = getResearchEquationFullInputs();
  // Terms come from the same resolved inputs the calculation multiplies (see
  // getActiveEquationTerms in calculator-core.js); this function only formats them.
  const terms = fullInputs && typeof getActiveEquationTerms === 'function'
    ? getActiveEquationTerms(fullInputs)
    : [];
  const tokens = terms.map(term => buildResearchEquationToken(term.latex, term.value));
  const tokenKeys = terms.map(term => term.overlapKey);
  const perStar = !terms.some(term => term.key === 'N_GHZ');

  const diagnostics = [
    ['ard', 'ARD'],
    ['sensitivity', 'Sensitivity'],
    ['temporal', 'Temporal habitability']
  ].filter(([key]) => moduleOn(key)).map(([, label]) => label);

  const enabledBaseCount = typeof RESEARCH_FILTER_DEFINITIONS === 'undefined'
    ? 0
    : RESEARCH_FILTER_DEFINITIONS.filter(definition => enabled(definition.id)).length;
  const enabledModuleCount = typeof ADV === 'undefined'
    ? 0
    : Object.values(ADV.modules).filter(module => module.enabled).length;

  return { terms, tokens, tokenKeys, perStar, diagnostics, enabledBaseCount, enabledModuleCount, fullInputs };
}

// Compare the current deterministic product with the same model without this card.
// The ratio is just f_CHNOPS, except when the reference product is zero.
function renderBioelementImpact(full) {
  const impact = byId('bioelement-impact');
  if (!impact) return;
  const note = byId('bioelement-assumption');
  const enabled = isResearchFilterEnabled('f_CHNOPS');
  let message = 'Not applied. Off in all presets.';
  let reduction = false;
  if (enabled) {
    const baseline = full && computePlanetsAdvanced({ ...full, f_CHNOPS: 1 });
    if (!Number.isFinite(baseline) || !Number.isFinite(full?.f_CHNOPS)) {
      message = 'Impact unavailable. Check the inputs.';
    } else if (baseline === 0) {
      message = 'No change: the estimate is already zero without this filter.';
    } else {
      const percent = (full.f_CHNOPS - 1) * 100;
      reduction = percent < 0;
      const display = percent < 0 && percent > -0.01 ? 'less than 0.01% lower' :
        percent > -100 && percent < -99.99 ? 'over 99.99% lower' :
        percent.toLocaleString('en-US', { maximumFractionDigits: 2 }) + '%';
      message = 'Impact on current estimate: ' + display;
    }
  }
  if (impact.textContent !== message) impact.textContent = message;
  if (note) note.hidden = !reduction;
}

// The red terms show every flagged filter. The optional U only traces the
// pair the user is inspecting; its two arrowheads do not imply causation.
let equationLinkObserver;
let redrawEquationPair = null;
let pairView = null;
let lastPairList = '';

function observeEquationLinks(equation, keys, findings) {
  equationLinkObserver?.disconnect();
  redrawEquationPair = null;
  if (!findings.length || !equation.querySelector || !document.createElementNS) return;
  const row = equation.querySelector('.equation-terms');
  if (!row) return;
  const track = row.parentElement;
  const arrows = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  arrows.setAttribute('class', 'equation-links');
  arrows.setAttribute('aria-hidden', 'true');
  track.append(arrows);

  const draw = (reveal = false) => {
    const pair = findings.find(f => f.code === pairView);
    if (!pair) {
      arrows.replaceChildren();
      track.style.paddingBottom = '';
      return;
    }
    const terms = row.querySelectorAll('mjx-menclose, mjx-munder, .equation-overlap');
    // MathJax typesets asynchronously. Never guess endpoints from incomplete markup.
    if (terms.length !== keys.length || !row.isConnected) return;
    const [left, right] = pair.termKeys.map(key => keys.indexOf(key)).sort((a,b) => a-b);
    if (left < 0 || left === right) return;
    const bounds = row.getBoundingClientRect();
    const [a, b] = [left, right].map(i => terms[i].getBoundingClientRect());
    if (!a.width || !b.width) return;
    const x1 = a.left - bounds.left + a.width / 2;
    const x2 = b.left - bounds.left + b.width / 2;
    const y1 = a.bottom - bounds.top + 2;
    const y2 = b.bottom - bounds.top + 2;
    const y = Math.max(y1, y2) + 12;
    track.style.paddingBottom = Math.max(0, Math.ceil(y + 4 - bounds.height)) + 'px';
    const d = 'M' + x1 + ' ' + y1 + ' V' + (y-7) + ' q0 7 7 7 H' + (x2-7) + ' q7 0 7 -7 V' + y2;
    arrows.innerHTML = '<defs><marker id="pair-tip" viewBox="0 0 8 8" markerWidth="7" markerHeight="7" ' +
      'refX="7" refY="4" orient="auto-start-reverse" markerUnits="userSpaceOnUse">' +
      '<path d="M1 1 L7 4 L1 7" fill="none" stroke="currentColor" stroke-width="1.5"/></marker></defs>' +
      '<path class="equation-link" data-pair="' + pair.code + '" d="' + d +
      '" marker-start="url(#pair-tip)" marker-end="url(#pair-tip)"/>';
    if (reveal && equation.scrollWidth > equation.clientWidth) {
      equation.scrollLeft = b.right - a.left > equation.clientWidth - 24
        ? a.left - bounds.left - 12 : (x1 + x2 - equation.clientWidth) / 2;
    }
  };
  if (typeof ResizeObserver === 'function') {
    equationLinkObserver = new ResizeObserver(() => draw());
    equationLinkObserver.observe(row);
  }
  redrawEquationPair = () => draw(true);
  draw();
}

function renderResearchEquation() {
  syncUniverseReferenceControls();
  refreshCalibrationControls();
  const equation = byId('equation-latex');
  if (!equation) return;
  const state = getActiveResearchEquationState();
  renderBioelementImpact(state.fullInputs);
  const panel = byId('research-equation-panel');
  const scenarioSummary = byId('scenario-active-summary');
  if (scenarioSummary) {
    const scenario = getScenarioState();
    const modeLabels = {
      pre: 'conservative Kepler-era overlay',
      post: 'updated Kepler/Gaia overlay'
    };
    const mode = modeLabels[astronomyOverrideMode] || 'factorized occurrence';
    const selected = state.enabledBaseCount + state.enabledModuleCount;
    const summaryText =
      `Active: ${scenario.label} values - ${selected} selected card${selected === 1 ? '' : 's'} - ${mode}. ` +
      'Open to switch presets or occurrence overlays.';
    if (scenarioSummary.textContent !== summaryText) scenarioSummary.textContent = summaryText;
  }

  const gap = byId('model-gap');
  if (gap) {
    const semantics = getCurrentResultSemantics();
    const headline = byId('insights-headline');
    if (headline) {
      headline.textContent = semantics.headline;
      byId('insights-description').textContent = semantics.incompleteModel && state.tokens.length
        ? '' : semantics.shortDescription;
    }
    gap.hidden = !semantics.incompleteModel || !state.tokens.length;
    byId('model-gap-reason').textContent = gap.hidden ? '' : semantics.shortDescription;
  }
  if (!state.tokens.length) {
    equationLinkObserver?.disconnect();
    redrawEquationPair = null;
    renderOverlapSummary([], null);
    renderEquationOverlapAlerts([]);
    const note = byId('equation-state-note');
    if (note) note.textContent = '';
    equation.innerHTML = '';
    if (panel) panel.hidden = true;
    renderLayerBreakdown();
    return;
  }

  if (panel) panel.hidden = false;
  const overlapContext = typeof getFactorOverlapContext === 'function' ? getFactorOverlapContext(state.fullInputs) : null;
  const overlapFindings = typeof getFactorOverlapFindings === 'function' ? getFactorOverlapFindings(overlapContext) : [];
  renderOverlapSummary(overlapFindings, overlapContext);
  const flaggedSeverity = new Map();
  overlapFindings.forEach(finding => {
    finding.termKeys.forEach(key => {
      if (flaggedSeverity.get(key) !== 'duplicate') flaggedSeverity.set(key, finding.severity);
    });
  });
  // Flagged terms use only macros bundled with the page's MathJax (\class and \color need
  // extensions that are not loaded): \boxed = double counting, \underline = overlap.
  // styles.css colours them via #equation-latex mjx-menclose / mjx-munder.
  const displayTokens = state.tokens.map((token, index) => {
    const severity = flaggedSeverity.get(state.tokenKeys[index]);
    if (severity === 'duplicate') return `\\boxed{${token}}`;
    if (severity === 'overlap') return `\\underline{${token}}`;
    return token;
  });
  // Without the N_GHZ star count the product is a per-star yield, not a planet count.
  const lhs = state.perStar ? 'N/N_{\\star}' : 'N';
  const aligned = buildLatexProductEquation(lhs, displayTokens, Math.max(1, displayTokens.length)).join(' \\\\ ');
  let formula = `\\[\\begin{aligned}${aligned}\\end{aligned}\\]`;
  if (document.readyState === 'complete' && !globalThis.MathJax?.typesetPromise) {
    formula = (state.perStar ? 'N/N★' : 'N') + ' = ' +
      state.terms.map(term => {
        const label = escapeHtml(term.key + ' (' + fmtN(term.value) + ')');
        const severity = flaggedSeverity.get(term.overlapKey);
        return severity === 'duplicate' || severity === 'overlap'
          ? '<span class="equation-overlap ' + severity + '">' + label + '</span>' : label;
      }).join(' × ');
  }
  equation.innerHTML = '<div class="equation-track"><div class="equation-terms">' + formula + '</div></div>';
  observeEquationLinks(equation, state.tokenKeys.filter(key => flaggedSeverity.has(key)), overlapFindings);
  const evidenceFindings = typeof getModelEvidenceFindings === 'function' ? getModelEvidenceFindings() : [];
  renderEquationOverlapAlerts([...overlapFindings, ...evidenceFindings]);
  renderLayerBreakdown();

  const note = byId('equation-state-note');
  if (note) {
    const diagnosticNote = state.diagnostics.length
      ? ` Diagnostic modules active without an equation multiplier: ${state.diagnostics.join(', ')}.`
      : '';
    const totalSelected = state.enabledBaseCount + state.enabledModuleCount;
    const enteredDependence = getMoonTiltDependencePercent();
    const moonTiltFinding = overlapFindings.find(finding => finding.code === 'OVERLAP_MOON_TILT');
    const moonTiltScenario = enteredDependence === null ? '' :
      ` Moon-tilt joint scenario: ${enteredDependence}% assumed positive dependence ` +
      `(${moonTiltFinding?.moonTiltScenario?.affectsCurrentProduct ? 'applied' : 'no numerical effect in the current configuration'}; uncalibrated).`;
    note.textContent =
      `${totalSelected} filter card${totalSelected === 1 ? '' : 's'} selected.` + diagnosticNote + moonTiltScenario;
  }
  typesetMathInElement(equation);
}

const OVERLAP_ALERT_BADGES = Object.freeze({
  duplicate: 'Possible double counting',
  overlap: 'Possible overlap',
  contested: 'Contested',
  calibration: 'Calibration'
});

// Findings that ask for an edit stay visible; assumption and calibration notes are listed in
// the disclosure with a count.
const ACTION_ALERT_SEVERITIES = new Set(['duplicate', 'overlap']);

function buildMoonTiltDependenceControlHtml(finding) {
  const s = finding.moonTiltScenario;
  if (!s) return '';
  const entered = s.enteredPercent === null ? '' : String(s.enteredPercent);
  const relative = s.ratioToIndependent === null
    ? 'The independent product is zero, so a percentage change in N is undefined.'
    : `At fixed other factors, this pair gives N ×${s.ratioToIndependent.toFixed(3)} (${((s.ratioToIndependent - 1) * 100).toFixed(1)}% above the blank setting).`;
  return (
    `<details class="moon-tilt-dependence"${s.enteredPercent === null ? '' : ' open'}>` +
      '<summary>Adjust the joint moon-tilt scenario</summary>' +
      '<label for="moon-tilt-dependence-input">Assumed positive dependence (0-100%)</label>' +
      `<input id="moon-tilt-dependence-input" data-moon-tilt-dependence type="number" min="0" max="100" step="any" inputmode="decimal" value="${escapeHtml(entered)}" placeholder="Blank = original product" aria-describedby="moon-tilt-dependence-note">` +
      '<div class="moon-tilt-dependence-error" role="alert" hidden></div>' +
      '<div class="moon-tilt-dependence-note" id="moon-tilt-dependence-note">' +
        'For this scenario the two cards are treated as marginal model probabilities. Blank or 0% uses their original independent product. 100% uses maximal positive dependence: min(f_moon, f_ε). An entered value changes deterministic and Monte Carlo calculations after rerunning. The percentage is an uncalibrated mixture weight, not a measured overlap or correlation coefficient. Treat this pair separately from other warnings.' +
      '</div>' +
      `<output class="moon-tilt-dependence-result">Current pair: ${s.moonMarginal.toFixed(3)} × ${s.tiltMarginal.toFixed(3)} → joint ${s.selectedJoint.toFixed(3)}. ${relative}</output>` +
      '<div class="moon-tilt-dependence-sources">Model context: ' +
        '<a href="https://doi.org/10.1038/361615a0" target="_blank" rel="noopener noreferrer">Laskar et al. (1993)</a> - ' +
        '<a href="https://doi.org/10.1016/j.icarus.2011.10.013" target="_blank" rel="noopener noreferrer">Lissauer et al. (2012)</a>' +
      '</div>' +
    '</details>'
  );
}

// Review receipts explain selections, never supply extra factors. The live
// controls are authoritative, including after manual edits and JSON import.
const confirmedOverlaps = new Set();

function currentOverlapDecisions(ctx = confirmedOverlaps.size ? getFactorOverlapContext() : null) {
  for (const code of confirmedOverlaps) {
    const option = OVERLAP_REVIEW_OPTIONS[code];
    const rule = FACTOR_OVERLAP_RULES.find(item => item.code === code);
    // Reconstruct just the separate pair without changing the model. A receipt
    // cannot outlive its partner, or migrate to a different conditional model.
    if (!ctx || !option || !rule ||
        (option.omit ? isResearchFilterEnabled(option.omit) : !isAdvancedResearchModuleEnabled(option.joint))) {
      confirmedOverlaps.delete(code);
      continue;
    }
    const full = { ...ctx.full };
    const restored = option.omit ? [option.omit] : rule.filterIds;
    for (const id of restored) full[id] = rawNumber(id, NaN);
    if (!rule.applies({ ...ctx, full }) || !compareOverlapChoice(code, ctx.full, true)) confirmedOverlaps.delete(code);
  }
  return [...confirmedOverlaps];
}

function overlapReceipts(ctx) {
  if (!ctx) return [];
  return currentOverlapDecisions(ctx).map(code => {
    const rule = FACTOR_OVERLAP_RULES.find(item => item.code === code);
    const ids = typeof rule.filterIds === 'function' ? rule.filterIds(ctx) : rule.filterIds;
    const filters = ids.map(id => getOverlapFilterMetadata(id, ctx));
    return { code, filters, filterTitle: filters.map(filter => filter.label).join(' ↔ '), applied: true };
  });
}

function reviewPercent(comparison) {
  const percent = comparison?.change_percent;
  if (percent == null) return comparison?.original === 0 ? 'zero baseline' : 'comparison unavailable';
  return (percent > 0 ? '+' : '') + percent.toLocaleString('en-US', { maximumSignificantDigits: 3 }) + '%';
}

function renderOverlapSummary(findings, ctx) {
  const status = byId('optional-overlap-status');
  if (status && typeof document.querySelectorAll === 'function') {
    const selected = document.querySelectorAll('#optional-filter-rows > .filter-selected').length;
    const message = findings.length
      ? findings.length + ' possible overlap' + (findings.length === 1 ? '' : 's') + ' in the active equation. Open Review & sources for details.'
      : 'No overlap flagged. Both filters in a pair must affect the result to trigger a warning. Other links may exist.';
    status.hidden = !ctx || (!selected && !findings.length);
    if (status.textContent !== message) status.textContent = message;
  }
  const bar = byId('overlap-review-bar');
  const summary = byId('overlap-review-summary');
  const source = byId('overlap-review-source');
  if (!bar || !summary || !source) return;
  const receipts = overlapReceipts(ctx);
  const pairList = findings.map(f => f.code).join(',');
  if (pairList !== lastPairList) {
    lastPairList = pairList;
    pairView = null;
  }
  bar.hidden = !findings.length && !receipts.length;
  if (bar.hidden) return;
  const pager = byId('overlap-pager');
  const receipt = byId('overlap-receipt');
  receipt.hidden = !receipts.length;
  if (receipts.length) {
    const { code } = receipts[0];
    const option = OVERLAP_REVIEW_OPTIONS[code];
    const comparison = getInputValidationWarnings().length ? null : compareOverlapChoice(code, ctx.full, true);
    receipt.textContent = 'Confirmed: ' + option.label + (option.omit ? ' omitted' : ' applied') +
      ' (model: ' + reviewPercent(comparison) + ')' +
      (receipts.length > 1 ? ' / +' + (receipts.length - 1) + ' more changes' : '');
  }
  const count = findings.length;
  pager.hidden = !count;
  const drawCaption = () => {
    const index = findings.findIndex(f => f.code === pairView);
    const featured = findings[index] || findings[0] || receipts[0];
    const overview = index < 0 && count > 1;
    byId('overlap-position').textContent = index < 0 ? count + (count === 1 ? ' pair' : ' pairs') : (index + 1) + ' / ' + count;
    byId('overlap-clear').hidden = index < 0;
    summary.textContent = overview ? 'Use the arrows to trace one possible overlap at a time.' :
      (count ? 'Possible overlap: ' : '') + featured.filterTitle;
    source.hidden = overview;
    if (source.dataset.code !== featured.code) {
      source.dataset.code = featured.code;
      source.innerHTML = overlapSourcesHtml(globalThis.OVERLAP_EVIDENCE[featured.code]);
    }
  };
  // Browsing pairs is presentation only. Do not recalculate or invalidate a run.
  const navigate = direction => {
    if (!count) return;
    const current = findings.findIndex(f => f.code === pairView);
    const next = current < 0 ? (direction < 0 ? count - 1 : 0) : (current + direction + count) % count;
    pairView = direction ? findings[next].code : null;
    drawCaption();
    redrawEquationPair?.();
    if (!direction) byId('overlap-next').focus({ preventScroll: true });
  };
  pager.onclick = event => {
    const button = event.target.closest('button');
    if (button) navigate(button.id === 'overlap-clear' ? 0 : button.id === 'overlap-prev' ? -1 : 1);
  };
  pager.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (!['ArrowLeft', 'ArrowRight', 'Escape'].includes(event.key)) return;
    event.preventDefault();
    navigate(event.key === 'Escape' ? 0 : event.key === 'ArrowLeft' ? -1 : 1);
  };
  drawCaption();
}

// Group edges by shared filter IDs, including transitive links. A connected
// component is not a claim that every pair in it is dependent.
function connectedOverlapGroups(findings) {
  const remaining = new Set(findings);
  const groups = [];
  while (remaining.size) {
    const group = [remaining.values().next().value];
    remaining.delete(group[0]);
    for (const edge of group) {
      for (const other of remaining) {
        if (edge.filters.some(a => other.filters.some(b => a.id === b.id))) {
          group.push(other);
          remaining.delete(other);
        }
      }
    }
    groups.push(group);
  }
  return groups;
}

function getOverlapReviewData() {
  const ctx = getFactorOverlapContext();
  if (!ctx) return [];
  const findings = getFactorOverlapFindings(ctx);
  const valid = !getInputValidationWarnings().length;
  return [...overlapReceipts(ctx), ...findings].map(finding => {
    const { code, filterTitle, filters, applied = false } = finding;
    const option = OVERLAP_REVIEW_OPTIONS[code];
    const otherPairs = !applied && option?.omit ? findings
      .filter(pair => pair.code !== code && pair.filters.some(filter => filter.id === option.omit))
      .map(pair => pair.filterTitle) : [];
    return {
      code, filterTitle, filters, applied, otherPairs, evidence: globalThis.OVERLAP_EVIDENCE[code],
      empirical_overlap_percent: null, comparison_basis: 'Central model products at current inputs, not a measured overlap',
      change: option || null, comparison: valid && option ? compareOverlapChoice(code, ctx.full, applied) : null
    };
  });
}

function overlapSourcesHtml(evidence) {
  return evidence.sources.map(source => '<a target="_blank" rel="noopener noreferrer" href="https://doi.org/' +
    escapeHtml(source.doi) + '">' + escapeHtml(source.label) + ' ↗</a>').join(', ');
}

function reviewChoiceHtml(row) {
  const { code, change, comparison, applied } = row;
  if (!change) return '<p>Evidence for a link only. No numerical correction is available.</p>';
  const verb = change.omit ? 'omit ' : 'use ';
  const button = applied
    ? '<button type="button" class="btn" data-undo-overlap="' + code + '">Undo: ' + escapeHtml(change.label) + '</button>'
    : comparison ? '<button type="button" class="btn" data-confirm-overlap="' + code + '">Confirm: ' +
      verb + escapeHtml(change.label) + '</button>' : '';
  const preview = comparison
    ? '<p>' + (change.joint ? 'Rocky and size product' : 'Effective multiplier') + ': ' +
      fmtConsoleValue(comparison.original_factor) + ' → ' + fmtConsoleValue(comparison.revised_factor) +
      '</p><p><strong>Model product: ' + fmtConsoleValue(comparison.original) + ' → ' +
      fmtConsoleValue(comparison.alternative) + ' (' + reviewPercent(comparison) + ')</strong></p>' +
      '<p>Change in the central estimate at current inputs, not a measured overlap. The selection criteria may change.</p>'
    : '<p>Comparison unavailable. Check the input values and conditional modules.</p>';
  const shared = row.otherPairs.length ? '<p>This also removes the same filter from: ' +
    row.otherPairs.map(escapeHtml).join('; ') + '.</p>' : '';
  return '<div class="review-choice"><p>' + escapeHtml(change.condition) + '</p>' + shared + preview + button + '</div>';
}

function reviewRowHtml(row) {
  const { code, filterTitle, evidence } = row;
  return '<article data-review-code="' + code + '" tabindex="-1"><h3>' + escapeHtml(filterTitle) +
    '</h3><p><strong>' + escapeHtml(evidence.mechanism) + '.</strong> ' + escapeHtml(evidence.note) +
    '</p><p>Source: ' + overlapSourcesHtml(evidence) + '</p>' + reviewChoiceHtml(row) + '</article>';
}

function openOverlapReview(focusCode) {
  const dialog = byId('overlap-review');
  const rows = getOverlapReviewData();
  if (!rows.length) return;
  const applied = rows.filter(row => row.applied);
  const groups = connectedOverlapGroups(rows.filter(row => !row.applied));
  const html = applied.length ? '<p class="review-summary">Confirmed changes / compared with restoring each setting separately</p>' +
    applied.map(reviewRowHtml).join('') : '';
  byId('overlap-review-list').innerHTML = html + groups.map(group => {
    const shared = [...new Set(group.flatMap(edge => edge.filters.map(filter => filter.label)))];
    const title = group.length > 1 ? 'Connected filters: ' + shared.map(escapeHtml).join(' / ') : 'Possible overlap';
    return '<p class="review-summary">' + title + '</p>' + group.map(reviewRowHtml).join('');
  }).join('');
  if (!dialog.open) dialog.showModal();
  dialog.reviewSignature = JSON.stringify(rows);
  dialog.scrollTop = 0;
  if (focusCode) {
    const article = [...dialog.querySelectorAll('article')].find(node => node.dataset.reviewCode === focusCode);
    article?.focus({ preventScroll: true });
    article?.scrollIntoView({ block: 'nearest' });
  }
}

function initOverlapReview() {
  const dialog = byId('overlap-review');
  if (!dialog?.addEventListener) return;
  byId('overlap-review-button').addEventListener('click', () => openOverlapReview(pairView));
  byId('overlap-review-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    const button = event.target.closest('[data-confirm-overlap],[data-undo-overlap]');
    if (!button || !dialog.open || fullCalculationInProgress) return;
    const undo = !!button.dataset.undoOverlap;
    const code = button.dataset.undoOverlap || button.dataset.confirmOverlap;
    const currentRows = getOverlapReviewData();
    if (JSON.stringify(currentRows) !== dialog.reviewSignature) return openOverlapReview(code);
    const row = currentRows.find(item => item.code === code && item.applied === undo);
    if (!row?.change || (!undo && !row.comparison)) return;
    const { omit, joint } = row.change;
    if (undo) confirmedOverlaps.delete(code);
    else confirmedOverlaps.add(code);
    if (omit) setResearchFilterEnabled(omit, undo);
    else {
      if (joint === 'radiusValley') confirmedOverlaps.delete('OVERLAP_ROCKY_CHNOPS');
      ADV.modules[joint].enabled = !undo;
      ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
      syncAdvancedModuleCardUi(joint);
      refreshAdvancedInlineNotes();
    }
    dialog.close();
    syncResearchFilterUi();
    invalidateScenarioResults();
    byId('overlap-review-button').focus({ preventScroll: true });
  });
}

function buildOverlapAlertHtml(finding) {
  const filterLabel = finding.filters?.find(filter => filter.id === finding.fixFilterId)?.label || finding.fixFilterId;
  const fixButton = globalThis.OVERLAP_EVIDENCE?.[finding.code]
    ? '<button class="overlap-fix-btn" type="button" data-review-pair="' + finding.code + '"' +
      (finding.fixFilterId ? ' data-overlap-fix="' + escapeHtml(finding.fixFilterId) + '"' : '') + '>Review &amp; sources</button>'
    : finding.fixFilterId
    ? `<button class="overlap-fix-btn" type="button" data-overlap-fix="${escapeHtml(finding.fixFilterId)}">Remove ${escapeHtml(filterLabel)}</button>`
    : '';
  const impact = finding.impactText ? ` <strong>${escapeHtml(finding.impactText)}</strong>` : '';
  const moonTilt = buildMoonTiltDependenceControlHtml(finding);
  const moonTiltMobileSummary = finding.moonTiltScenario
    ? '<div class="moon-tilt-mobile-summary">Moon stabilizer and favorable tilt may overlap. Their default product assumes independence.</div>'
    : '';
  const badge = finding.moonTiltScenario
    ? finding.moonTiltScenario.enteredPercent > 0 ? 'Joint scenario active' : 'Possible double counting'
    : OVERLAP_ALERT_BADGES[finding.severity] || 'Note';
  return (
    `<div class="overlap-alert overlap-alert--${finding.severity}${finding.moonTiltScenario?.enteredPercent > 0 ? ' overlap-alert--joint-active' : ''}" data-overlap-code="${escapeHtml(finding.code)}">` +
    `<div class="overlap-alert-head">` +
    `<span class="overlap-alert-badge">${badge}</span>` +
    `<span class="overlap-alert-title">${escapeHtml(finding.filterTitle || finding.title)}</span>` +
    fixButton +
    `</div>` +
    `<div class="overlap-alert-copy">${escapeHtml(finding.explanation)}${impact} ${escapeHtml(finding.fixText)}</div>` +
    moonTiltMobileSummary +
    moonTilt +
    `</div>`
  );
}

// Keep cross-references on both affected cards, outside the sticky panel. These are
// warnings about the selected definitions, not automatic changes to any model factor.
function renderResearchCardOverlapNotes(findings) {
  if (typeof document.querySelectorAll !== 'function' || typeof document.createElement !== 'function') return;
  const byTarget = new Map();
  findings.filter(finding => Array.isArray(finding.filters)).forEach(finding => {
    finding.filters.forEach(filter => {
      if (!byTarget.has(filter.targetId)) byTarget.set(filter.targetId, []);
      byTarget.get(filter.targetId).push({ finding, filter });
    });
  });
  document.querySelectorAll('.filter-overlap-note').forEach(note => {
    if (!byTarget.has(note.dataset.overlapTarget)) note.remove();
  });
  byTarget.forEach((entries, targetId) => {
    const card = byId(targetId);
    if (!card) return;
    let note = card.querySelector('.filter-overlap-note');
    const others = [...new Set(entries.flatMap(({ finding, filter }) =>
      finding.filters.filter(other => other.id !== filter.id).map(other => other.label)))];
    const html = `<summary>Possible overlap with: ${others.map(escapeHtml).join('; ')}</summary>` +
      entries.map(({ finding }) =>
        `<div class="filter-overlap-reason" data-overlap-code="${escapeHtml(finding.code)}">` +
        `<strong>${escapeHtml(finding.filterTitle)}</strong>` +
        `<p>${escapeHtml(finding.explanation)}</p><p>${escapeHtml(finding.fixText)}</p></div>`
      ).join('') +
      '<p class="filter-overlap-policy">Both cards remain selected. No automatic correction is applied. ' +
      'An association is not a measured overlap fraction. Define subsequent filters conditionally, or use an explicit joint scenario where available. ' +
      'The rule list is not exhaustive; absence of a warning does not establish independence.</p>';
    if (!note) {
      note = document.createElement('details');
      note.className = 'filter-overlap-note';
      note.dataset.overlapTarget = targetId;
      card.appendChild(note);
    }
    // Avoid replacing the focused summary on every input event, and retain disclosure state.
    if (note.innerHTML !== html) note.innerHTML = html;
  });
}

function bindOverlapFixButtons(box) {
  if (box.dataset.fixBound === 'true') return;
  box.dataset.fixBound = 'true';
  box.addEventListener('click', event => {
    const button = event.target.closest('[data-overlap-fix],[data-review-pair]');
    if (!button) return;
    if (button.dataset.reviewPair) return openOverlapReview(button.dataset.reviewPair);
    setResearchFilterEnabled(button.dataset.overlapFix, false);
    syncResearchFilterUi();
    invalidateScenarioResults();
  });
  box.addEventListener('change', event => {
    const input = event.target.closest('[data-moon-tilt-dependence]');
    if (!input) return;
    const raw = String(input.value).trim();
    const percent = raw === '' ? null : Number(raw);
    if (input.validity.badInput || (percent !== null && (!Number.isFinite(percent) || percent < 0 || percent > 100))) {
      const previous = getMoonTiltDependencePercent();
      input.value = previous === null ? '' : String(previous);
      const error = input.closest('details')?.querySelector('.moon-tilt-dependence-error');
      if (error) {
        error.textContent = 'Enter a number from 0 to 100, or leave the field blank. The previous setting is unchanged.';
        error.hidden = false;
      }
      return;
    }
    const error = input.closest('details')?.querySelector('.moon-tilt-dependence-error');
    if (error) error.hidden = true;
    if (getMoonTiltDependencePercent() === percent) return;
    const wasOpen = input.closest('details')?.open;
    setMoonTiltDependencePercent(percent);
    invalidateScenarioResults();
    renderResearchEquation();
    if (wasOpen) {
      const next = box.querySelector('[data-overlap-code="OVERLAP_MOON_TILT"] .moon-tilt-dependence');
      if (next) next.open = true;
    }
  });
}

function renderEquationOverlapAlerts(findings) {
  renderResearchCardOverlapNotes(findings);
  const actionBox = byId('equation-action-alerts');
  const box = byId('equation-overlap-alerts');
  const disclosure = byId('equation-alerts-disclosure');
  const count = byId('equation-alerts-count');
  const actions = findings.filter(finding => ACTION_ALERT_SEVERITIES.has(finding.severity));
  const notes = findings.filter(finding => !ACTION_ALERT_SEVERITIES.has(finding.severity));

  if (actionBox) {
    actionBox.hidden = !actions.length;
    actionBox.innerHTML = actions.map(buildOverlapAlertHtml).join('');
    bindOverlapFixButtons(actionBox);
  }

  if (!box) return;
  if (!findings.length) {
    box.hidden = true;
    box.innerHTML = '';
    if (disclosure) disclosure.hidden = true;
    if (count && count.textContent) count.textContent = '';
    return;
  }

  box.hidden = !notes.length;
  if (disclosure) disclosure.hidden = false;
  if (count) {
    const countText = [
      actions.length && (actions.length + ' model warning' + (actions.length === 1 ? '' : 's')),
      notes.length && (notes.length + ' assumption note' + (notes.length === 1 ? '' : 's'))
    ].filter(Boolean).join(' - ') + ' - view details';
    if (count.textContent !== countText) count.textContent = countText;
  }
  // An assumption note must not offer a one-click bypass of the pair review.
  const linked = new Set(actions.flatMap(pair => pair.filters.map(filter => filter.id)));
  box.innerHTML = notes.map(note => buildOverlapAlertHtml(linked.has(note.fixFilterId)
    ? { ...note, fixFilterId: null } : note)).join('');
  bindOverlapFixButtons(box);
}

function formatLayerOrders(orders) {
  if (orders === null) return '';
  if (Math.abs(orders) < 0.005) return '0 orders';
  return `${orders > 0 ? '+' : '−'}${Math.abs(orders).toFixed(2)} orders`;
}

// What the result is when the active equation ends after a given layer, with and without a
// star count (without one the product is a fraction or a yield per star).
const LAYER_END_DESCRIPTIONS = Object.freeze({
  count: Object.freeze({
    stellar: 'a star count, not planets',
    host: 'the number of eligible host stars, not planets',
    occurrence: 'the number of planets from the occurrence terms, including any selected size or joint rocky-size prior',
    physical: 'the number of planets after the selected physical and planetary assumptions'
  }),
  perStar: Object.freeze({
    host: 'the fraction of stars that are eligible hosts, not planets',
    occurrence: 'planets per star from the occurrence terms, including any selected size or joint rocky-size prior',
    physical: 'planets per star after the selected physical and planetary assumptions'
  })
});

function joinLabels(labels) {
  if (labels.length <= 1) return labels.join('');
  return `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`;
}

// Result by layer: the active product regrouped by content layer, with each term's evidence
// class shown as a separate badge. Zero factors are reported as N = 0, never as log10(0).
function renderLayerBreakdown() {
  const section = byId('layer-breakdown');
  const rows = byId('layer-breakdown-rows');
  const hypothetical = byId('layer-breakdown-hypothetical');
  if (!section || !rows) return;
  const full = getResearchEquationFullInputs();
  const breakdown = full && typeof getEquationLayerBreakdown === 'function'
    ? getEquationLayerBreakdown(full)
    : null;
  if (!breakdown || !breakdown.layers.some(layer => layer.terms.length)) {
    section.hidden = true;
    rows.innerHTML = '';
    if (hypothetical) hypothetical.textContent = '';
    return;
  }

  const steps = byId('factor-steps-body');
  if (steps) {
    let running = 1;
    const terms = getActiveEquationTerms(full);
    const rows = terms.map(term => {
      running *= term.value;
      const orders = term.value > 0 ? Math.log10(term.value) : -Infinity;
      const width = Math.min(100, Math.abs(orders) * 20);
      return '<tr><th scope="row">' + term.key + '</th><td>× ' + fmtN(term.value) +
        '</td><td><span class="step-bar ' + (orders < 0 ? 'loss' : 'gain') +
        '" style="width:' + width + '%"></span></td><td>' + fmtN(running) + '</td></tr>';
    }).join('');
    steps.innerHTML = '<p>Central values in equation order. Bar length shows the absolute change in log₁₀ units (capped at 5). Intermediate products need not be populations.</p>' +
      '<table><thead><tr><th>Term</th><th>Multiplier</th><th>Change</th><th>Product</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  // The star count sets the scale; bars compare only the fraction layers after it.
  const maxAbsOrders = Math.max(
    0.01,
    ...breakdown.layers
      .filter(layer => layer.id !== 'stellar')
      .map(layer => (layer.orders === null ? 0 : Math.abs(layer.orders)))
  );
  const unit = breakdown.perStar ? ' per star' : '';
  // Same left-hand side as the active equation: without a star count it is N/N⋆.
  const lhs = breakdown.perStar ? 'N/N⋆' : 'N';
  let zeroReported = false;
  const shownLayers = breakdown.layers.slice(0, breakdown.lastActiveLayer + 1);
  const omittedLayers = breakdown.layers.slice(breakdown.lastActiveLayer + 1);
  const stage = getCurrentResultSemantics();
  const evidenceBadge = cls => (cls === 'unclassified'
    ? '<span class="layer-evidence layer-evidence--unclassified" title="No evidence class defined for this term">?</span>'
    : `<span class="layer-evidence layer-evidence--${cls.toLowerCase()}" title="Evidence class">${cls}</span>`);

  rows.innerHTML = shownLayers.map((layer, index) => {
    const termsHtml = layer.terms.length
      ? layer.terms.map(term =>
          // Symbol as math, value as text: a script-size value inside the math was unreadable.
          `<span class="layer-term">\\(${term.latex}\\)<span class="layer-value">= ${fmtN(term.value)}</span>` +
          evidenceBadge(term.evidenceClass) + `</span>`
        ).join('')
      : `<span class="layer-empty">${layer.id === 'stellar' && breakdown.perStar ? 'No star-count term: the result is a per-star yield.' : 'No active term.'}</span>`;

    let factorText;
    let barHtml = '';
    if (!layer.terms.length) {
      factorText = '×1';
    } else if (layer.factor === 0) {
      factorText = `×0 (${layer.zeroTerms.join(', ')} = 0)`;
    } else if (layer.id === 'stellar') {
      factorText = `×${fmtN(layer.factor)} (scale)`;
    } else {
      factorText = `×${fmtN(layer.factor)} - ${formatLayerOrders(layer.orders)}`;
      const width = Math.min(100, (Math.abs(layer.orders) / maxAbsOrders) * 100);
      const direction = layer.orders >= 0 ? 'up' : 'down';
      barHtml = `<span class="layer-bar layer-bar--${direction}" style="width:${width.toFixed(1)}%"></span>`;
    }

    let cumulativeText = `${fmtN(layer.cumulative)}${unit}`;
    if (layer.cumulative === 0) {
      cumulativeText = zeroReported ? '0' : `${lhs} = 0`;
      zeroReported = true;
    }

    return (
      `<div class="layer-row${layer.terms.length ? '' : ' layer-row--empty'}">` +
      `<div class="layer-name">${escapeHtml(layer.label)}</div>` +
      `<div class="layer-terms">${termsHtml}</div>` +
      `<div class="layer-factor">${escapeHtml(factorText)}<span class="layer-bar-track" aria-hidden="true">${barHtml}</span></div>` +
      '<div class="layer-total">' +
      (index === breakdown.lastActiveLayer ? '<span class="layer-basis">Deterministic product</span>' : '') +
      `<div class="layer-cumulative" title="Product after this layer">${escapeHtml(cumulativeText)}</div></div>` +
      `</div>`
    );
  }).join('') + (stage.incompleteModel
    ? `<p class="layer-breakdown-end layer-breakdown-warning">${escapeHtml(stage.shortDescription)}</p>`
    : omittedLayers.length && breakdown.lastActiveLayer >= 0
    ? `<p class="layer-breakdown-end">The active equation ends at “${escapeHtml(breakdown.layers[breakdown.lastActiveLayer].label)}”. ` +
      `Not selected: ${escapeHtml(joinLabels(omittedLayers.map(layer => layer.label.toLowerCase())))}. ` +
      `The result is ${escapeHtml(
        (breakdown.perStar ? LAYER_END_DESCRIPTIONS.perStar : LAYER_END_DESCRIPTIONS.count)[breakdown.layers[breakdown.lastActiveLayer].id] ||
        'the product of the terms above'
      )}.</p>`
    : '') + (breakdown.unclassifiedTerms.length
    ? `<p class="layer-breakdown-end layer-breakdown-warning">Unclassified term${breakdown.unclassifiedTerms.length === 1 ? '' : 's'} ` +
      `${escapeHtml(breakdown.unclassifiedTerms.join(', '))}: no content layer is defined, so ${breakdown.unclassifiedTerms.length === 1 ? 'it is' : 'they are'} not assigned to a scientific layer.</p>`
    : '');

  if (hypothetical) {
    const hyp = breakdown.hypotheticalWithoutMsMp;
    if (!hyp.neutralizedTerms.length) {
      hypothetical.textContent = 'Hypothetical sensitivity analysis: no MS or MP term is active, so there is nothing to set to 1.';
    } else {
      const delta = hyp.ordersDelta !== null
        ? ` (${formatLayerOrders(hyp.ordersDelta)} relative to the active equation)`
        : '';
      hypothetical.textContent =
        `Hypothetical sensitivity analysis, not an empirical estimate and not an upper bound: ` +
        `with every mechanism-supported (MS) and speculative (MP) term set to 1 ` +
        `(${hyp.neutralizedTerms.join(', ')}), the product would be ${fmtN(hyp.value)}${unit}${delta}. ` +
        `LC/LI terms also contain model choices.`;
    }
  }

  section.hidden = false;
  typesetMathInElement(rows);
}

window.renderResearchEquation = renderResearchEquation;

function buildConsoleDetectionTrace(planetCount) {
  if (typeof getDetectionApplicability === 'function' && !getDetectionApplicability().applicable) return null;
  const N_planets = Math.max(0, Number(planetCount) || 0);
  const estimate = computeDetectionEstimateForCount(N_planets);
  if (!estimate) return null;
  const T_gal_yr = 13.5e9;
  const weighted3d = estimate.detection_geometry?.source === 'detection_radial_3d';
  const area_fraction = estimate.is_external_reference || weighted3d ? null : estimate.horizon_fraction;
  const geom_area = area_fraction === null || !estimate.detection_geometry
    ? null
    : estimate.detection_geometry.areaKpc2 * KPC_TO_LY * KPC_TO_LY;
  return {
    ...estimate,
    branch: estimate.is_external_reference ? 'external-range-gate' : weighted3d ? 'weighted-3d' : 'internal-exact-annulus',
    T_gal_yr,
    geom_area,
    area_det: geom_area === null ? null : area_fraction * geom_area,
    area_fraction,
    p_temporal: estimate.p_temporal_pct / 100,
    effective_arrival_factor_within_H: estimate.is_external_reference
      ? estimate.p_temporal_pct / 100
      : estimate.mean_arrival_probability_within_H,
    range_gate: estimate.is_external_reference ? Number(estimate.H >= estimate.earth_distance) : null
  };
}

function renderCalculationConsole() {
  const el = byId('calc-console');
  if (!el) return;

  if (!simulationCompleted && !hasDeterministicCalculation) {
    el.innerHTML =
      `<div class="calc-console-empty">` +
      `<strong>No calculation run yet.</strong><br>` +
      `The starting reference values only preload the form. ` +
      `This console activates after you click <strong>Calculate</strong>.` +
      `</div>`;
    return;
  }

  const baseInp = getInputs();
  const fullInp = applyAdvancedModules(baseInp);
  // The console uses the same resolved terms as the research equation and calculation.
  // In particular, module replacements and split terms must not be reconstructed here.
  const equationTerms = getActiveEquationTerms(fullInp);
  const baseTerms = equationTerms.filter(term => term.stage === 'base');
  const advancedTerms = equationTerms.filter(term => term.stage === 'advanced');
  const baseResult = computePlanetsBase(fullInp);
  const finalResult = computePlanetsAdvanced(fullInp);
  const resultSemantics = typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics()
    : { nounPlural: 'model outputs', objectPlural: 'model outputs', shortDescription: 'Current selected model output.', galaxyScoped: false };
  const basisCount = simulationCompleted ? mcMedianQ50 : finalResult;
  const detectionTrace = buildConsoleDetectionTrace(basisCount);
  const distanceScenario = buildDistanceScenario(
    basisCount,
    simulationCompleted ? mcQ025 : null,
    simulationCompleted ? mcQ975 : null
  );

  const lines = [];
  const pushSection = title => lines.push(`<div class="calc-console-section">${title}</div>`);
  const pushLine = (text, cls = '') =>
    lines.push(`<div class="calc-console-line${cls ? ' ' + cls : ''}">${text}</div>`);
  const pushFormula = (formulaLines, note = '') =>
    lines.push(renderConsoleFormulaBlock(formulaLines, note));

  pushSection('Status');
  const astronomyPriorForConsole = getAstronomyPriorModel();
  pushLine(
    `Research configuration=${getActiveResearchEquationState().enabledBaseCount} base filters | Occurrence model=${astronomyPriorForConsole.shortLabel} | Extended modules=${ADV.enabled ? 'active' : 'none'} | Basis=${simulationCompleted ? 'Monte Carlo q50 median' : 'deterministic preview'}`
  );
  const consoleOverlayActive = Array.isArray(astronomyPriorForConsole.overlay_fields);
  pushLine(
    consoleOverlayActive
        ? `Occurrence term: pre/post rocky-HZ occurrence overlay = factorized N_p × f_rocky × f_HZ with overlaid f_rocky/f_HZ (scenario N_GHZ, f_sun_type, f_sun_age, and N_p_star preserved).`
        : `Occurrence term: reference factorized occurrence = N_p × f_rocky × f_HZ.`,
    'calc-console-muted'
  );
  const _effNGHZ = getEffectiveNGHZ();
  const _ngHZSource = getNGHZSource();
  const _ngHZSourceLabel = _ngHZSource === 'radial_ghz_integrator'
    ? `Radial integrator (effective=${fmtConsoleValue(_effNGHZ.value)})`
    : _ngHZSource === 'simple_galaxy_scaling'
      ? `Simple: ${fmtConsoleValue(_effNGHZ.metadata && _effNGHZ.metadata.totalStars)} stars × ${_effNGHZ.metadata ? (_effNGHZ.metadata.ghzFrac * 100).toFixed(2) + '%' : '?'} = ${fmtConsoleValue(_effNGHZ.value)}`
      : `Manual (raw=${fmtConsoleValue(_effNGHZ.value)})`;
  pushLine(
    `Galaxy=${galaxyName} | N_GHZ=${_ngHZSourceLabel} | ` + (getDetectionInputError() ||
      `Signal duration L=${fmtConsoleValue(rawNumber('detection-L'))} yr | assumed search reach H=${fmtConsoleValue(rawNumber('detection-H'))} ly | f_tx=${fmtConsoleValue(rawNumber('detection-f_tx'))}`)
  );
  pushLine(
    simulationCompleted
      ? 'Detection and distance traces below are using the latest Monte Carlo q50 median and sampled model interval where applicable.'
      : 'Detection and distance traces below are live previews based on the current deterministic state. The official detection panel still activates after Monte Carlo.'
    ,
    'calc-console-muted'
  );

  pushSection('Effective Equation');
  pushLine('Symbolic base model:', 'calc-console-muted');
  pushFormula(buildLatexProductEquation('N_{\\mathrm{base}}', baseTerms.map(term => term.latex)));
  if (advancedTerms.length) {
    pushLine('Final model after active advanced multipliers:', 'calc-console-muted');
    pushFormula(
      buildLatexProductEquation(
        'N_{\\mathrm{final}}',
        equationTerms.map(term => term.latex)
      ),
      'Base terms already include any advanced replacements such as radial GHZ, host-channel aggregation, radius-valley composition, or spin/obliquity rewrites.'
    );
  } else {
    pushLine('N_final = N_base because no extra advanced multipliers are active right now.', 'calc-console-muted');
  }

  const changedFactors = RESEARCH_FILTER_DEFINITIONS.filter(function(entry) {
    const key = entry.id;
    return Math.abs((fullInp[key] ?? 0) - (baseInp[key] ?? 0)) > 1e-12;
  });

  if (changedFactors.length) {
    pushSection('Resolved Replacements');
    changedFactors.forEach(function(entry) {
      const key = entry.id;
      pushLine(`${key} (${entry.label}): ${fmtConsoleValue(baseInp[key])} -> ${fmtConsoleValue(fullInp[key])}`);
    });
  }

  pushSection('Derived Definitions');
  let hasDerivedDefinitions = false;

  if (!isH2OEnabled) {
    hasDerivedDefinitions = true;
    pushLine('f_H2O = 1 because the surface-water gate is disabled.', 'calc-console-muted');
  }
  if (!isCHNOPSEnabled) {
    hasDerivedDefinitions = true;
    pushLine('f_CHNOPS = 1 because the CHNOPS gate is disabled.', 'calc-console-muted');
  }
  if (!isComplexLifeEnabled) {
    hasDerivedDefinitions = true;
    pushLine('f_complex_life = 1 because the complex-life gate is disabled.', 'calc-console-muted');
  }
  if (!isXEnabled) {
    hasDerivedDefinitions = true;
    pushLine('f_x = 1 because the wildcard gate is disabled.', 'calc-console-muted');
  }

  if (ADV.enabled && ADV.modules.hostChannels.enabled) {
    hasDerivedDefinitions = true;
    const host = computeHostChannels(ADV.modules.spinObliquity.enabled);
    pushLine('Host-channel aggregation replaces f_sun_type (lock weight = 1 for G and K):', 'calc-console-muted');
    pushFormula(
      [
        'h_i &= f_i \\cdot \\operatorname{clamp}_{[0,1]}(w_{i,\\mathrm{HZ}} \\cdot w_{i,\\mathrm{act}} \\cdot w_{i,\\mathrm{lock}})',
        'f_{\\odot} &= h_G + h_K + h_M',
        `&= ${fmtLatexNumber(host.G)} + ${fmtLatexNumber(host.K)} + ${fmtLatexNumber(host.M)} = ${fmtLatexNumber(host.total)}`
      ],
      ADV.modules.spinObliquity.enabled
        ? 'When spin/obliquity mode is active, the M-dwarf lock penalty is deferred to that downstream survival term.'
        : ''
    );
  }

  const conditional = getConditionalPhysicsSnapshot();
  for (const [key, branch] of Object.entries(conditional)) {
    if (!branch.active) continue;
    hasDerivedDefinitions = true;
    const label = key === 'tilt' ? 'Tilt by stabilizer status' : 'Atmospheric retention by magnetic field status';
    pushLine(label + ' (fixed branch assumptions): ' + fmtConsoleValue(branch.weight) + ' × ' +
      fmtConsoleValue(branch.withValue) + ' + (1 − ' + fmtConsoleValue(branch.weight) + ') × ' +
      fmtConsoleValue(branch.withoutValue) + ' = ' + fmtConsoleValue(branch.effective), 'calc-console-muted');
  }
  if (ADV.enabled && ADV.modules.atmRet.enabled && !conditional.atmosphere.active) {
    hasDerivedDefinitions = true;
    pushLine('Atmospheric-retention multiplier:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{atm}} &= f_{\\mathrm{atm,ret}}',
      `&= ${fmtLatexNumber(fullInp._f_atm_ret ?? 1)}`
    ]);
  }

  if (ADV.enabled && ADV.modules.volatileSplit.enabled) {
    hasDerivedDefinitions = true;
    if (isH2OEnabled) {
      const delivery = clamp01(pf('adv_f_vol_del'));
      const retention = clamp01(pf('adv_f_wat_ret'));
      pushLine('Water availability is decomposed into delivery and retention:', 'calc-console-muted');
      pushFormula([
        'f_{H_2O} &= f_{\\mathrm{vol}} \\cdot f_{\\mathrm{ret}}',
        `&= ${fmtLatexNumber(delivery)} \\cdot ${fmtLatexNumber(retention)} = ${fmtLatexNumber(delivery * retention)}`
      ]);
    } else {
      pushLine('Volatile delivery / retention is enabled, but f_H2O remains 1 because the surface-water gate is disabled.', 'calc-console-muted');
    }
  }

  if (ADV.enabled && ADV.modules.longterm.enabled) {
    hasDerivedDefinitions = true;
    const tect = clamp01(pf('adv_f_tect'));
    const radio = clamp01(pf('adv_f_radio'));
    const clim = clamp01(pf('adv_f_clim'));
    pushLine('Long-term geodynamics is factored explicitly:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{long}} &= f_{\\mathrm{tect}} \\cdot f_{\\mathrm{radio}} \\cdot f_{\\mathrm{clim}}',
      `&= ${fmtLatexNumber(tect)} \\cdot ${fmtLatexNumber(radio)} \\cdot ${fmtLatexNumber(clim)} = ${fmtLatexNumber(tect * radio * clim)}`
    ]);
  }

  if (ADV.enabled && ADV.modules.spinObliquity.enabled) {
    hasDerivedDefinitions = true;
    const channels = ADV.modules.hostChannels.enabled ? computeHostChannels(true) : null;
    const spin = computeSpinSurvival(channels, baseInp.f_lunar_stability);
    const lines = [
      `B &= 1 + (b_{\\mathrm{moon}} - 1) \\cdot ${fmtLatexNumber(spin.moon)} = ${fmtLatexNumber(spin.boost)}`,
      's_i &= \\operatorname{clamp}_{[0,1]}(f_{\\mathrm{spin},i} \\cdot B)'
    ];
    let spinNote = 'G-channel spin prior only.';
    if (channels && channels.total > 0) {
      const terms = ['G', 'K', 'M'].map(i => `${fmtLatexNumber(channels[i])} \\cdot ${fmtLatexNumber(spin[i])}`);
      lines.push(
        'f_{\\varepsilon} &= (h_G s_G + h_K s_K + h_M s_M) / f_{\\odot}',
        `&= (${terms.join(' + ')}) / ${fmtLatexNumber(channels.total)}`
      );
      spinNote = 'Spin survival is conditional on the G/K/M hosts left after the host filters.';
    } else if (channels) {
      lines.push('f_{\\varepsilon} &= 0');
      spinNote = 'No surviving host channels; the joint contribution is zero.';
    } else {
      lines.push('f_{\\varepsilon} &= s_G');
    }
    lines.push(`&= ${fmtLatexNumber(spin.conditional)},\\quad f_{\\omega} = 1,\\quad f_{\\mathrm{moon}} = 1`);
    pushLine('Spin/obliquity rewrites the rotation stack:', 'calc-console-muted');
    pushFormula(lines, spinNote);
  }

  if (ADV.enabled && ADV.modules.radiusValley.enabled) {
    hasDerivedDefinitions = true;
    pushLine('Radius-valley prior replaces composition and collapses size to unity:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{rocky}} &= P_{\\mathrm{rocky}}',
      `&= ${fmtLatexNumber(fullInp.f_composition)},\\quad f_{\\mathrm{size}} = 1`
    ]);
  }

  if (getRadialSamplingPlan().active) {
    hasDerivedDefinitions = true;
    const ghz = computeRadialGHZDetails();
    const densityProfile = getActiveGalacticDensityProfile();
    pushLine('Radial GHZ integration replaces the raw N_GHZ input:', 'calc-console-muted');
    if (densityProfile) pushLine(`Applied density: ${densityProfile.label}. User N_total normalizes the 3-20 kpc disk; R_d is not used. ${densityProfile.transferAssumption}`, 'calc-console-muted');
    pushFormula(
      [
        densityProfile
          ? 'N_{\\mathrm{GHZ}} &= N_{\\mathrm{tot}}\\,\\frac{\\int_{R_{\\mathrm{in}}}^{R_{\\mathrm{out}}}2\\pi R\\,q_{\\mathrm{source}}(R)\\,w_{\\mathrm{met}}(R)\\,w_{\\mathrm{SN}}(R)\\,dR}{\\int_{3}^{20}2\\pi R\\,q_{\\mathrm{source}}(R)\\,dR}'
          : 'N_{\\mathrm{GHZ}} &= \\operatorname{radialGHZ}(N_{\\mathrm{tot}}, R_d, R_{\\mathrm{in}}, R_{\\mathrm{out}}, [\\mathrm{Fe/H}]_{\\min}, n_{\\mathrm{bins}})',
        densityProfile ? `N_{\\mathrm{tot}} &= ${fmtLatexNumber(ghz.N_total)}\\quad (3\\text{-}20\\,\\mathrm{kpc})`
          : `&= \\operatorname{radialGHZ}(${fmtLatexNumber(ghz.N_total)}, ${fmtLatexNumber(pf('adv_scale_length'))}, ${fmtLatexNumber(ghz.innerKpc)}, ${fmtLatexNumber(ghz.outerKpc)}, ${fmtLatexNumber(pf('adv_met_thresh'))}, ${fmtLatexNumber(readRadialBins())})`,
        `N_{\\mathrm{GHZ}} &= ${fmtLatexNumber(ghz.N_GHZ)}`,
        `&\\approx \\underbrace{${fmtLatexNumber(ghz.N_geometric)}}_{\\text{geometric}} \\times \\underbrace{${formatRadialGHZFactor(ghz.metallicityFactor)}}_{\\text{metallicity}} \\times \\underbrace{${formatRadialGHZFactor(ghz.snSurvivalFactor)}}_{\\text{SN survival}}`
      ],
      `Simplified radial integration. Geometric: all modelled disk stars at ${ghz.innerKpc}-${ghz.outerKpc} kpc on a disk of ${fmtConsoleValue(ghz.N_total)} stars over ${densityProfile ? 3 : 0}-${ghz.supportKpc} kpc, before any host-star selection. The metallicity weight and the supernova-survival weight (given the metallicity weight) are heuristic model weights, so N_GHZ is a weighted count.`
    );
  }

  if (ADV.enabled && ADV.modules.spaceWeather.enabled) {
    hasDerivedDefinitions = true;
    pushLine('Space-weather survival term:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{xuv}} &= f_{\\mathrm{xuv,quiet}}',
      `&= ${fmtLatexNumber(fullInp._f_xuv_quiet ?? 1)}`
    ]);
  }

  if (ADV.enabled && ADV.modules.prebioticUV.enabled) {
    hasDerivedDefinitions = true;
    pushLine('Prebiotic-UV term:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{uv}} &= f_{\\mathrm{uv,prebiotic}}',
      `&= ${fmtLatexNumber(fullInp._f_uv ?? 1)}`
    ]);
  }

  if (ADV.enabled && ADV.modules.binary.enabled) {
    hasDerivedDefinitions = true;
    pushLine('Binary-system survival term:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{bin}} &= f_{\\mathrm{binary}}',
      `&= ${fmtLatexNumber(fullInp._f_binary ?? 1)}`
    ]);
  }

  if (ADV.enabled && ADV.modules.radiation.enabled) {
    hasDerivedDefinitions = true;
    pushLine('Radiation-survival term:', 'calc-console-muted');
    pushFormula([
      'f_{\\mathrm{rad}} &= f_{\\mathrm{radiation}}',
      `&= ${fmtLatexNumber(fullInp._f_rad ?? 1)}`
    ]);
  }

  if (!hasDerivedDefinitions) {
    pushLine('No derived rewrites are active. The model is currently using the base factors exactly as entered.', 'calc-console-muted');
  }

  pushSection('Numeric Evaluation');
  pushLine('Base substitution:', 'calc-console-muted');
  pushFormula(
    buildLatexProductEquation(
      'N_{\\mathrm{base}}',
      baseTerms.map(term => fmtLatexNumber(term.value))
    ).concat([`&= ${fmtLatexNumber(baseResult)}`]),
    `= ${fmtConsoleValue(baseResult)}`
  );
  if (advancedTerms.length) {
    pushLine('Advanced stage:', 'calc-console-muted');
    pushFormula(
      buildLatexProductEquation(
        'N_{\\mathrm{final}}',
        [fmtLatexNumber(baseResult)].concat(
          advancedTerms.map(term => fmtLatexNumber(term.value))
        )
      ).concat([`&= ${fmtLatexNumber(finalResult)}`]),
      `= ${fmtConsoleValue(finalResult)}`
    );
  } else {
    pushLine(`N_final = ${fmtConsoleValue(finalResult)}`, 'calc-console-accent');
  }
  pushLine(
    `Deterministic output = <strong>${fmtConsoleValue(finalResult)}</strong> ${resultSemantics.nounPlural}${resultSemantics.galaxyScoped ? ' in ' + galaxyName : ''}`,
    'calc-console-accent'
  );
  pushLine(`Result meaning: ${resultSemantics.shortDescription}`, 'calc-console-muted');

  pushSection('Detection Trace');
  if (detectionTrace) {
    if (!detectionTrace.is_external_reference) {
      pushLine(`Assumed search reach H = ${fmtConsoleValue(detectionTrace.H)} ly; effective radius within the model = ${fmtConsoleValue(detectionTrace.d_horizon)} ly.`, 'calc-console-muted');
    }
    pushLine(
      `Current count basis = ${simulationCompleted ? 'Monte Carlo q50 median' : 'deterministic preview'} ${resultSemantics.objectPlural || resultSemantics.nounPlural} = ${fmtConsoleValue(detectionTrace.N_planets)}`,
      'calc-console-muted'
    );
    pushFormula([
      'N_{\\mathrm{tx}} &= N_{\\mathrm{planets}} \\cdot f_{\\mathrm{tx}}',
      `&= ${fmtLatexNumber(detectionTrace.N_planets)} \\cdot ${fmtLatexNumber(detectionTrace.f_tx)}`,
      `&= ${fmtLatexNumber(detectionTrace.N_tx_total)}`
    ]);
    if (detectionTrace.is_external_reference) {
      pushFormula(
        [
          'g_{\\mathrm{range}} &= \\begin{cases}1, & H \\geq d_{\\oplus} \\\\ 0, & H < d_{\\oplus}\\end{cases}',
          `&= ${fmtLatexNumber(detectionTrace.range_gate)}`,
          'N_{\\mathrm{within}} &= N_{\\mathrm{tx}} \\cdot g_{\\mathrm{range}}',
          `&= ${fmtLatexNumber(detectionTrace.N_tx_total)} \\cdot ${fmtLatexNumber(detectionTrace.range_gate)} = ${fmtLatexNumber(detectionTrace.N_within)}`,
          '\\hat N_{\\mathrm{det}} &= N_{\\mathrm{within}} \\cdot p_{\\mathrm{arrive}}(d_{\\oplus})',
          `&= ${fmtLatexNumber(detectionTrace.N_within)} \\cdot ${fmtLatexNumber(detectionTrace.effective_arrival_factor_within_H)}`,
          `&= ${fmtLatexNumber(detectionTrace.N_det)}`
        ],
        `External model: independently assumed H = ${fmtConsoleValue(detectionTrace.H)} ly; Earth-reference distance = ${fmtConsoleValue(detectionTrace.earth_distance)} ly; reach gate = ${detectionTrace.range_gate}; conditional P(at least one signal arriving now) = ${fmtPct(detectionTrace.p_detect_pct)}.`
      );
    } else if (detectionTrace.branch === 'weighted-3d') {
      pushFormula([
        '\\hat N_{\\mathrm{det}} &= N_{\\mathrm{tx}} \\int_{0}^{H}p_{\\mathrm{arrive}}(d)\\,dF_{3D}(d)',
        `&= ${fmtLatexNumber(detectionTrace.N_tx_total)} \\cdot ${fmtLatexNumber(detectionTrace.arriving_share_within_reach)} = ${fmtLatexNumber(detectionTrace.N_det)}`
      ], `Weighted 3D disk: F(H) = ${fmtPct(detectionTrace.horizon_fraction * 100)}. Spatial parameters are fixed at central values for signal probabilities.`);
    } else {
      pushFormula(
        [
          '\\hat N_{\\mathrm{det}} &= \\frac{N_{\\mathrm{tx}}}{|A_{\\mathrm{GHZ}}|}\\int_{A_{\\mathrm{GHZ}}\\cap B_{\\oplus}(H)}p_{\\mathrm{arrive}}(d)\\,dA',
          detectionTrace.effective_arrival_factor_within_H === null
            ? '&= 0 \\quad (|A_{\\mathrm{GHZ}}\\cap B_{\\oplus}(H)|=0)'
            : `&= \\left(${fmtLatexNumber(detectionTrace.N_tx_total)} \\cdot \\frac{${fmtLatexNumber(detectionTrace.area_det)}}{${fmtLatexNumber(detectionTrace.geom_area)}}\\right) \\cdot ${fmtLatexNumber(detectionTrace.effective_arrival_factor_within_H)}`,
          `&= ${fmtLatexNumber(detectionTrace.N_det)}`
        ],
        `Exact observer-centred annulus intersection: R0 = ${detectionTrace.detection_geometry.observerKpc.toFixed(1)} kpc, GHZ ${detectionTrace.detection_geometry.innerKpc.toFixed(2)}-${detectionTrace.detection_geometry.outerKpc.toFixed(2)} kpc; independently assumed H = ${fmtConsoleValue(detectionTrace.H)} ly; covered fraction = ${fmtPct(detectionTrace.area_fraction * 100)}; conditional P(at least one signal arriving now) = ${fmtPct(detectionTrace.p_detect_pct)}. Uniform emission start times and search reach are model assumptions.`
      );
      if (detectionTrace.effective_arrival_factor_within_H === null) {
        pushLine('No GHZ area lies inside H; the average arrival factor within reach is undefined.', 'calc-console-muted');
      }
    }
    if (!detectionTrace.is_external_reference && Number.isFinite(detectionTrace.d_nearest_arriving)) {
      pushFormula(
        [
          `\\mu_{\\mathrm{arrive}} &= N_{\\mathrm{tx}} \\int_{0}^{D_{\\max}}p_{\\mathrm{arrive}}(d)\\,dF(d) = ${fmtLatexNumber(detectionTrace.mu_arriving)}`,
          '\\Lambda_{\\mathrm{arrive}}(r) &= N_{\\mathrm{tx}} \\int_0^r p_{\\mathrm{arrive}}(d)\\,dF(d)',
          '\\bar d_{\\mathrm{arrive}} &= E[D\\mid N_{\\mathrm{arrive}}\\ge 1] = \\frac{\\int_0^{D_{\\max}}(e^{-\\Lambda_{\\mathrm{arrive}}(r)}-e^{-\\mu_{\\mathrm{arrive}}})dr}{1-e^{-\\mu_{\\mathrm{arrive}}}}',
          `&= ${fmtLatexNumber(detectionTrace.d_nearest_arriving)}\\,\\text{ly}`
        ],
        `Conditional mean distance to the nearest source whose signal arrives now anywhere on the finite detection annulus, given that at least one such source exists (P = ${fmtExistencePct(detectionTrace.p_arriving_exists, true)}). The mean ${detectionTrace.nearest_beyond_horizon ? 'exceeds' : 'is within'} the effective radius. It is not a located source.`
      );
      if (detectionTrace.N_det < 1) {
        pushLine(
          `Mean below one: the expected count in the assumed scenario window is below one. P(0) = ${fmtPct(Math.exp(-detectionTrace.N_det) * 100)}; P(at least one) can still exceed 50% when the mean exceeds ln 2.`,
          'calc-console-muted'
        );
      }
    } else if (detectionTrace.is_external_reference) {
      pushLine(
        'External-galaxy SETI trace uses an Earth-reference H gate, not an internal GHZ nearest-source density.',
        'calc-console-muted'
      );
    }
  } else {
    const applicability = typeof getDetectionApplicability === 'function' ? getDetectionApplicability() : { applicable: true };
    pushLine(
      applicability.applicable
        ? 'Detection trace is unavailable because the current planet count or GHZ geometry collapses to zero.'
        : applicability.reason,
      'calc-console-muted'
    );
  }

  pushSection('Distance Trace');
  if (distanceScenario.kind === 'not-applicable') {
    pushLine(distanceScenario.reason, 'calc-console-muted');
  } else if (distanceScenario.kind === 'geometric' && distanceScenario.metrics) {
    pushLine(
      `Current distance basis = ${simulationCompleted ? ((lastMonteCarloDisplayConfig && lastMonteCarloDisplayConfig.distanceBasisLabel) || 'Monte Carlo q50 count basis') : 'deterministic preview'} = ${fmtConsoleValue(basisCount)}`,
      'calc-console-muted'
    );
    if (distanceScenario.metrics.modelRadial) {
      const model = distanceScenario.metrics.modelRadial;
      pushFormula(
        [
          '\\Lambda(r) &= \\int_{B(r)} \\lambda(R)\\,dA',
          '\\bar d_{\\mathrm{radial}} &= E[D \\mid N \\ge 1] = \\frac{\\int_0^{D_{\\max}} \\left(e^{-\\Lambda(r)} - e^{-\\mu}\\right) dr}{1 - e^{-\\mu}},\\quad D_{\\max} = R_\\odot + R_{\\mathrm{out}}',
          `&= ${fmtLatexNumber(model.distance)}\\,\\text{ly}`
        ],
        `${model.modelLabel} (R_sun=${model.rSunKpc.toFixed(1)} kpc, GHZ=${model.innerKpc.toFixed(1)}-${model.outerKpc.toFixed(1)} kpc). Mean distance given at least one candidate: mu = ${fmtConsoleValue(basisCount)} candidates, P(N >= 1) = 1 - exp(-mu) = ${fmtExistencePct(model.pAtLeastOne, true)}.`
      );
    }
    [distanceScenario.metrics.model2d, distanceScenario.metrics.model3dDisk, distanceScenario.metrics.model3dSphere]
      .filter(Boolean)
      .forEach(function(model) {
        const geomLatex =
          model.geometryLabel === 'A_GHZ'
            ? 'A_{\\mathrm{GHZ}}'
            : model.geometryLabel === 'V_GHZ,disk'
              ? 'V_{\\mathrm{GHZ,disk}}'
              : 'V_{\\mathrm{GHZ,shell}}';
        const distLatex =
          model.htmlLabel === '2D GHZ ANNULUS'
            ? '\\bar d_{2\\mathrm{D}}'
            : model.htmlLabel === '3D GHZ DISK'
              ? '\\bar d_{3\\mathrm{D,disk}}'
              : '\\bar d_{3\\mathrm{D,shell}}';
        pushFormula(
          [
            `\\lambda_m &= \\frac{\\mu}{${geomLatex}} = \\frac{${fmtLatexNumber(basisCount)}}{${fmtLatexNumber(model.geometryValue)}} = ${fmtLatexNumber(model.densityValue)}`,
            '\\Lambda_m(r) &= \\mu\\,|B_m(r)\\cap S_m|/|S_m|',
            `${distLatex} &= E[D_m\\mid N\\ge 1] = \\frac{\\int_0^{D_{\\max,m}}\\left(e^{-\\Lambda_m(r)}-e^{-\\mu}\\right)dr}{1-e^{-\\mu}}`,
            `&= ${fmtLatexNumber(model.distance)}\\,\\text{ly}`
          ],
          `${model.modelLabel}: S_m is the finite comparison region; B_m(r) is an observer-centred circle (2D) or ball (3D). The same R0=${model.rSunKpc.toFixed(1)} kpc and ${model.innerKpc.toFixed(1)}-${model.outerKpc.toFixed(1)} kpc boundaries are used in every internal distance model. P(N >= 1) = ${fmtExistencePct(model.pAtLeastOne, true)}.`
        );
      });
  } else if (distanceScenario.kind === 'sparse') {
    pushLine('Expected count is below 1, so the calculator suppresses a nearest-neighbour estimate in the sparse regime.', 'calc-console-muted');
  } else if (distanceScenario.kind === 'no-model') {
    pushLine('All geometric distance models are currently disabled.', 'calc-console-muted');
  } else if (distanceScenario.kind === 'external') {
    pushLine('Current galaxy selection uses an external reference distance instead of an internal GHZ nearest-neighbour model.', 'calc-console-muted');
  } else {
    pushLine('Distance trace is not available for the current scenario.', 'calc-console-muted');
  }

  if (simulationCompleted && lastResults.length) {
    const cfg = lastMonteCarloDisplayConfig || getResolvedMonteCarloDisplayConfig(getSimulationOptions());
    pushSection('Latest Monte Carlo Run');
    pushLine(`Iterations=${cfg.iterationCountLabel} | Engine=${cfg.samplingEngineLabel} | Distribution=${cfg.distributionLabel} | MC basis=${cfg.resolvedBasisLabel} | Correlation=${cfg.correlationLabel} | Seed=${cfg.seedMode === 'fixed' ? 'fixed (' + cfg.seedValueLabel + ')' : 'random'}`);
    pushLine(`${cfg.shortSamplingEngineLabel} q50 median=${fmtConsoleValue(mcMedianQ50)} | ${cfg.shortSamplingEngineLabel} arithmetic mean=${fmtConsoleValue(mcArithmeticMean)} | 95% ${cfg.intervalPrefixLabel.toLowerCase()}=[${fmtConsoleValue(mcQ025)}, ${fmtConsoleValue(mcQ975)}] | StdDev=${fmtConsoleValue(stdDev)} | Linear histogram mode≈${fmtConsoleValue(mostFrequent)}`);
    if (monteCarloIntervalComparison && monteCarloIntervalComparison.warning) {
      pushLine(monteCarloIntervalComparison.warning, 'calc-console-warn');
    }
    if (distanceCalculated && getDistanceApplicability().applicable) {
      const radialMetric = distanceRadial;
      pushLine(`Distance models: radial=${Number.isFinite(radialMetric) ? fmtConsoleValue(radialMetric) + ' ly' : 'off/Infinity'} | 2D=${Number.isFinite(distance2D) ? fmtConsoleValue(distance2D) + ' ly' : 'off/Infinity'} | 3D disk=${Number.isFinite(distance3DDisk) ? fmtConsoleValue(distance3DDisk) + ' ly' : 'off/Infinity'} | 3D shell=${Number.isFinite(distance3DSphere) ? fmtConsoleValue(distance3DSphere) + ' ly' : 'off/Infinity'}`);
    }
  } else {
    pushLine('Monte Carlo has not been run yet for this state.', 'calc-console-muted');
  }

  if (ADV.enabled) {
    pushSection('Active Advanced Modules');
    const activeModuleLabels = Object.entries(ADV.modules)
      .filter(function(entry) { return entry[1].enabled; })
      .map(function(entry) { return entry[1].label; });
    pushLine(activeModuleLabels.length ? activeModuleLabels.join(' | ') : 'Advanced master enabled, but no individual module is active.', activeModuleLabels.length ? '' : 'calc-console-warn');
  }

  el.innerHTML = lines.join('');
  typesetMathInElement(el);
}

// Renders the compact "MC CONFIG" line plus an on-demand collapsible details
// section, from the resolved display config captured at run time (never from
// live DOM controls), so they agree with the numbers shown and never go stale
// until the next run. The detailed configuration is hidden unless the user
// opens the "MC details" disclosure.
function renderActiveMonteCarloConfig(cfg = lastMonteCarloDisplayConfig) {
  const line = byId('mcConfigLine');
  const details = byId('mc-details');
  const body = byId('mc-details-body');
  if (!line || !details || !body) return;

  if (!cfg || !simulationCompleted) {
    line.style.display = 'none';
    line.innerHTML = '';
    details.style.display = 'none';
    body.innerHTML = '';
    return;
  }

  line.style.display = 'block';
  line.innerHTML =
    `<span class="result-label">MC CONFIG /</span> ${escapeHtml(cfg.compactMethodLine)}`;

  const row = (key, val) =>
    `<div class="mc-details-row"><span class="mc-config-key">${escapeHtml(key)}</span>` +
    `<span class="mc-config-val">${escapeHtml(val)}</span></div>`;

  const seedLine = cfg.seedMode === 'fixed'
    ? `Fixed (${cfg.seedValueLabel})`
    : 'Random';

  body.innerHTML = [
    row('Profile', cfg.uncertaintyProfileLabel),
    row('Sampling engine', cfg.samplingEngineLabel),
    row('Distribution', cfg.distributionLabel),
    row('MC basis', cfg.mcBasisLabel),
    row('Effective basis', cfg.resolvedBasisLabel),
    row('Correlation model', cfg.correlationLabel),
    row('Seed', seedLine),
    row('Iterations', cfg.iterationCountLabel),
    row('Two endpoint scenarios - not bounds', cfg.robustEnvelopeLabel),
    row('Interval type', `q2.5-q97.5 ${cfg.intervalInterpretationLabel}`)
  ].join('');
  details.style.display = 'block';
}

function renderSimulationMethodSummary() {
  const modelLine = byId('simulationModel');
  const envelopeLine = byId('robustEnvelopeResult');
  if (!modelLine || !envelopeLine) return;

  if (!simulationCompleted || !lastResults.length) {
    modelLine.textContent = '';
    envelopeLine.textContent = '';
    modelLine.style.display = 'none';
    envelopeLine.style.display = 'none';
    if (typeof renderActiveMonteCarloConfig === 'function') renderActiveMonteCarloConfig(null);
    return;
  }

  // Read from the resolved config captured at run time (single source of truth).
  const cfg = lastMonteCarloDisplayConfig || getResolvedMonteCarloDisplayConfig(getSimulationOptions());
  modelLine.style.display = 'block';
  modelLine.innerHTML =
    `<span class="result-label">SIMULATION MODEL /</span> ` +
    `${cfg.samplingEngineLabel} / ${cfg.distributionLabel} / ${cfg.correlationLabel} / ${cfg.resolvedBasisLabel}`;
  modelLine.innerHTML += ` <span style="font-size:10px;color:var(--text-dim)">(${cfg.intervalInterpretationLabel})</span>`;
  if (typeof renderActiveMonteCarloConfig === 'function') renderActiveMonteCarloConfig(cfg);

  if (simulationEnvelope) {
    const fixedAdvanced = simulationEnvelope.coverage && simulationEnvelope.coverage.fixedActiveAdvancedControls
      ? simulationEnvelope.coverage.fixedActiveAdvancedControls
      : [];
    envelopeLine.style.display = 'block';
    envelopeLine.innerHTML =
      `<span class="result-label">Two endpoint scenarios - not bounds /</span> ` +
      `All lower inputs: ${fmtN(simulationEnvelope.allLower)} - All upper inputs: ${fmtN(simulationEnvelope.allUpper)} ` +
      `<span style="font-size:10px;color:var(--text-dim)">(interior values may lie outside these results${fixedAdvanced.length ? '; fixed active controls: ' + fixedAdvanced.join(', ') : ''})</span>`;
  } else {
    envelopeLine.textContent = '';
    envelopeLine.style.display = 'none';
  }
}

const UNCERTAINTY_PROFILES = {
  conservative: {
    uncertainty: 25,
    distribution: 'lognormal',
    engine: 'standard',
    correlation: 'independent',
    robustBounds: false,
    mcMode: 'auto'
  },
  baseline: {
    uncertainty: 50,
    distribution: 'lognormal',
    engine: 'standard',
    correlation: 'independent',
    robustBounds: false,
    mcMode: 'auto'
  },
  broad: {
    uncertainty: 75,
    distribution: 'lognormal',
    engine: 'lhs',
    correlation: 'independent',
    robustBounds: false,
    mcMode: 'globalEnvelope'
  },
  stress: {
    uncertainty: 100,
    distribution: 'uniform',
    engine: 'lhs',
    correlation: 'independent',
    robustBounds: true,
    mcMode: 'globalEnvelope'
  }
};

function applyUncertaintyProfile(name) {
  const profile = UNCERTAINTY_PROFILES[name];
  if (!profile) return;

  if (byId('sampling_uncertainty')) byId('sampling_uncertainty').value = String(profile.uncertainty);
  if (byId('distribution')) byId('distribution').value = profile.distribution;
  if (byId('simulation-engine')) byId('simulation-engine').value = profile.engine;
  if (byId('correlation-model')) byId('correlation-model').value = profile.correlation;
  if (byId('robust-bounds')) byId('robust-bounds').checked = profile.robustBounds;
  if (byId('mc-basis-mode')) byId('mc-basis-mode').value = profile.mcMode || 'auto';

  clampSamplingUncertaintyInput();
  invalidateResults(false, false);
}

function resetSimulationProfileForPreset() {
  const profile = UNCERTAINTY_PROFILES.baseline;
  if (!profile) return;

  if (byId('uncertainty-profile')) byId('uncertainty-profile').value = 'baseline';
  if (byId('sampling_uncertainty')) byId('sampling_uncertainty').value = String(profile.uncertainty);
  if (byId('distribution')) byId('distribution').value = profile.distribution;
  if (byId('simulation-engine')) byId('simulation-engine').value = profile.engine;
  if (byId('correlation-model')) byId('correlation-model').value = profile.correlation;
  if (byId('robust-bounds')) byId('robust-bounds').checked = profile.robustBounds;
  if (byId('mc-basis-mode')) byId('mc-basis-mode').value = profile.mcMode || 'auto';
  // Research sampling options belong to the previous model. In particular,
  // radial-only sampling must not survive the removal of its integrator.
  document.querySelectorAll?.('[data-statistics-control]').forEach(el => {
    if (el.type === 'checkbox') el.checked = el.defaultChecked;
    else if (el.type === 'select-one') el.value = (Array.from(el.options).find(o => o.defaultSelected) || el.options[0]).value;
    else el.value = el.defaultValue;
  });
  clampSamplingUncertaintyInput();
}

function clampIterationsInput() {
  const el = byId('iterations');
  if (!el) return;

  const value = parseFloat(el.value);
  if (!Number.isFinite(value)) {
    el.value = '2000';
    return;
  }

  el.value = String(clamp(value, MONTE_CARLO_ITERATIONS_MIN, MONTE_CARLO_ITERATIONS_MAX));
}

function clampSamplingUncertaintyInput() {
  const el = byId('sampling_uncertainty');
  if (!el) return;

  const value = parseFloat(el.value);
  if (!Number.isFinite(value)) {
    el.value = '50';
    return;
  }

  el.value = String(clamp(value, 1, 100));
}

function captureGalaxySettingsBaseline() {
  return {
    galaxyName,
    scalingMode: galaxyScalingMode,
    diameter: (byId('galaxy-diameter') || {}).value || '100000',
    thickness: (byId('galaxy-thickness') || {}).value || '1000',
    earthDistance: (byId('galaxy-earth-distance') || {}).value || '0',
    N_GHZ: (byId('N_GHZ') || {}).value || String(MW_DEFAULT_N_GHZ),
    totalStars: (byId('adv_N_total_stars') || {}).value || '',
    galaxyTotalStars: (byId('galaxy-total-stars') || {}).value || '',
    galaxyGhzFraction: (byId('galaxy-ghz-fraction') || {}).value || '',
    modelRadial: !!((byId('model-radial') || {}).checked),
    model2d: !!((byId('model-2d') || {}).checked),
    model3dDisk: !!((byId('model-3d-disk') || {}).checked),
    model3dSphere: !!((byId('model-3d-sphere') || {}).checked)
  };
}

function applyGalaxyScalingModeUI(mode) {
  // An imported/previous advanced profile overrides a legacy radio selection.
  if (isGalaxySettingsEnabled && ADV.enabled && ADV.modules.radialGHZ.enabled) mode = 'radial';
  galaxyScalingMode = mode || 'manual';
  const simpleEl = byId('galaxy-simple-opts');
  const radialEl = byId('galaxy-radial-note');
  if (simpleEl) simpleEl.style.display = mode === 'simple' ? 'grid' : 'none';
  for (const id of ['galaxy-total-stars', 'galaxy-ghz-fraction']) {
    const input = byId(id);
    if (input) input.disabled = mode !== 'simple';
  }
  if (radialEl) radialEl.style.display = mode === 'radial' ? 'block' : 'none';
  const radio = typeof document.querySelector === 'function'
    ? document.querySelector(`#galaxy-scaling-${mode}`)
    : null;
  if (radio) radio.checked = true;
}

function restoreGalaxySettingsBaseline(state) {
  if (!state) {
    galaxyName = 'Milky Way (MW)';
    applyGalaxyScalingModeUI('manual');
    if (byId('model-radial')) byId('model-radial').checked = true;
    if (byId('model-2d')) byId('model-2d').checked = true;
    if (byId('model-3d-disk')) byId('model-3d-disk').checked = true;
    if (byId('model-3d-sphere')) byId('model-3d-sphere').checked = true;
    return;
  }

  galaxyName = state.galaxyName || 'Milky Way (MW)';

  if (byId('galaxy-diameter')) byId('galaxy-diameter').value = state.diameter || '100000';
  if (byId('galaxy-thickness')) byId('galaxy-thickness').value = state.thickness || '1000';
  if (byId('galaxy-earth-distance')) byId('galaxy-earth-distance').value = state.earthDistance || '0';
  if (byId('N_GHZ')) byId('N_GHZ').value = state.N_GHZ || String(MW_DEFAULT_N_GHZ);
  if (byId('adv_N_total_stars')) byId('adv_N_total_stars').value = state.totalStars || '';
  if (byId('galaxy-total-stars') && state.galaxyTotalStars) byId('galaxy-total-stars').value = state.galaxyTotalStars;
  if (byId('galaxy-ghz-fraction') && state.galaxyGhzFraction) byId('galaxy-ghz-fraction').value = state.galaxyGhzFraction;
  applyGalaxyScalingModeUI(state.scalingMode || 'manual');
  if (byId('model-radial')) byId('model-radial').checked = state.modelRadial !== false;
  if (byId('model-2d')) byId('model-2d').checked = state.model2d !== false;
  if (byId('model-3d-disk')) byId('model-3d-disk').checked = state.model3dDisk !== false;
  if (byId('model-3d-sphere')) byId('model-3d-sphere').checked = state.model3dSphere !== false;
}

function resetGalaxySettingsForPresetSwitch() {
  isGalaxySettingsEnabled = false;
  galaxySettingsBaseline = null;
  galaxyGhzFractionTouched = false;
  galaxyName = 'Milky Way (MW)';
  applyGalaxyScalingModeUI('manual');

  const toggle = byId('enable-galaxy-settings');
  if (toggle) toggle.classList.toggle('enabled', false);
  const options = byId('galaxy-options');
  if (options) options.style.display = 'none';
  const totalStars = byId('galaxy-total-stars');
  if (totalStars) totalStars.value = String(MW_TOTAL_STARS);
  const ghzFraction = byId('galaxy-ghz-fraction');
  if (ghzFraction) ghzFraction.value = String(MW_DEFAULT_GHZ_FRACTION);
  const observerRadius = byId('distance-observer-R');
  if (observerRadius) observerRadius.value = DEFAULT_OBSERVER_RADIUS_KPC.toFixed(1);
  refreshRadialDistanceGeometryUi();
}

const ADVANCED_DEFAULT_CONTROL_IDS = [
  'adv_f_G', 'adv_w_G_hz', 'adv_w_G_act',
  'adv_f_K', 'adv_w_K_hz', 'adv_w_K_act',
  'adv_f_M', 'adv_w_M_hz', 'adv_w_M_act', 'adv_w_M_lock',
  'adv_f_atm_ret', 'adv_f_atm_ret_min', 'adv_f_atm_ret_max',
  'adv_f_vol_del', 'adv_f_vol_del_min', 'adv_f_vol_del_max',
  'adv_f_wat_ret', 'adv_f_wat_ret_min', 'adv_f_wat_ret_max',
  'adv_f_tect', 'adv_f_tect_min', 'adv_f_tect_max',
  'adv_f_radio', 'adv_f_radio_min', 'adv_f_radio_max',
  'adv_f_clim', 'adv_f_clim_min', 'adv_f_clim_max',
  'adv_f_spin_G', 'adv_f_spin_K', 'adv_f_spin_M', 'adv_moon_boost',
  'adv_P_rocky', 'adv_P_rocky_min', 'adv_P_rocky_max',
  'adv_N_total_stars', 'adv_scale_length', 'adv_ghz_inner', 'adv_ghz_outer',
  'adv_met_thresh', 'adv_radial_bins',
  'adv_f_xuv', 'adv_f_xuv_min', 'adv_f_xuv_max',
  'adv_f_uv', 'adv_f_uv_min', 'adv_f_uv_max',
  'adv_f_binary', 'adv_f_binary_min', 'adv_f_binary_max',
  'adv_f_rad', 'adv_f_rad_min', 'adv_f_rad_max',
  'adv_ard_mass', 'adv_ard_atm', 'adv_ard_age', 'adv_temporal_R'
];

let advancedControlDefaults = null;

function captureAdvancedControlDefaults() {
  const defaults = {};
  ADVANCED_DEFAULT_CONTROL_IDS.forEach(id => {
    const el = byId(id);
    if (!el) return;
    defaults[id] = {
      value: el.value,
      checked: !!el.checked
    };
  });
  advancedControlDefaults = defaults;
}

function resetAdvancedStateToDefaults() {
  if (!advancedControlDefaults) captureAdvancedControlDefaults();
  resetGalacticDataSourceSelection();

  ADV.enabled = false;
  Object.keys(ADV.modules).forEach(key => {
    ADV.modules[key].enabled = false;
    syncAdvancedModuleCardUi(key);
  });

  const options = byId('adv-options');
  if (options) options.style.display = 'block';

  Object.entries(advancedControlDefaults || {}).forEach(([id, state]) => {
    const el = byId(id);
    if (!el) return;
    el.value = state.value;
    el.checked = state.checked;
  });

  refreshAdvancedInlineNotes();
  renderResearchEquation();
}

function areAdvancedControlsAtDefaults() {
  if (!advancedControlDefaults) captureAdvancedControlDefaults();

  return Object.entries(advancedControlDefaults || {}).every(([id, state]) => {
    const el = byId(id);
    if (!el) return true;
    return String(el.value ?? '') === String(state.value ?? '') && !!el.checked === !!state.checked;
  });
}

function resetOptionalFactorStateForPreset(preset) {
  resetResearchFilterState({
    f_H2O: preset.enableH2O !== false,
    f_CHNOPS: preset.enableCHNOPS === true,
    f_complex_life: !!preset.enableComplex,
    f_x: !!preset.enableX
  });
  syncResearchFilterUi();
}

function loadPreset(name) {
  const p = PRESETS[name];
  if (!p) return;
  pendingFermiMode = null;
  confirmedOverlaps.clear();

  setScenarioPreset(name);
  resetParameterCalibrations();
  setMoonTiltDependencePercent(null);
  resetGalaxySettingsForPresetSwitch();
  resetSimulationProfileForPreset();

  applyPresetParameterState(p);

  resetOptionalFactorStateForPreset(p);
  resetAdvancedStateToDefaults();
  syncPresetUi();

  // Loading a scenario preset is NOT an occurrence overlay. Clear any active overlay so no overlay
  // button is marked active and the scenario's own astronomy values are used. fromPresetLoad keeps
  // the just-applied preset values instead of restoring an old baseline over them.
  clearAstronomyOverride({ fromPresetLoad: true });

  // Preset load starts clean; old clamp warnings do not carry over.
  clearAllClampWarnings([...CLAMP_PROBABILITY_FIELDS, ...[...CLAMP_PROBABILITY_FIELDS].map(id => id + '_min'), ...[...CLAMP_PROBABILITY_FIELDS].map(id => id + '_max')]);

  invalidateResults(false);
  // New preset, new Monte Carlo state. It is not stale because it never ran.
  monteCarloState = 'not-run';
}
window.loadPreset = loadPreset;

// Snapshot of the scenario's factorized astronomy fields (value + bounds) captured while no
// occurrence overlay is active. Every overlay transition starts from this clean baseline.
let scenarioFactorizedBaseline = null;
const OCCURRENCE_MANUAL_EDIT_IDS = Object.freeze(['N_p_star', 'f_composition', 'f_orbit']);

function captureScenarioFactorizedBaseline() {
  const snap = {};
  ASTRONOMY_PRIOR_FIELD_IDS.forEach(id => {
    snap[id] = {
      value: rawNumber(id, null),
      min: rawNumber(id + '_min', null),
      max: rawNumber(id + '_max', null)
    };
  });
  scenarioFactorizedBaseline = snap;
}

function restoreScenarioFactorizedBaselineFields(ids, editedId = '') {
  if (!scenarioFactorizedBaseline || !Array.isArray(ids)) return;
  ids.forEach(id => {
    if (id === editedId) return;
    const b = scenarioFactorizedBaseline[id];
    if (!b) return;
    // A blank captured before an overlay remains blank, never "null" or 0.
    for (const [suffix, value] of [['', b.value], ['_min', b.min], ['_max', b.max]]) {
      const el = byId(id + suffix);
      if (el) el.value = value === null ? '' : String(value);
    }
  });
}

// Undo only the outgoing overlay. The user can edit the host calibration,
// stellar population and their bounds independently while it is active.
function applyOccurrenceMode(mode) {
  restoreScenarioFactorizedBaselineFields(BAYES[astronomyOverrideMode]?.overlay_fields);
  astronomyOverrideMode = mode;
  if (mode) applyAstronomyPriorModel(mode);
}

// Clear the occurrence overlay and return to the clean scenario baseline.
// User-facing clear: restore the captured scenario baseline so any overlay field changes
// are reverted before clearing. From loadPreset (fromPresetLoad: true): the preset has already
// applied fresh values, so the old baseline must be dropped, not restored over the new preset.
function clearAstronomyOverride(options = {}) {
  const fromPresetLoad = !!options.fromPresetLoad;
  if (fromPresetLoad) astronomyOverrideMode = null;
  else applyOccurrenceMode(null);
  scenarioFactorizedBaseline = null;
  syncBayesianUi();
}
window.clearAstronomyOverride = clearAstronomyOverride;

function clearOccurrenceOverlayForManualEdit(controlId = '') {
  if (!astronomyOverrideMode) return;
  const baseId = _clampBaseId(String(controlId || ''));
  if (!OCCURRENCE_MANUAL_EDIT_IDS.includes(baseId)) return;

  const model = BAYES[astronomyOverrideMode];
  restoreScenarioFactorizedBaselineFields(model && model.overlay_fields, baseId);

  astronomyOverrideMode = null;
  scenarioFactorizedBaseline = null;
  syncBayesianUi();
}

// Only factorized pre/post overlays are selectable. Reject retired modes before touching
// inputs, result validity or the active model, including calls through the public aliases.
function setBayesian(mode) {
  if (mode !== 'pre' && mode !== 'post') return false;

  // Capture the clean scenario baseline so later overlay switches never inherit stale values.
  if (astronomyOverrideMode === null) captureScenarioFactorizedBaseline();

  applyOccurrenceMode(mode);
  markScenarioModified();
  if (typeof reconcileScenarioStateWithVisiblePreset === 'function') {
    reconcileScenarioStateWithVisiblePreset();
  }
  invalidateResults(false);
  syncBayesianUi();
  return true;
}
window.setBayesian = setBayesian;
window.setAstronomyOverride = setBayesian;
window.switchOccurrenceMode = setBayesian;

function setScale(s) {
  currentScale = s;
  byId('scale-linear').classList.toggle('active', s === 'linear');
  byId('scale-log').classList.toggle('active', s === 'log');

  if (simulationCompleted && lastResults.length) rebuildCharts(lastResults);
}
window.setScale = setScale;

function detectionPresetMatches(preset) {
  if (!preset || getDetectionInputError()) return false;
  const currentL = rawNumber('detection-L', preset.L);
  const currentH = rawNumber('detection-H', preset.H);
  const currentFTx = rawNumber('detection-f_tx', preset.f_tx);
  return nearlyEqual(currentL, preset.L, 1e-9, 0.5) && nearlyEqual(currentH, preset.H, 1e-9, 0.5) && nearlyEqual(currentFTx, preset.f_tx);
}

function syncDetectionPresetUi() {
  document.querySelectorAll('[data-detection-preset]').forEach(btn => {
    const preset = DETECTION_PRESETS[btn.dataset.detectionPreset];
    btn.classList.toggle('active', detectionPresetMatches(preset));
  });
}

function refreshDetectionControls() {
  syncDetectionPresetUi();
  if (distanceCalculated) {
    for (const mode of ['mc', 'dt']) {
      const inputs = fermiContexts[mode]?.inputs;
      if (inputs) fermiContexts[mode] = makeFermiContext(inputs, mode, inputs.count);
    }
    renderFermiBox(fermiMode);
  }
  renderCalculationConsole();
  if (simulationCompleted) renderDetectionPanel();
  updateShareButtons();
}

function setDetectionPreset(name) {
  const preset = DETECTION_PRESETS[name];
  if (!preset) return;

  if (byId('detection-L')) byId('detection-L').value = preset.L;
  if (byId('detection-H')) byId('detection-H').value = preset.H;
  if (byId('detection-f_tx')) byId('detection-f_tx').value = preset.f_tx;

  refreshDetectionControls();
}

function renderDistanceHtml(metrics) {
  const rows = [];

  if (metrics.modelRadial) {
    rows.push(
      `<span class="result-label">${metrics.modelRadial.htmlLabel} /</span> ` +
        `<span class="bold-number">${fmtN(metrics.modelRadial.distance)}</span> ly` +
        (Number.isFinite(metrics.modelRadial.ciLow) && Number.isFinite(metrics.modelRadial.ciHigh)
          ? ` (95% sampled model interval: ${fmtN(metrics.modelRadial.ciLow)}~${fmtN(metrics.modelRadial.ciHigh)} ly)`
          : '') +
        (metrics.modelRadial.pAtLeastOne < 0.999
          ? ` / mean distance given at least one modelled candidate; P(at least one) = <span class="bold-number">${fmtExistencePct(metrics.modelRadial.pAtLeastOne)}</span>`
          : '') +
        ` / observer R<sub>0</sub> = ${metrics.modelRadial.rSunKpc.toFixed(1)} kpc, annulus ${metrics.modelRadial.innerKpc.toFixed(1)}-${metrics.modelRadial.outerKpc.toFixed(1)} kpc` +
        (metrics.modelRadial.observerOutsideAnnulus
          ? ` <strong>(R<sub>0</sub> lies outside the annulus: this is the distance from outside the GHZ, not a local-neighbourhood distance)</strong>`
          : '') +
        ` <em style="font-size:11px;color:var(--text-dim);">(projected 2D distance; non-uniform density)</em>`
    );
  }

  if (metrics.model3dDisk) {
    rows.unshift(
      `<span class="result-label">${metrics.model3dDisk.htmlLabel} /</span> ` +
        `<span class="bold-number">${fmtN(metrics.model3dDisk.distance)}</span> ly` +
        (Number.isFinite(metrics.model3dDisk.ciLow) && Number.isFinite(metrics.model3dDisk.ciHigh)
          ? ` (95% sampled model interval: ${fmtN(metrics.model3dDisk.ciLow)}~${fmtN(metrics.model3dDisk.ciHigh)} ly)`
          : '') +
        (metrics.model3dDisk.pAtLeastOne < 0.999
          ? ` / P(at least one) = <span class="bold-number">${fmtExistencePct(metrics.model3dDisk.pAtLeastOne)}</span>`
          : '') +
        ` <em style="font-size:11px;color:var(--text-dim);">(finite 3D slab; mean given at least one)</em>`
    );
  }

  if (metrics.model2d) {
    rows.push(
      `<span class="result-label">${metrics.model2d.htmlLabel} /</span> ` +
        `<span class="bold-number">${fmtN(metrics.model2d.distance)}</span> ly` +
        (Number.isFinite(metrics.model2d.ciLow) && Number.isFinite(metrics.model2d.ciHigh)
          ? ` (95% sampled model interval: ${fmtN(metrics.model2d.ciLow)}~${fmtN(metrics.model2d.ciHigh)} ly)`
          : '') +
        (metrics.model2d.pAtLeastOne < 0.999
          ? ` / P(at least one) = <span class="bold-number">${fmtExistencePct(metrics.model2d.pAtLeastOne)}</span>`
          : '') +
        ` <em style="font-size:11px;color:var(--text-dim);">(projected 2D annulus; mean given at least one)</em>`
    );
  }

  if (metrics.model3dSphere) {
    rows.push(
      `<span class="result-label">${metrics.model3dSphere.htmlLabel} /</span> ` +
        `<span class="bold-number">${fmtN(metrics.model3dSphere.distance)}</span> ly` +
        (metrics.model3dSphere.pAtLeastOne < 0.999
          ? ` / P(at least one) = <span class="bold-number">${fmtExistencePct(metrics.model3dSphere.pAtLeastOne)}</span>`
          : '') +
        ` <em style="font-size:11px;color:var(--text-dim);">(heuristic 3D spherical shell; mean given at least one)</em>`
    );
  }

  if (!metrics.modelRadial && metrics.comparisonGeometry && rows.length) {
    const g = metrics.comparisonGeometry;
    rows.unshift(`<span class="result-label">INTERNAL DISTANCE GEOMETRY /</span> observer R<sub>0</sub> = ${g.observerKpc.toFixed(1)} kpc, annulus ${g.innerKpc.toFixed(1)}-${g.outerKpc.toFixed(1)} kpc` +
      (g.observerOutsideAnnulus ? ' <strong>(R<sub>0</sub> lies outside the annulus)</strong>' : ''));
  }
  if (galaxyName === 'Custom Galaxy X' && rows.length) {
    rows.push('<span class="result-note">Internal distances use the editable Milky Way radial proxy. ' +
      '<span data-signal-geometry-note>' + getGalaxyXDetectionGeometryNote() + '</span></span>');
  }

  return rows.join('<br>');
}

function syncFermiModeUi() {
  const mcBtn = byId('fermi-mode-mc');
  const dtBtn = byId('fermi-mode-dt');
  const toggle = byId('fermi-toggle');
  const hasMc = !!fermiContexts.mc;
  const hasDt = !!fermiContexts.dt;

  if (toggle) toggle.style.display = hasMc || hasDt ? 'inline-flex' : 'none';
  if (mcBtn) {
    mcBtn.disabled = !hasMc;
    mcBtn.classList.toggle('active', hasMc && fermiMode === 'mc');
  }
  if (dtBtn) {
    dtBtn.disabled = !hasDt;
    dtBtn.classList.toggle('active', hasDt && fermiMode === 'dt');
  }
}

// Keep the primary-inference group first and show the complete interpretation after each run.
// The additional groups can still be collapsed manually after the user has seen the results.
function splitFermiOverview(summary, hasUniverseScale) {
  const extra = byId('fermi-summary-extra');
  const more = byId('fermi-more');
  const moreSummary = byId('fermi-more-summary');
  if (!extra || !more || !summary || !summary.children) return;
  extra.innerHTML = '';
  const groups = Array.from(summary.children);
  groups.slice(1).forEach(group => extra.appendChild(group));
  const labels = groups.slice(1)
    .map(group => {
      const label = group.querySelector && group.querySelector('.fermi-summary-label');
      return label ? label.textContent.replace(/\s+/g, ' ').trim() : '';
    })
    .filter(Boolean);
  labels.push('Fermi communication context');
  if (hasUniverseScale) labels.push('universe scale');
  if (moreSummary) moreSummary.textContent = `More interpretation: ${labels.join(', ')}`;
  more.hidden = false;
  more.open = true;
}

function clearFermiOverviewDisclosure() {
  const extra = byId('fermi-summary-extra');
  const more = byId('fermi-more');
  if (extra) extra.innerHTML = '';
  if (more) more.hidden = true;
}

function renderFermiBox(preferredMode = null) {
  const box = byId('fermi-box');
  const summary = byId('fermi-summary');
  const content = byId('fermi-content');
  const tail = byId('fermi-tail');
  const actions = byId('fermi-actions');
  if (!box || !summary || !content || !tail || !actions) return;

  if (preferredMode && fermiContexts[preferredMode]) {
    fermiMode = preferredMode;
  } else if (!fermiContexts[fermiMode]) {
    fermiMode = fermiContexts.mc ? 'mc' : fermiContexts.dt ? 'dt' : 'mc';
  }

  syncFermiModeUi();

  if (!fermiContexts[fermiMode]) {
    summary.innerHTML = '';
    content.innerHTML = '';
    tail.innerHTML = '';
    actions.innerHTML = '';
    clearFermiOverviewDisclosure();
    box.classList.remove('visible');
    return;
  }

  summary.innerHTML = buildInterpretationHtml(fermiMode);
  content.innerHTML = buildFermiGroupHtml(
    `<div class="fermi-context-label">Fermi communication context</div>` +
    `<div class="fermi-content-copy">${buildFermiNarrativeHtml(fermiContexts[fermiMode].html)}</div>`,
    'narrative'
  );
  const universeHtml = buildUniverseScaleHtml(fermiMode);
  tail.innerHTML = universeHtml ? buildFermiGroupHtml(universeHtml, 'cosmic') : '';
  splitFermiOverview(summary, Boolean(universeHtml));
  actions.innerHTML =
    `<button type="button" class="fermi-copy-link" onclick="copyToClipboard(event, 'fermi-copy-source')">Copy to clipboard</button>`;
  box.classList.add('visible');
}

function setFermiMode(mode) {
  if (!fermiContexts[mode]) return;
  pendingFermiMode = null;
  fermiMode = mode;
  renderFermiBox();
  if (typeof renderDetectionPanel === 'function') renderDetectionPanel();
}

const HISTORY_STORAGE_KEY = 'simHistory';
const HISTORY_SCHEMA_VERSION = 1;

function safeHistoryStorage() {
  try {
    return window.localStorage;
  } catch (e) {
    return null;
  }
}

function normalizeHistoryStore(parsed) {
  if (Array.isArray(parsed)) {
    return {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      items: parsed
    };
  }

  if (
    parsed &&
    typeof parsed === 'object' &&
    parsed.schemaVersion === HISTORY_SCHEMA_VERSION &&
    Array.isArray(parsed.items)
  ) {
    return {
      schemaVersion: HISTORY_SCHEMA_VERSION,
      items: parsed.items
    };
  }

  return {
    schemaVersion: HISTORY_SCHEMA_VERSION,
    items: []
  };
}

function readHistoryStore(storage = safeHistoryStorage()) {
  try {
    if (!storage) return normalizeHistoryStore(null);
    const raw = storage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return normalizeHistoryStore(null);
    return normalizeHistoryStore(JSON.parse(raw));
  } catch (e) {
    return normalizeHistoryStore(null);
  }
}

function writeHistoryStore(store, storage = safeHistoryStorage()) {
  const normalized = normalizeHistoryStore(store);
  try {
    if (!storage) return normalized;
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(normalized));
  } catch (e) {}
  return normalized;
}

function clearHistoryStore(storage = safeHistoryStorage()) {
  try {
    if (!storage) return;
    storage.removeItem(HISTORY_STORAGE_KEY);
  } catch (e) {}
}

window.normalizeHistoryStore = normalizeHistoryStore;
window.safeHistoryStorage = safeHistoryStorage;
window.readHistoryStore = readHistoryStore;
window.writeHistoryStore = writeHistoryStore;
window.clearHistoryStore = clearHistoryStore;

function saveHistoryEntry() {
  try {
    const store = readHistoryStore();
    const distanceSnapshot =
      typeof getActiveDistanceSnapshot === 'function'
        ? getActiveDistanceSnapshot()
        : {};
    const mcState = typeof getMonteCarloState === 'function'
      ? getMonteCarloState()
      : (simulationCompleted ? 'current' : 'not-run');
    const isCurrentMc = mcState === 'current';
    // Do not turn missing Monte Carlo data into zero.
    const mcPlaceholder = mcState === 'stale' ? 'stale' : 'not run';
    const mcDisplay = v => Number.isFinite(v) ? fmtN(v) : mcPlaceholder;
    // Raw values only exist for the current run.
    const mcRaw = v => isCurrentMc && Number.isFinite(v) ? v : null;
    const mcMedianQ50Display = isCurrentMc ? mcDisplay(mcMedianQ50) : mcPlaceholder;
    const mcArithmeticMeanDisplay = isCurrentMc ? mcDisplay(mcArithmeticMean) : mcPlaceholder;
    const mcQ025Display = isCurrentMc ? mcDisplay(mcQ025) : mcPlaceholder;
    const mcQ975Display = isCurrentMc ? mcDisplay(mcQ975) : mcPlaceholder;
    const deterministicForHistory = hasDeterministicCalculation && Number.isFinite(deterministicPlanets)
      ? deterministicPlanets
      : (Number.isFinite(lastMonteCarloRunMetadata?.deterministic) ? lastMonteCarloRunMetadata.deterministic : null);
    store.items.push({
      date: new Date().toLocaleString('en-US'),
      selectedPreset: activePreset || 'custom',
      resultStage: getCurrentResultSemantics().key,
      resultUnit: getCurrentResultSemantics().nounPlural,
      seed: isCurrentMc ? lastMonteCarloRunMetadata?.seed : null,
      activeTerms: getActiveResearchEquationState().terms.map(t => t.key),
      scenario: getScenarioExportLabel(),
      scenarioLabel: getScenarioExportLabel(),
      scenarioState: typeof getScenarioState === 'function' ? getScenarioState() : null,
      moonTiltDependencePercent: getMoonTiltDependencePercent(),
      galaxy: galaxyName,
      basis: isCurrentMc
        ? `${(lastMonteCarloDisplayConfig && lastMonteCarloDisplayConfig.shortSamplingEngineLabel) || 'Monte Carlo'} q50 median`
        : 'deterministic central',
      mcMode: monteCarloBoundsMode || null,
      uncertaintyBasisLabel: monteCarloUncertaintyBasisLabel || null,
      // Resolved MC configuration active at the time of this run — preserved so
      // saved history entries stay correctly labelled regardless of later control changes.
      mcConfig: isCurrentMc && lastMonteCarloDisplayConfig
        ? {
            profile: lastMonteCarloDisplayConfig.profile,
            profileLabel: lastMonteCarloDisplayConfig.uncertaintyProfileLabel,
            engine: lastMonteCarloDisplayConfig.engine,
            engineLabel: lastMonteCarloDisplayConfig.samplingEngineLabel,
            shortEngineLabel: lastMonteCarloDisplayConfig.shortSamplingEngineLabel,
            distribution: lastMonteCarloDisplayConfig.distribution,
            distributionLabel: lastMonteCarloDisplayConfig.distributionLabel,
            requestedBasis: lastMonteCarloDisplayConfig.requestedBasis,
            effectiveBasis: lastMonteCarloDisplayConfig.effectiveBasis,
            effectiveBasisLabel: lastMonteCarloDisplayConfig.resolvedBasisLabel,
            correlationModel: lastMonteCarloDisplayConfig.correlationModel,
            correlationLabel: lastMonteCarloDisplayConfig.correlationLabel,
            seedMode: lastMonteCarloDisplayConfig.seedMode,
            seed: lastMonteCarloDisplayConfig.seed,
            iterations: lastMonteCarloDisplayConfig.iterations,
            robustEnvelopeEnabled: lastMonteCarloDisplayConfig.robustEnvelopeEnabled,
            intervalType: lastMonteCarloDisplayConfig.intervalType,
            compactMethodBadge: lastMonteCarloDisplayConfig.compactMethodBadgeText
          }
        : null,
      simulationCompleted,
      mcState,
      staleState: mcState,
      deterministic: deterministicForHistory,
      // Old history rows still read these names.
      mcMedianQ50: mcMedianQ50Display,
      mcArithmeticMean: mcArithmeticMeanDisplay,
      ciLow: mcQ025Display,
      ciHigh: mcQ975Display,
      // Display names used by current history rendering.
      mcMedianQ50Display,
      mcArithmeticMeanDisplay,
      mcQ025Display,
      mcQ975Display,
      // Numbers for audit/export; null unless Monte Carlo is current.
      mcMedianQ50Raw: mcRaw(mcMedianQ50),
      mcArithmeticMeanRaw: mcRaw(mcArithmeticMean),
      mcQ025Raw: mcRaw(mcQ025),
      mcQ975Raw: mcRaw(mcQ975),
      activeDistanceModel: distanceSnapshot.activeDistanceModel || null,
      distanceApplicable: distanceSnapshot.distanceApplicable ?? true,
      distanceNotApplicableReason: distanceSnapshot.distanceNotApplicableReason || null,
      activeDistanceBasis: distanceSnapshot.activeDistanceBasis || null,
      activeDistanceCountBasis: distanceSnapshot.activeDistanceCountBasis || null,
      displayedDistanceValue: Number.isFinite(distanceSnapshot.displayedDistanceValue)
        ? distanceSnapshot.displayedDistanceValue
        : null,
      displayedDistanceLabel: distanceSnapshot.displayedDistanceLabel || null,
      distanceRadial: Number.isFinite(distanceSnapshot.distanceRadial) ? distanceSnapshot.distanceRadial : null,
      distance2D: Number.isFinite(distanceSnapshot.distance2D) ? distanceSnapshot.distance2D : null,
      distance3DDisk: Number.isFinite(distanceSnapshot.distance3DDisk) ? distanceSnapshot.distance3DDisk : null,
      distance3DSphere: Number.isFinite(distanceSnapshot.distance3DSphere) ? distanceSnapshot.distance3DSphere : null,
      externalReferenceDistance: distanceSnapshot.activeDistanceBasis === 'external reference distance' && Number.isFinite(distanceSnapshot.displayedDistanceValue)
        ? distanceSnapshot.displayedDistanceValue
        : null
    });
    writeHistoryStore(store);
  } catch (e) {
    
  }
}

function buildExpectedWithinPills(count, geom, refModel = null) {
  if (!getDistanceApplicability().applicable) return null;
  if (!Number.isFinite(count) || count <= 0 || !geom || !refModel) return null;

  let modelLabel = refModel.modelLabel;
  let modelNote = '';
  let expectedAtRadius = null;

  if (refModel && refModel.isRadial && typeof buildRadialGHZDensityProfile === 'function' && typeof radialMeanWithinDistance === 'function') {
    const profile = buildRadialGHZDensityProfile();
    if (profile) {
      modelLabel = 'radial GHZ density';
      modelNote = 'Same active radial GHZ density model as the headline distance. Values are Lambda(r): the expected count inside an observer-centred search circle in the non-uniform radial GHZ profile.';
      expectedAtRadius = radius => radialMeanWithinDistance(count, profile, radius / KPC_TO_LY);
    }
  }

  if (!expectedAtRadius && refModel.comparisonModel && typeof comparisonExpectedWithin === 'function') {
    modelNote = 'The pills use the exact intersection of the observer-centred search region with the same finite comparison region used for the headline distance. The 3D disk also intersects the finite slab thickness.';
    expectedAtRadius = radius => comparisonExpectedWithin(refModel.comparisonModel, count, radius / KPC_TO_LY, geom);
  }

  if (!expectedAtRadius) return null;

  const html = [100, 200, 300, 400, 500, 1000, 2000, 3000]
    .map(radius => {
      const expected = expectedAtRadius(radius);
      const expectedFmt = expected === 0 ? '0' : expected < 0.001 ? '&lt;0.001' : fmtHuman(expected);
      const probability = Number.isFinite(expected) && expected >= 0 ? -Math.expm1(-expected) : NaN;
      const probabilityTitle = Number.isFinite(probability)
        ? `Poisson P(at least one within ${radius.toLocaleString('en-US')} ly) = ${fmtExistencePct(probability, true)}`
        : `Poisson probability unavailable for ${radius.toLocaleString('en-US')} ly`;
      return `<span class="fermi-pill" title="${probabilityTitle}"><strong>${radius.toLocaleString('en-US')} ly</strong> ${expectedFmt}</span>`;
    })
    .join('');

  return { html, modelLabel, modelNote };
}

function buildHostBreakdownHtml() {
  if (!(ADV.enabled && ADV.modules.hostChannels.enabled)) {
    return `<div class="fermi-subnote">Enable the <strong>Host Channels</strong> advanced module to surface the live G/K/M contribution split inside this panel.</div>`;
  }

  const channels = computeHostChannels(ADV.modules.spinObliquity.enabled);
  const total = channels.G + channels.K + channels.M;
  if (!Number.isFinite(total) || total <= 0) return '';

  const pills = [
    { label: 'G', value: channels.G, raw: channels.fractions.fG },
    { label: 'K', value: channels.K, raw: channels.fractions.fK },
    { label: 'M', value: channels.M, raw: channels.fractions.fM }
  ]
    .map(item => {
      const share = item.value / total;
      return `<span class="fermi-pill"><strong>${item.label}</strong> ${(share * 100).toFixed(1)}% weighted share <span style="opacity:.75;">(raw ${(item.raw * 100).toFixed(1)}%)</span></span>`;
    })
    .join('');

  return (
    `Effective host-star term <span class="bold-number">${fmtN(channels.total)}</span> is built from the weighted G/K/M channels below${ADV.modules.spinObliquity.enabled ? ' (before spin survival)' : ''}.` +
    `<div class="fermi-pill-row">${pills}</div>` +
    `<div class="fermi-subnote">M dwarfs often dominate the raw count, but activity and tidal-lock penalties can suppress their effective contribution strongly.</div>`
  );
}

function buildTopDriversHtml() {
  if (!(ADV.enabled && ADV.modules.sensitivity.enabled)) {
    return `<div class="fermi-subnote">Enable the <strong>Sensitivity</strong> module and rerun Monte Carlo to populate the top 3 ranked uncertainty drivers here.</div>`;
  }

  const drivers = SENS.compute().slice(0, 3);
  if (!drivers.length) {
    return `<div class="fermi-subnote">Sensitivity storage is empty for this state. Click Calculate once more with the module enabled to extract the dominant drivers.</div>`;
  }

  const pills = drivers
    .map((driver, idx) =>
      `<span class="fermi-pill"><strong>#${idx + 1}</strong> ${driver.label} <span style="opacity:.75;">${driver.r >= 0 ? '+' : '−'}${driver.score.toFixed(0)}</span></span>`
    )
    .join('');

  return (
    `Current tornado ranking highlights the three parameters with the largest log-space pull on <span class="bold-number">N</span>.` +
    `<div class="fermi-pill-row">${pills}</div>`
  );
}

function buildFermiGroupHtml(innerHtml, tone = 'core') {
  return (
    `<div class="fermi-group" data-tone="${tone}">` +
    innerHtml +
    `</div>`
  );
}

function buildFermiFactHtml(text) {
  return String(text || '')
    .split(/<br\s*\/?>\s*<br\s*\/?>/i)
    .map(part => part.trim())
    .filter(Boolean)
    .map(part => `<div class="fermi-fact-item">${part}</div>`)
    .join('');
}

function buildFermiNarrativeHtml(text) {
  const parts = String(text || '')
    .split(/<br\s*\/?>\s*<br\s*\/?>/i)
    .map(part => part.trim())
    .filter(Boolean);

  if (!parts.length) return '';

  const title = `<div class="fermi-narrative-title">${parts[0]}</div>`;
  const facts = parts
    .slice(1)
    .map(part => part.replace(/^\s*➤\s*/, ''))
    .map(part => `<div class="fermi-fact-item">${part}</div>`)
    .join('');

  return title + facts;
}

function renderFermiSection(section) {
  return (
    `<div class="fermi-summary-block">` +
    `<div class="fermi-summary-label">${section.label}</div>` +
    `<div class="fermi-summary-copy">${buildFermiFactHtml(section.text)}</div>` +
    `</div>`
  );
}

function getInterpretationBasis(mode = fermiMode) {
  const requestedMode = mode === 'dt' ? 'dt' : 'mc';
  const hasDeterministic = hasDeterministicCalculation && Number.isFinite(deterministicPlanets);
  const resolvedMode = requestedMode === 'dt' && hasDeterministic ? 'dt' : 'mc';
  const count = resolvedMode === 'dt' ? deterministicPlanets : mcMedianQ50;

  return {
    mode: resolvedMode,
    count: Number.isFinite(count) ? Math.max(0, count) : 0,
    label: resolvedMode === 'dt' ? 'deterministic result' : 'Monte Carlo median (q50)'
  };
}

function getDetectionPanelBasis() {
  if (distanceCalculated && fermiContexts[fermiMode]) {
    const basis = getInterpretationBasis(fermiMode);
    return {
      ...basis,
      note:
        basis.mode === 'dt'
          ? 'same count basis as the current Fermi DT view'
          : 'same count basis as the current Fermi MC view'
    };
  }

  if (simulationCompleted && Number.isFinite(mcMedianQ50)) {
    return {
      mode: 'mc',
      count: Math.max(0, mcMedianQ50),
      label: 'Monte Carlo median (q50)',
      note: 'Monte Carlo basis; run the distance context to compare with DT/MC Fermi views'
    };
  }

  if (hasDeterministicCalculation && Number.isFinite(deterministicPlanets)) {
    return {
      mode: 'dt',
      count: Math.max(0, deterministicPlanets),
      label: 'deterministic result',
      note: 'deterministic basis'
    };
  }

  return {
    mode: 'none',
    count: 0,
    label: 'not calculated',
    note: 'not calculated'
  };
}

function getUniverseScaleBasis(mode = fermiMode) {
  const basis = getInterpretationBasis(mode);
  const scenario = getScenarioState();
  const boundsDescriptor = getMonteCarloBoundsDescriptor();
  const plan = getUniverseDenominatorPlan();
  const unavailable = reason => ({
    available: false, basis, denominator: plan, perStarYield: null, scale: null, yieldInterval: null,
    label: 'Universe scaling unavailable', note: reason
  });
  if (!(plan.stars > 0) || !Number.isFinite(plan.stars)) {
    return unavailable(plan.reason || 'A positive stellar denominator is required.');
  }
  if (basis.mode === 'mc' && monteCarloYieldStats?.invalidDraws) {
    return unavailable(`${monteCarloYieldStats.invalidDraws} draws have an invalid denominator or exceed the represented total. Adjust the total or input ranges; no draws were silently discarded.`);
  }

  if (
    basis.mode === 'mc' &&
    monteCarloYieldStats &&
    monteCarloYieldStats.basis === 'per-sample-yield' &&
    monteCarloYieldStats.n > 0
  ) {
    // Use q50 here. The mean runs high on skewed multiplicative samples and would over-scale the Universe estimate.
    const yieldPoint = Number.isFinite(monteCarloYieldStats.median)
      ? monteCarloYieldStats.median
      : monteCarloYieldStats.mean;
    const scalePoint = computeUniverseScaleFromYield(yieldPoint);
    return {
      basis, available: true, denominator: plan,
      perStarYield: yieldPoint,
      scale: scalePoint,
      yieldInterval: monteCarloYieldStats,
      label: `Monte Carlo per-sample yield scaling with ${boundsDescriptor.label}`,
      note:
        `Scenario state: ${scenario.label}. Median yield ${plan.label}: ${plan.source === 'ghz' ? 'N_i / N_GHZ_i' : plan.source === 'per_star' ? 'N_i' : 'N_i / represented stars in draw i'}. This transfer to all stars is illustrative.`
    };
  }

  if (basis.mode === 'mc') return unavailable('No paired stellar denominators are available; recalculate.');
  const perStarYield = basis.count / plan.stars;
  return {
    basis, available: true, denominator: plan,
    perStarYield,
    scale: computeUniverseScaleFromYield(perStarYield),
    yieldInterval: null,
    label:
      basis.mode === 'dt'
        ? `Deterministic scenario per-star yield scaling for ${scenario.label}`
        : `Deterministic fallback per-star yield scaling for ${scenario.label}`,
    note: plan.source === 'per_star'
      ? 'This is already a per-star model yield; no second division by an inactive star-count input is applied.'
      : `This divides the count by ${fmtN(plan.stars)} stars: ${plan.label}. This transfer to all stars is illustrative.`
  };
}

function buildInterpretationHtml(mode = fermiMode) {
  if (!simulationCompleted || !distanceCalculated) return '';

  const basis = getInterpretationBasis(mode);
  const currentMode = basis.mode;
  const basisCount = basis.count;
  const basisLabel = basis.label;
  const resultSemantics = typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics()
    : { nounPlural: 'model outputs', objectPlural: 'model outputs', galaxyScoped: false };
  const resultNoun = resultSemantics.nounPlural;
  const resultObjects = resultSemantics.objectPlural || resultNoun;
  const resultWhere = resultSemantics.galaxyScoped ? ` in ${galaxyName}` : '';
  const itr = clamp(
    parseInt(byId('iterations').value || '2000', 10),
    MONTE_CARLO_ITERATIONS_MIN,
    MONTE_CARLO_ITERATIONS_MAX
  );
  const modalLabel = fmtN(mostFrequent);
  const simulationOptions = getSimulationOptions();
  const simulationSummary = describeSimulationOptions(simulationOptions);
  // Prefer the resolved config from the latest run so narrative wording matches
  // the displayed result and never goes stale when controls change pre-recalc.
  const mcNarr = (simulationCompleted && lastMonteCarloDisplayConfig) ? lastMonteCarloDisplayConfig : null;
  const narrEngineLabel = mcNarr ? mcNarr.samplingEngineLabel : simulationSummary.engineLabel;
  const narrDistributionLabel = mcNarr ? mcNarr.distributionLabel : simulationSummary.distributionLong;
  const narrCorrelationLabel = (mcNarr ? mcNarr.correlationLabel : simulationSummary.correlationLabel).toLowerCase();
  const narrBasisLabel = (mcNarr ? mcNarr.resolvedBasisLabel : simulationSummary.boundsLabel).toLowerCase();

  const bayesLabel = !astronomyOverrideMode
    ? `(scenario astronomy values; no occurrence overlay)`
    : `(${getAstronomyPriorModel().shortLabel} occurrence overlay)`;

  const population = getPopulationApplicability();
  const pAtLeastOne = population.applicable ? -Math.expm1(-Math.max(0, basisCount)) : null;
  const health = computeModelHealthSummary();
  const detection = computeDetectionFilter(basisCount);
  const distanceScenario = buildDistanceScenario(
    basisCount,
    currentMode === 'mc' ? mcQ025 : null,
    currentMode === 'mc' ? mcQ975 : null
  );
  const distanceMetrics = distanceScenario.metrics;
  const referenceDistance = Number.isFinite(distanceScenario.fermiDistance)
    ? distanceScenario.fermiDistance
    : null;
  const isExternalGalaxy = galaxyName !== 'Milky Way (MW)' && galaxyName !== 'Custom Galaxy X';
  const expectedWithinPills =
    isExternalGalaxy || distanceScenario.kind === 'external'
      ? null
      : buildExpectedWithinPills(basisCount, distanceMetrics && distanceMetrics.comparisonGeometry, distanceScenario.refModel);

  let keyTakeaway =
    `The current ${basisLabel} suggests <span class="bold-number">${fmtN(basisCount)}</span> ${resultNoun}${resultWhere}`;
  if (Number.isFinite(referenceDistance)) {
    const ref = distanceScenario.refModel;
    const label = ref?.isRadial || ref?.comparisonModel === '2d' ? 'projected 2D nearest-neighbour separation'
      : distanceScenario.kind === 'external' ? 'galaxy reference distance from Earth' : '3D nearest-neighbour distance';
    keyTakeaway +=
      `, with a ${label} of roughly <span class="bold-number">${fmtN(referenceDistance)}</span> light years`;
  }
  if (detection) {
    keyTakeaway +=
      `, while the conditional chance of at least one <strong>modelled signal arriving now</strong> from inside the independently assumed search reach H is <span class="bold-number">${fmtPct(detection.p_detect_pct)}</span>. ` +
      `This is a conditional model output under the assumed f_tx, L and H, not an empirical survey-detection probability.`;
  } else {
    keyTakeaway += '.';
    const applicability = typeof getDetectionApplicability === 'function' ? getDetectionApplicability() : { applicable: true };
    if (!applicability.applicable) keyTakeaway += ` ${applicability.reason}`;
  }

  const sections = [];

  if (currentMode === 'mc' && Number.isFinite(mcQ025) && Number.isFinite(mcQ975)) {
    keyTakeaway += `<div class="fermi-sampled-range">95% sampled model interval (q2.5 to q97.5): <strong>${fmtN(mcQ025)} to ${fmtN(mcQ975)}</strong>. This reflects the selected input distributions, not observational confidence.</div>`;
  }
  sections.push({
    label: 'Primary inference',
    text: keyTakeaway
  });

  sections.push({
    label: 'Model health',
    text:
      `<span class="fermi-health-badge ${health.level}">${health.label}</span>` +
      `${health.note}`
  });

  sections.push({
    label: 'Population and assumptions',
    text: Object.entries(getPopulationScope()).map(([key, text]) =>
      (['occurrence', 'conditioning', 'chance'].includes(key) ? '<br><br>' : ' ') + escapeHtml(text)
    ).join('')
  });

  sections.push({
    label: 'Result summary',
    text:
      currentMode === 'dt'
        ? `The deterministic calculation using the current central parameter values yields <span class="bold-number">${fmtN(basisCount)}</span> ${resultNoun}${resultWhere}.<br><br>` +
          `For reference, the latest Monte Carlo run based on ${itr.toLocaleString('en-US')} ${narrEngineLabel} draws with ${narrDistributionLabel}, ${narrCorrelationLabel}, and ${narrBasisLabel} ${bayesLabel} gives q50 median <span class="bold-number">${fmtN(mcMedianQ50)}</span> and arithmetic mean <span class="bold-number">${fmtN(mcArithmeticMean)}</span>, ` +
          `with a 95% sampled model interval of [<span class="bold-number">${fmtN(mcQ025)}</span>, <span class="bold-number">${fmtN(mcQ975)}</span>] (q2.5-q97.5; not an observational confidence interval). ` +
          `Mode estimate (linear bins): ~<span class="bold-number">${modalLabel}</span>. Sample standard deviation: <span class="bold-number">${fmtN(stdDev)}</span>.`
        : `Based on ${itr.toLocaleString('en-US')} ${narrEngineLabel} draws with ${narrDistributionLabel}, ${narrCorrelationLabel}, and ${narrBasisLabel} ${bayesLabel}, ` +
          `the model estimates <span class="bold-number">${fmtN(basisCount)}</span> ${resultNoun}${resultWhere}.<br><br>` +
          `MC arithmetic mean: <span class="bold-number">${fmtN(mcArithmeticMean)}</span>. ` +
          `95% sampled model interval: [<span class="bold-number">${fmtN(mcQ025)}</span>, ` +
          `<span class="bold-number">${fmtN(mcQ975)}</span>] (q2.5-q97.5; not an observational confidence interval). ` +
          `Mode estimate (linear bins): ~<span class="bold-number">${modalLabel}</span>. ` +
          `Sample standard deviation: <span class="bold-number">${fmtN(stdDev)}</span>.`
  });

  if (simulationEnvelope) {
    const fixedAdvanced = simulationEnvelope.coverage && simulationEnvelope.coverage.fixedActiveAdvancedControls
      ? simulationEnvelope.coverage.fixedActiveAdvancedControls
      : [];
    sections.push({
      label: 'Bounds check',
      text:
        `Two endpoint scenarios - not bounds. All lower inputs: <span class="bold-number">${fmtN(simulationEnvelope.allLower)}</span>; ` +
        `all upper inputs: <span class="bold-number">${fmtN(simulationEnvelope.allUpper)}</span>. Other combinations can produce smaller or larger results. These scenarios have no probability coverage. ` +
        (fixedAdvanced.length ? `Active advanced controls held fixed: ${fixedAdvanced.join(', ')}.` : '')
    });
  }

  sections.push(population.applicable ? {
    label: 'Existence odds',
    text:
      `Poisson probability of at least one object from this active result stage (${resultObjects}) in the modelled system under this ${currentMode === 'dt' ? 'deterministic central count' : 'Monte Carlo q50 median'}: ` +
      `<span class="bold-number">${fmtExistencePct(pAtLeastOne)}</span>.`
  } : {
    label: population.incompleteModel ? 'Incomplete model' : 'Population normalization',
    text: population.reason
  });

  if (expectedWithinPills) {
    sections.push({
      label: 'Local neighbourhood',
      text:
        `Expected ${resultObjects} inside local search radii using the active <strong>${expectedWithinPills.modelLabel}</strong> distance model:` +
        `<div class="fermi-pill-row">${expectedWithinPills.html}</div>` +
        `<div class="fermi-subnote"><strong>How to read this:</strong> the headline nearest-distance number is <em>E[D | N ≥ 1]</em>, the mean distance given at least one modelled candidate in the finite region. The pills show <em>Λ(r)</em>, the expected count inside radius <em>r</em>. <em>Λ(E[D | N ≥ 1])</em> need not equal 1. Under the Poisson assumption, P(at least one within <em>r</em>) = 1 − e<sup>−Λ(r)</sup>.</div>` +
        `<div class="fermi-subnote">${expectedWithinPills.modelNote}</div>`
    });
  }

  if (distanceScenario.kind === 'not-applicable') {
    sections.push({ label: 'Distance frame', text: distanceScenario.reason });
  } else if (distanceScenario.kind === 'sparse') {
    sections.push({
      label: 'Distance frame',
      text:
        `The expected count is below one for the current ${basisLabel}. In this sparse regime, a nearest-neighbour distance is not a stable summary, so the script suppresses that estimate and instead reports the existence probability directly.`
    });
  } else if (distanceScenario.kind === 'external') {
    sections.push({
      label: 'Distance frame',
      text:
        Number.isFinite(referenceDistance)
          ? `Current galaxy selection uses an Earth-reference distance of <span class="bold-number">${fmtN(referenceDistance)}</span> light years rather than an internal GHZ nearest-neighbour model.`
          : `Current galaxy selection uses an external Earth-reference distance instead of an internal GHZ nearest-neighbour model.`
    });
  } else if (distanceScenario.kind === 'no-model') {
    sections.push({
      label: 'Distance frame',
      text:
        `No geometric distance model is currently active, so the calculator does not show the nearest-neighbour estimate even though the current ${basisLabel} is above one.`
    });
  } else {
    const distanceLines = [
      ['Uniform finite slab: 3D GHZ disk', distanceMetrics && distanceMetrics.model3dDisk],
      ['Projected radial GHZ density (2D)', distanceMetrics && distanceMetrics.modelRadial],
      ['Uniform finite-annulus comparison: 2D GHZ annulus', distanceMetrics && distanceMetrics.model2d],
      ['Heuristic spherical-shell comparison: 3D GHZ shell', distanceMetrics && distanceMetrics.model3dSphere]
    ].filter(([, model]) => model && Number.isFinite(model.distance))
      .map(([label, model]) => `${label} <span class="bold-number">${fmtN(model.distance)}</span> ly.`);
    sections.push({
      label: 'Distance frame',
      text:
        `${distanceLines.join(' ')}<br><br>` +
        `Every internal model uses the same editable R<sub>0</sub> and annulus boundaries, with a finite-region Poisson mean distance given at least one candidate. The radial and uniform 2D curves are projected separations that omit height above the Galactic plane; the 3D disk includes the assumed slab thickness. These are geometric comparisons, not catalogue predictions. ` +
        (galaxyName === 'Custom Galaxy X' ? 'For Custom Galaxy X this internal geometry is an explicit Milky Way proxy. ' + getGalaxyXDetectionGeometryNote() : '')
    });
  }

  sections.push({
    label: 'Host-star breakdown',
    text: buildHostBreakdownHtml()
  });

  sections.push({
    label: 'Top uncertainty drivers',
    text: buildTopDriversHtml()
  });

  // Keep the overview in one group for splitFermiOverview. Independent
  // stacks prevent a long paragraph from pushing its neighbour down.
  const groups = { lead: [], result: [], scope: [], spatial: [], drivers: [], extra: [] };
  const destinations = {
    'Primary inference': 'lead',
    'Result summary': 'result',
    'Model health': 'result',
    'Population and assumptions': 'scope',
    'Existence odds': 'result',
    'Population normalization': 'result',
    'Incomplete model': 'result',
    'Local neighbourhood': 'spatial',
    'Distance frame': 'spatial',
    'Host-star breakdown': 'drivers',
    'Top uncertainty drivers': 'drivers'
  };
  for (const section of sections) {
    groups[destinations[section.label] || 'extra'].push(renderFermiSection(section));
  }
  const stack = items => '<div class="fermi-stack">' + items.join('') + '</div>';
  return buildFermiGroupHtml(groups.lead.join('') + stack(groups.result) + stack(groups.scope), 'core') +
    buildFermiGroupHtml(groups.spatial.join(''), 'spatial') +
    buildFermiGroupHtml(groups.drivers.join('') + groups.extra.join(''), 'search');
}

// The Galaxy controls own the saved settings. The result card is a live
// editor for that same assumption, never a second workspace parameter.
function syncUniverseReferenceControls() {
  const choice = byId('universe-denominator');
  const total = byId('universe-total-stars');
  if (!choice || !total) return;
  const source = getNGHZSource();
  const radial = source === 'radial_ghz_integrator';
  choice.disabled = radial;
  total.disabled = radial || choice.value === 'ghz' ||
    (choice.value === 'auto' && source === 'simple_galaxy_scaling');
  const notice = byId('universe-disk-notice');
  if (notice) notice.hidden = !radial;
}

function updateUniverseTotal(input) {
  const total = byId('universe-total-stars');
  if (!total || total.disabled) return;
  const editor = byId('universe-card-stars');
  if (input !== total) total.value = input.value;
  if (editor && input !== editor) editor.value = total.value;
  const plan = getUniverseDenominatorPlan();
  if (!plan.editable) return;
  refreshFixedUniverseYield(plan);
  const output = byId('universe-scale-result');
  if (!editor || !output) return;
  const current = getUniverseScaleBasis(fermiMode);
  editor.setAttribute('aria-invalid', String(!current.available));
  // Keep the focused input in the DOM, including while its value is blank.
  output.innerHTML = buildUniverseScaleResult(current);
}

function buildUniverseScaleHtml(mode = fermiMode) {
  if (typeof getCurrentResultSemantics === 'function' && getCurrentResultSemantics().incompleteModel) return '';
  if (!simulationCompleted || !distanceCalculated) return '';

  const universeBasis = getUniverseScaleBasis(mode);
  const plan = universeBasis.denominator;
  const editor = plan.editable
    ? `<div class="universe-editor">
         <label for="universe-card-stars">Parent population (stars)</label>
         <input type="number" id="universe-card-stars" min="1" max="1e30" step="any"
           value="${escapeHtml(byId('universe-total-stars').value)}" data-workspace-only
           aria-describedby="universe-card-hint" aria-invalid="${!universeBasis.available}">
         <button type="button" class="btn" id="universe-card-reset">Use 200 billion</button>
         <span id="universe-card-hint">Model assumption, not a census. Editing this value changes only the extrapolation.</span>
       </div>` : '';
  return `<div class="fermi-summary-block">
    <div class="fermi-summary-label">Universe scale</div>
    ${editor}
    <div class="fermi-summary-copy" id="universe-scale-result" role="status">${buildUniverseScaleResult(universeBasis)}</div>
  </div>`;
}

function buildUniverseScaleResult(universeBasis) {
  const basis = universeBasis.basis;
  const plan = universeBasis.denominator;
  if (!universeBasis.available) {
    return '<strong>Universe scale unavailable.</strong> ' + escapeHtml(universeBasis.note);
  }
  const population = plan.source === 'per_star'
    ? 'Already a yield per star. No additional division is applied.'
    : plan.source === 'disk'
      ? 'Full modelled disk: ' + fmtN(plan.stars) + ' stars, including those outside the GHZ.' +
        (basis.mode === 'mc' && getRadialSamplingPlan().total
          ? ' This is the central value. Each draw uses its own disk total.' : '')
      : (plan.source === 'ghz' ? 'Selected GHZ only' : plan.source === 'galaxy_total'
          ? 'Whole model galaxy' : 'Assumed parent population') + ': ' + fmtN(plan.stars) + ' stars.';
  const resultSemantics = typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics()
    : { nounPlural: 'model outputs', objectPlural: 'model outputs' };
  // The input may be a yield per star, but multiplying it by an assumed number
  // of stars gives an absolute total. Do not carry the per-star unit forward.
  const resultObjects = (resultSemantics.objectPlural || resultSemantics.nounPlural).replace(/ per selected star$/, '');
  const minUni = universeBasis.scale.min;
  const maxUni = universeBasis.scale.max;
  // The extrapolation spans orders of magnitude, not single-object precision.
  const fmtUniverseCount = value => {
    if (value === 0) return '0';
    if (!Number.isFinite(value)) return 'unavailable';
    const [significand, exponent] = value.toExponential(2).split('e');
    const power = Number(exponent);
    const scientific = '<span class="universe-count-scientific">' + significand + ' × 10<sup>' + power + '</sup></span>';
    if (power < 3) return scientific;
    // Expand the displayed three digits, not the unrounded floating-point estimate.
    const digits = significand.replace('.', '').padEnd(power + 1, '0');
    return scientific + ' <span class="universe-count-expanded">(≈ ' + BigInt(digits).toLocaleString('en-US') + ')</span>';
  };
  // Keep the labels and line breaks in the text, including in plain-text copies.
  const range = (title, low, high, sampled = false) =>
    `<div class="universe-range"><strong>${title}</strong>\n` +
    `<dl class="universe-endpoints">` +
    `<div><dt>Lower${sampled ? ' (2.5th yield percentile)' : ''}:</dt> <dd class="bold-number">${fmtUniverseCount(low)}</dd></div>\n` +
    `<div><dt>Upper${sampled ? ' (97.5th yield percentile)' : ''}:</dt> <dd class="bold-number">${fmtUniverseCount(high)}</dd></div>\n` +
    '</dl></div>';
  const interval = universeBasis.yieldInterval;
  const intervalText = interval?.n
    ? range('Combined span: yield percentiles and stellar-count endpoints', interval.scaleP025.min, interval.scaleP975.max, true) +
      '<p>This combined span is not a 95% confidence interval.</p>\n'
    : '';
  const sourceLinks =
    `<div class="universe-source-row">` +
    `<span class="universe-source-label">Star-count basis:</span>` +
    `<a class="universe-source-link" href="https://www.esa.int/Science_Exploration/Space_Science/How_many_stars_are_there_in_the_Universe" rel="noopener noreferrer" target="_blank">ESA <i class="fas fa-external-link-alt" aria-hidden="true"></i></a>` +
    `<a class="universe-source-link" href="https://science.nasa.gov/universe/stars/" rel="noopener noreferrer" target="_blank">NASA <i class="fas fa-external-link-alt" aria-hidden="true"></i></a>` +
    `<a class="universe-source-link" href="https://doi.org/10.1046/j.1365-8711.2003.06826.x" rel="noopener noreferrer" target="_blank">Liske et al. 2003 / Driver IAU 2003 extrapolation <i class="fas fa-external-link-alt" aria-hidden="true"></i></a>` +
    `<a class="universe-source-link" href="https://arxiv.org/abs/1009.5992" rel="noopener noreferrer" target="_blank">van Dokkum & Conroy 2010 <i class="fas fa-external-link-alt" aria-hidden="true"></i></a>` +
    `<a class="universe-source-link" href="https://arxiv.org/abs/1607.03909" rel="noopener noreferrer" target="_blank">Conselice et al. 2016 <i class="fas fa-external-link-alt" aria-hidden="true"></i></a>` +
    `</div>`;

  return (
    `<strong>${population}</strong>\n` +
      `<p>Estimated number of ${resultObjects} in the observable universe, under the model's assumptions.</p>\n` +
      `<p>Observable-universe star-count scaling for 10<sup>22</sup> to 10<sup>24</sup> stars.</p>\n` +
      range('Central estimate: ' + basis.label, minUni, maxUni) +
      intervalText +
      `<p>${universeBasis.label}. ${universeBasis.note}</p>\n` +
      `<p>This illustrative extrapolation is not a direct census. It does not model galaxy type, cosmic epoch, metallicity evolution, or low-mass-star uncertainties.</p>\n` +
      sourceLinks
  );
}

// The two curves are differential model counts, divided by the input disk-star count.
// Their areas over radius equal 100% (whole disk) and 100% × N_weighted / N_total (GHZ).
// Sample points only draw the curves; the exact integrated shares below come from the core.
function renderRadialGHZProfilePlot(details) {
  const host = byId('ghz-profile-plot');
  const caption = byId('ghz-profile-caption');
  if (!host || !caption || host.clientWidth < 1) return;

  const Rd = Math.max(0.1, pf('adv_scale_length', 2.6));
  const Rmax = details.supportKpc;
  const Rin = details.innerKpc;
  const Rout = details.outerKpc;
  const metThresh = pf('adv_met_thresh', -1);
  const R0 = getDistanceObserverRadiusKpc();
  const support = getStellarDiskSupport();
  const densityProfile = getActiveGalacticDensityProfile();
  const supportMass = getStellarDiskMass(support.minKpc, Rmax, Rd);
  if (!(details.N_total > 0 && supportMass > 0 && Rmax > 0 && [details.N_total, details.N_geometric, details.N_weighted, Rd, Rmax, Rin, Rout, metThresh, supportMass].every(Number.isFinite))) {
    host.textContent = 'Enter a positive, finite disk-star count and valid radial parameters to draw the profile.';
    caption.textContent = '';
    return;
  }

  const width = Math.min(640, Math.round(host.clientWidth));
  const height = 244;
  const left = 42, right = 10, top = 15, bottom = 197;
  const plotWidth = width - left - right;
  const plotHeight = bottom - top;
  const base = R => R < support.minKpc ? 0 : 100 * 2 * Math.PI * R * getStellarSurfaceDensity(R, Rd) / supportMass;
  const peak = densityProfile ? Math.max(...Array.from({ length: 201 }, (_, i) => base(Rmax * i / 200))) : base(Math.min(Rd, Rmax));
  const order = Math.pow(10, Math.floor(Math.log10(peak)));
  const scaledPeak = peak / order;
  const yTop = (scaledPeak <= 1 ? 1 : scaledPeak <= 2 ? 2 : scaledPeak <= 5 ? 5 : 10) * order;
  const x = R => left + (R / Rmax) * plotWidth;
  const y = value => bottom - Math.min(1, value / yTop) * plotHeight;
  const xy = (R, value) => `${x(R).toFixed(2)} ${y(value).toFixed(2)}`;
  const weighted = R => base(R) * radialGHZMetallicityWeight(R, metThresh) * radialGHZSupernovaSurvival(R);
  const diskPath = Array.from({ length: 201 }, (_, i) => {
    const R = Rmax * i / 200;
    return `${i ? 'L' : 'M'} ${xy(R, base(R))}`;
  }).join(' ');
  const weightedLinePath = Rin < Rout
    ? Array.from({ length: 101 }, (_, i) => {
      const R = Rin + (Rout - Rin) * i / 100;
      return `${i ? 'L' : 'M'} ${xy(R, weighted(R))}`;
    }).join(' ')
    : '';
  const weightedFillPath = weightedLinePath ? `M ${xy(Rin, 0)} ${weightedLinePath.replace(/^M /, 'L ')} L ${xy(Rout, 0)} Z` : '';
  const ticks = [0, 0.5, 1].map(fraction => {
    const v = fraction * yTop;
    const label = v === 0 ? '0' : v >= 1 ? Number(v.toPrecision(3)).toString() : Number(v.toPrecision(2)).toString();
    return `<line class="ghz-plot-grid" x1="${left}" y1="${y(v).toFixed(2)}" x2="${width - right}" y2="${y(v).toFixed(2)}"/><text class="ghz-plot-tick" x="${left - 7}" y="${(y(v) + 4).toFixed(2)}" text-anchor="end">${label}</text>`;
  }).join('');
  const xTicks = Array.from({ length: 5 }, (_, i) => {
    const R = Rmax * i / 4;
    const label = Number(R.toFixed(1)).toString();
    return `<line class="ghz-plot-grid" x1="${x(R).toFixed(2)}" y1="${top}" x2="${x(R).toFixed(2)}" y2="${bottom}"/><text class="ghz-plot-tick" x="${x(R).toFixed(2)}" y="${bottom + 17}" text-anchor="middle">${label}</text>`;
  }).join('');
  const observerLine = R0 <= Rmax
    ? `<line class="ghz-plot-observer" x1="${x(R0).toFixed(2)}" y1="${top}" x2="${x(R0).toFixed(2)}" y2="${bottom}"/>`
    : '';
  const desc = `${densityProfile ? densityProfile.label + ' on the modelled 3-20 kpc disk' : 'Illustrative exponential disk from zero to ' + Rmax.toFixed(1) + ' kiloparsecs'}. The fixed GHZ annulus runs from ${Rin.toFixed(1)} to ${Rout.toFixed(1)} kiloparsecs. The observer is at ${R0.toFixed(1)} kiloparsecs. Geometric share ${(100 * details.N_geometric / details.N_total).toFixed(2)} percent; weighted share ${(100 * details.N_weighted / details.N_total).toFixed(2)} percent.`;
  host.innerHTML = `<svg role="img" aria-labelledby="ghz-plot-title ghz-plot-desc" viewBox="0 0 ${width} ${height}"><title id="ghz-plot-title">Modelled disk and weighted Galactic habitable zone radial profiles</title><desc id="ghz-plot-desc">${desc}</desc>` +
    `<rect class="ghz-plot-band" x="${x(Rin).toFixed(2)}" y="${top}" width="${(x(Rout) - x(Rin)).toFixed(2)}" height="${plotHeight}"/>` +
    ticks + xTicks +
    `<path class="ghz-plot-weighted-fill" d="${weightedFillPath}"/><path class="ghz-plot-disk" d="${diskPath}"/><path class="ghz-plot-weighted" d="${weightedLinePath}"/>` +
    `<line class="ghz-plot-boundary" x1="${x(Rin).toFixed(2)}" y1="${top}" x2="${x(Rin).toFixed(2)}" y2="${bottom}"/><line class="ghz-plot-boundary" x1="${x(Rout).toFixed(2)}" y1="${top}" x2="${x(Rout).toFixed(2)}" y2="${bottom}"/>` + observerLine +
    `<text class="ghz-plot-axis-label" x="${(left + plotWidth / 2).toFixed(2)}" y="${height - 5}" text-anchor="middle">Galactocentric radius (kpc)</text></svg>`;
  const share = n => n === 0 ? '0' : n >= 0.01 ? n.toFixed(2) : n.toExponential(2);
  caption.textContent = `Fixed ${Rin.toFixed(1)}-${Rout.toFixed(1)} kpc annulus: ${share(100 * details.N_geometric / details.N_total)}% of modelled disk stars lie inside it; the weighted GHZ count is ${share(100 * details.N_weighted / details.N_total)}% of the input total. The radial nearest-distance model reads these boundaries even when the integrator is off, with observer radius R0 = ${R0.toFixed(1)} kpc from the visible distance observer control. The curves describe a static heuristic model, not observed star positions; observational and model uncertainty are not shown.`;
  if (densityProfile) caption.textContent += ` Applied profile: ${densityProfile.label}. Input total normalizes only the 3-20 kpc disk; the central bulge and halo are excluded. ${densityProfile.transferAssumption} ${densityProfile.validity}`;
}

function refreshAdvancedInlineNotes() {
  const volNote = byId('adv-vol-note');
  if (volNote) {
    volNote.textContent = `Combined water term = ${(clamp01(pf('adv_f_vol_del')) * clamp01(pf('adv_f_wat_ret'))).toFixed(3)}`;
  }

  const longNote = byId('adv-long-note');
  if (longNote) {
    longNote.textContent = `Combined geodynamic term = ${(clamp01(pf('adv_f_tect')) * clamp01(pf('adv_f_radio')) * clamp01(pf('adv_f_clim'))).toFixed(4)}`;
  }

  const ghzNote = byId('adv-ghz-result');
  if (ghzNote) {
    const details = computeRadialGHZDetails();
    ghzNote.textContent = getGalacticDensityConfigurationError() || getGalaxyXDiskError(details.outerKpc) ||
      (!Number.isFinite(readRadialBins()) ? RADIAL_BINS_ERROR : '') ||
      `Computed N_GHZ = ${fmtN(details.N_GHZ)} weighted stars / GHZ = ${details.innerKpc.toFixed(1)}~${details.outerKpc.toFixed(1)} kpc. ` +
      `Geometric disk stars in the annulus ${fmtN(details.N_geometric)} (before host-star selection) × metallicity weight ${formatRadialGHZFactor(details.metallicityFactor)} × supernova-survival weight ${formatRadialGHZFactor(details.snSurvivalFactor)} (heuristic model weights).`;
    renderRadialGHZProfilePlot(details);
  }
  renderDistanceObserverNote();
  renderSharedRadialGeometryPointer();
  renderGalaxyAnnulusSelector();
}

// The Radial GHZ Integrator card points to the shared radial geometry under Galaxy Settings and
// repeats its current values, so the integrator's inputs stay visible from the module.
function renderSharedRadialGeometryPointer() {
  const target = byId('adv-ghz-shared-values');
  if (!target) return;
  const g = getRadialDistanceGeometry();
  const fmt = (v, digits) => (Number.isFinite(v) ? v.toFixed(digits) : '?');
  const metThreshold = pf('adv_met_thresh', -1);
  target.textContent =
    `${fmt(g.innerKpc, 1)}-${fmt(g.outerKpc, 1)} kpc, R_d ${fmt(pf('adv_scale_length', 2.6), 1)} kpc, [Fe/H] ≥ ${metThreshold < 0 ? '−' + fmt(-metThreshold, 1) : fmt(metThreshold, 1)}`;
}

// The annulus picture is a view of the existing shared controls, not a second geometry model.
function renderGalaxyAnnulusSelector() {
  syncUniverseReferenceControls();
  const svg = byId('galaxy-annulus-map');
  if (!svg || typeof svg.setAttribute !== 'function') return;
  const g = getRadialDistanceGeometry();
  const profileError = getGalacticDensityConfigurationError() || getGalaxyXDiskError(g.outerKpc);
  const readout = byId('galaxy-annulus-readout');
  const note = byId('galaxy-annulus-source-note');
  const warning = byId('radial-boundary-warning');
  const shapeError = readRadialShape().error;
  for (const id of ['adv_scale_length', 'adv_met_thresh']) {
    const field = byId(id);
    field?.setAttribute?.('aria-invalid', String(!!shapeError && !field.disabled && (!field.value || !field.validity?.valid)));
  }
  if (warning) {
    warning.hidden = !profileError && !g.reversed;
    warning.textContent = profileError || (g.reversed ? 'The radii were entered in reverse order. The smaller radius is used as the inner boundary.' : '');
  }
  for (const kind of ['inner', 'outer']) {
    byId(`adv_ghz_${kind}`)?.setAttribute?.('aria-invalid', String(!!profileError && (!shapeError || !!g.error)));
    const range = byId(`galaxy-annulus-${kind}-range`);
    if (range) range.disabled = !!g.error;
  }
  // Hide only the invalid overlay. Never feed NaN to SVG or draw a fallback ring.
  for (const part of ['band', 'inner-edge', 'outer-edge', 'inner-handle', 'outer-handle']) {
    byId(`galaxy-annulus-${part}`)?.setAttribute?.('visibility', g.error ? 'hidden' : 'visible');
  }
  if (g.error) {
    if (readout) readout.textContent = 'Invalid annulus';
    if (note) note.textContent = g.error;
    for (const kind of ['inner', 'outer']) {
      const output = byId(`galaxy-annulus-${kind}-value`);
      if (output) output.textContent = '-';
    }
    if (typeof renderGalacticDataSourceUi === 'function') renderGalacticDataSourceUi();
    return;
  }
  const boundaries = { inner: g.innerKpc, outer: g.outerKpc };
  const scale = 5;
  const set = (id, values) => {
    const node = byId(id);
    if (node) Object.entries(values).forEach(([name, value]) => node.setAttribute(name, String(value)));
  };
  set('galaxy-annulus-band', { r: scale * (g.innerKpc + g.outerKpc) / 2, 'stroke-width': scale * (g.outerKpc - g.innerKpc) });
  set('galaxy-annulus-inner-edge', { r: scale * g.innerKpc });
  set('galaxy-annulus-outer-edge', { r: scale * g.outerKpc });
  ['inner', 'outer'].forEach(kind => {
    const value = boundaries[kind];
    const sign = kind === 'inner' ? -1 : 1;
    const offset = scale * value / Math.sqrt(2);
    const min = kind === 'inner' ? 0 : Math.min(30, g.innerKpc + 0.1);
    const max = kind === 'inner' ? Math.min(20, Math.max(0, g.outerKpc - 0.1)) : 30;
    set(`galaxy-annulus-${kind}-handle`, {
      transform: `translate(${180 + sign * offset} ${180 + sign * offset})`,
      'aria-valuenow': value.toFixed(1), 'aria-valuetext': `${value.toFixed(1)} kiloparsecs`,
      'aria-valuemin': min.toFixed(1), 'aria-valuemax': max.toFixed(1)
    });
    const range = byId(`galaxy-annulus-${kind}-range`);
    if (range) { range.min = String(min); range.max = String(max); range.value = value.toFixed(1); }
    const output = byId(`galaxy-annulus-${kind}-value`);
    if (output) output.textContent = value.toFixed(1);
  });
  if (readout) readout.textContent = `${g.innerKpc.toFixed(1)}-${g.outerKpc.toFixed(1)} kpc - width ${(g.outerKpc - g.innerKpc).toFixed(1)} kpc`;
  set('galaxy-annulus-observer', { transform: `translate(${180 + scale * g.observerKpc} 180)` });
  const radial = getNGHZSource() === 'radial_ghz_integrator';
  const densityProfile = getActiveGalacticDensityProfile();
  const scaleControl = byId('adv_scale_length');
  if (scaleControl) {
    scaleControl.disabled = !!densityProfile;
    scaleControl.title = densityProfile ? 'The selected imported profile replaces this exponential scale length.' : '';
  }
  const totalLabel = byId('galactic-normalization-label');
  if (totalLabel) totalLabel.textContent = densityProfile ? 'Assumed stars on the 3-20 kpc disk' : 'Stars on the modelled disk';
  const modelNote = byId('radial-density-model-note');
  if (modelNote) modelNote.textContent = densityProfile
    ? `${densityProfile.label}. The input total is an adopted number of stars on the modelled 3-20 kpc disk, not the survey catalogue total. The published spatial shape is used conditionally; R_d is not used. ${densityProfile.transferAssumption} ${densityProfile.validity}`
    : 'Computes expected N_GHZ by integrating an exponential stellar disk with 2π R Σ(R) dR. The reference total is normalized over 0-30 kpc, independently of the selected annulus and scale length. No bulge, bar or halo is modelled.';
  const count = byId('galaxy-annulus-count');
  if (count) count.checked = radial;
  if (note) {
    const current = getEffectiveNGHZ();
    const selected = isResearchFilterEnabled('N_GHZ');
    const sourceText = radial
      ? `This annulus supplies N_GHZ = ${fmtN(current.value)} weighted stars from the radial disk model.`
      : `N_GHZ = ${fmtN(current.value)} is set by ${getNGHZSource() === 'manual_raw_N_GHZ' ? 'the manual star-count field' : 'Galaxy X scaling'} and stays fixed when the ring moves. Enable the star-count option to integrate this region.`;
    const selectionNote = selected ? '' : ADV.enabled && ADV.modules.radialGHZ.enabled
      ? ' The Stars in GHZ card is excluded, but the selected Radial GHZ Integrator supplies the star-count term.'
      : ' The Stars in GHZ card is excluded, so this count is not currently multiplied into the result.';
    note.textContent = profileError || `The annulus always updates the shared distance geometry. ${sourceText}${selectionNote}` +
      (densityProfile ? ` Applied density: ${densityProfile.label}; input total refers to the 3-20 kpc disk. The catalogue inventory is not the normalization.` : '') +
      ' The galaxy is an AI-generated illustration, not observed star positions.';
  }
  if (typeof renderGalacticDataSourceUi === 'function') renderGalacticDataSourceUi();
}

function selectGalacticDataSource(id) {
  if (!['gaia', 'vvv', 'twomass', 'apogee'].includes(id)) return null;
  selectedGalacticDataSource = id;
  const profile = globalThis.GalacticDensityProfiles?.getProfile(id);
  const g = getRadialDistanceGeometry();
  if (profile && !g.error && g.innerKpc >= 3 && g.outerKpc <= 20) {
    const changed = appliedGalacticDensitySource !== id || !ADV.enabled || !ADV.modules.radialGHZ.enabled;
    appliedGalacticDensitySource = id;
    ADV.modules.radialGHZ.enabled = true;
    ADV.enabled = true;
    syncAdvancedModuleCardUi('radialGHZ');
    if (changed) invalidateScenarioResults();
    refreshAdvancedInlineNotes();
    renderResearchEquation();
  } else {
    renderGalaxyAnnulusSelector();
  }
  return getGalacticDataSourceState();
}

function restoreGalacticReferenceDensity() {
  const changed = !!appliedGalacticDensitySource;
  resetGalacticDataSourceSelection();
  if (changed) invalidateScenarioResults();
  refreshAdvancedInlineNotes();
  renderResearchEquation();
}
globalThis.selectGalacticDataSource = selectGalacticDataSource;
globalThis.restoreGalacticReferenceDensity = restoreGalacticReferenceDensity;

function initGalaxyAnnulusSelector() {
  const svg = byId('galaxy-annulus-map');
  if (!svg || svg.dataset.annulusBound === 'true') return;
  svg.dataset.annulusBound = 'true';
  const writeBoundary = (kind, value) => {
    if (!Number.isFinite(value)) return;
    const g = getRadialDistanceGeometry();
    const inner = kind === 'inner' ? clamp(value, 0, Math.min(20, Math.max(0, g.outerKpc - 0.1))) : g.innerKpc;
    const outer = kind === 'outer' ? clamp(value, Math.min(30, inner + 0.1), 30) : g.outerKpc;
    [['adv_ghz_inner', inner], ['adv_ghz_outer', outer]].forEach(([id, number]) => {
      const field = byId(id);
      const next = number.toFixed(1);
      if (field && (field.value === '' || Number(field.value) !== Number(next))) {
        field.value = next;
        field.dispatchEvent(new Event('input', { bubbles: true }));
      }
    });
    renderGalaxyAnnulusSelector();
  };
  ['inner', 'outer'].forEach(kind => {
    const range = byId(`galaxy-annulus-${kind}-range`);
    range?.addEventListener('input', () => writeBoundary(kind, Number(range.value)));
    byId(`galaxy-annulus-${kind}-handle`)?.addEventListener('keydown', event => {
      const g = getRadialDistanceGeometry();
      let value = kind === 'inner' ? g.innerKpc : g.outerKpc;
      if (event.key === 'Home') value = kind === 'inner' ? 0 : g.innerKpc + 0.1;
      else if (event.key === 'End') value = kind === 'inner' ? Math.min(20, g.outerKpc - 0.1) : 30;
      else if (['ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowDown', 'PageUp', 'PageDown'].includes(event.key)) {
        const up = ['ArrowRight', 'ArrowUp', 'PageUp'].includes(event.key);
        value += (up ? 1 : -1) * (event.shiftKey || event.key.startsWith('Page') ? 1 : 0.1);
      } else return;
      event.preventDefault();
      writeBoundary(kind, value);
    });
  });
  let drag = null;
  const move = event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    const matrix = svg.getScreenCTM();
    if (!matrix) return;
    const point = svg.createSVGPoint();
    point.x = event.clientX; point.y = event.clientY;
    const local = point.matrixTransform(matrix.inverse());
    writeBoundary(drag.kind, Math.hypot(local.x - 180, local.y - 180) / 5);
    event.preventDefault();
  };
  svg.addEventListener('pointerdown', event => {
    const handle = event.target.closest?.('[data-annulus-boundary]');
    if (!handle || event.button > 0) return;
    drag = { kind: handle.dataset.annulusBoundary, pointerId: event.pointerId };
    handle.focus?.({ preventScroll: true });
    svg.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  svg.addEventListener('pointermove', move);
  const stop = event => {
    if (!drag || event.pointerId !== drag.pointerId) return;
    if (svg.hasPointerCapture(event.pointerId)) svg.releasePointerCapture(event.pointerId);
    drag = null;
  };
  svg.addEventListener('pointerup', stop);
  svg.addEventListener('pointercancel', stop);
  svg.addEventListener('lostpointercapture', () => { drag = null; });
  byId('galaxy-annulus-count')?.addEventListener('change', event => {
    ADV.modules.radialGHZ.enabled = event.currentTarget.checked;
    if (!event.currentTarget.checked && isGalaxySettingsEnabled && galaxyScalingMode === 'radial') applyGalaxyScalingModeUI('manual');
    ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
    syncAdvancedModuleCardUi('radialGHZ');
    invalidateScenarioResults();
    refreshAdvancedInlineNotes();
  });
  renderGalaxyAnnulusSelector();
}

function refreshRadialDistanceGeometryUi() {
  renderDistanceObserverNote();
  if (ADV.modules.radialGHZ.enabled) renderRadialGHZProfilePlot(computeRadialGHZDetails());
  renderGalaxyAnnulusSelector();
}

function detectionBoundarySourceLabel(source) {
  if (source === 'shared_radial_slab') return 'shared radial density and finite disk thickness';
  if (source === 'active_radial_ghz_boundaries') return 'active adjustable radial GHZ boundaries';
  if (source === 'milky_way_radial_boundaries') return 'Milky Way radial GHZ reference boundaries';
  if (source === 'galaxy_radial_count_boundaries') return 'shared radial GHZ boundaries for Galaxy X (transferred Milky Way model)';
  return 'diameter-scaled annulus proxy for this galaxy';
}

function getGalaxyXDetectionGeometryNote() {
  if (getDetectionGeometry().source === 'detection_radial_3d') return 'SETI uses the shared radial density and Galaxy X thickness as a geometric proxy.';
  return getDetectionGeometry().boundarySource === 'galaxy_diameter_fractions'
    ? 'The separate uniform 2D detection scenario uses a diameter-scaled annulus proxy.'
    : 'The separate uniform 2D detection scenario uses the same shared radial annulus as the candidate count, a Milky Way-style transfer without Galaxy X calibration.';
}

function galaxyXObserverWarning() {
  const radius = isGalaxySettingsEnabled && rawNumber('galaxy-diameter') / (2 * KPC_TO_LY);
  const observer = getDistanceObserverRadiusKpc();
  return radius > 0 && observer > radius
    ? ` Warning: R0 = ${observer.toFixed(1)} kpc places the observer outside the Galaxy X disk (radius ${radius.toFixed(3)} kpc).`
    : '';
}

// States which observer radius and annuli the distance comparisons and detection model use.
function renderDistanceObserverNote() {
  const thickness = byId('galaxy-thickness');
  const thicknessError = getGalaxyXThicknessError();
  thickness?.setCustomValidity?.(thicknessError);
  thickness?.setAttribute?.('aria-invalid', String(!!thicknessError));
  const thicknessAlert = byId('galaxy-thickness-error');
  if (thicknessAlert) thicknessAlert.textContent = thicknessError;
  const note = byId('distance-observer-note');
  if (!note) return;
  const g = getRadialDistanceGeometry();
  const diskError = getGalaxyXDiskError(g.outerKpc);
  if (g.error || diskError) {
    note.textContent = (g.error || 'Radial distances unavailable. ' + diskError) + galaxyXObserverWarning();
    note.classList.add('distance-observer-warning');
    return;
  }
  const d = getDetectionGeometry();
  note.textContent =
    `R0 = ${g.observerKpc.toFixed(1)} kpc is used by the radial and finite comparison distance models and by the separate ${d.source === 'detection_radial_3d' ? 'weighted 3D' : 'uniform 2D'} detection model. ` +
    `The distance models use the radial GHZ annulus ${g.innerKpc.toFixed(1)}-${g.outerKpc.toFixed(1)} kpc. ` +
    `Detection uses ${d.innerKpc.toFixed(1)}-${d.outerKpc.toFixed(1)} kpc (${detectionBoundarySourceLabel(d.boundarySource)}). ` +
    `The 8.0 kpc default is a rounded model reference; GRAVITY Collaboration 2019 measured about 8.18 kpc.` +
    (g.observerOutsideAnnulus || d.observerOutsideAnnulus ? ' Warning: R0 lies outside at least one annulus, leaving an empty distance gap.' : '') + galaxyXObserverWarning();
  note.classList.toggle('distance-observer-warning', g.observerOutsideAnnulus || d.observerOutsideAnnulus);
}

function formatRadialGHZFactor(value) {
  if (value > 0 && value < 0.0001) return value.toExponential(3);
  return Number.isFinite(value) ? value.toFixed(4) : '-';
}

function initAdvancedPanel() {
  initFilterWorkspaceLayout();
  captureAdvancedControlDefaults();
  initGalaxyAnnulusSelector();
  const options = byId('adv-options');
  if (options) options.style.display = 'block';

  Object.keys(ADV.modules).forEach(key => {
    const toggle = byId('toggle-' + key);
    const header = toggle ? toggle.closest('.adv-module-header') : null;

    if (toggle && header) {
      syncAdvancedModuleCardUi(key);
      const toggleModule = () => {
        // The joint prior changes the identity of the rocky partner. An
        // omission accepted for one pair is not consent for the other.
        if (key === 'radiusValley') confirmedOverlaps.delete('OVERLAP_ROCKY_CHNOPS');
        ADV.modules[key].enabled = !ADV.modules[key].enabled;
        ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
        if (key === 'radialGHZ' && isGalaxySettingsEnabled && !ADV.modules[key].enabled) {
          applyGalaxyScalingModeUI('manual');
        }
        syncAdvancedModuleCardUi(key);

        invalidateResults();
        refreshAdvancedInlineNotes();
        renderResearchEquation();

        if (key === 'ard' && ADV.modules[key].enabled) computeARD();
        if (key === 'temporal' && ADV.modules[key].enabled) computeTemporal();
        if (key === 'sensitivity' && ADV.modules[key].enabled) {
          SENS.render('adv-tornado-container');
        }
      };
      header.addEventListener('click', toggleModule);
      header.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          toggleModule();
        }
      });
    }
  });

  [
    'adv_f_vol_del',
    'adv_f_wat_ret',
    'adv_f_tect',
    'adv_f_radio',
    'adv_f_clim',
    'adv_N_total_stars',
    'adv_scale_length',
    'adv_ghz_inner',
    'adv_ghz_outer',
    'adv_met_thresh',
    'adv_radial_bins'
  ].forEach(id => {
    const el = byId(id);
    if (el) {
      el.addEventListener('input', refreshAdvancedInlineNotes);
    }
  });

  ['adv_ard_mass', 'adv_ard_age'].forEach(id => {
    const el = byId(id);
    if (el) {
      el.addEventListener('input', () => {
        if (ADV.modules.ard.enabled) computeARD();
      });
    }
  });

  if (byId('adv_ard_atm')) {
    byId('adv_ard_atm').addEventListener('change', () => {
      if (ADV.modules.ard.enabled) computeARD();
    });
  }

  if (byId('adv_temporal_R')) {
    byId('adv_temporal_R').addEventListener('input', () => {
      if (ADV.modules.temporal.enabled) computeTemporal();
    });
  }

  if (byId('distance-observer-R')) {
    byId('distance-observer-R').addEventListener('input', refreshRadialDistanceGeometryUi);
  }

  refreshAdvancedInlineNotes();
  window.addEventListener('resize', () => {
    if (ADV.modules.radialGHZ.enabled) renderRadialGHZProfilePlot(computeRadialGHZDetails());
  });
  renderResearchEquation();
}

function syncAdvancedModuleCardUi(key) {
  const module = ADV.modules[key];
  if (key === 'radialGHZ' && isGalaxySettingsEnabled && module.enabled) applyGalaxyScalingModeUI('radial');
  const toggle = byId('toggle-' + key);
  const body = byId('body-' + key);
  const header = toggle ? toggle.closest('.adv-module-header') : null;
  if (!module || !toggle || !header) return;

  header.setAttribute('role', 'switch');
  header.setAttribute('tabindex', '0');
  header.setAttribute('aria-checked', module.enabled ? 'true' : 'false');
  header.setAttribute(
    'aria-label',
    `${module.enabled ? 'Remove' : 'Add'} ${module.label} ${module.enabled ? 'from' : 'to'} the research model`
  );
  header.classList.toggle('filter-selected', module.enabled);
  toggle.classList.toggle('enabled', module.enabled);
  if (body) body.style.display = module.enabled ? 'block' : 'none';

  let status = header.querySelector('.adv-module-status');
  if (!status) {
    status = document.createElement('span');
    status.className = 'adv-module-status';
    const badge = header.querySelector('.adv-module-badge');
    if (badge && typeof header.insertBefore === 'function') header.insertBefore(status, badge);
    else header.appendChild(status);
  }
  status.textContent = module.enabled ? 'Selected' : 'Add filter';
}

function initializePrimaryResearchWorkspace() {
  const primaryFilters = new Set(PRIMARY_RESEARCH_FILTER_IDS);
  if (typeof RESEARCH_FILTER_DEFINITIONS !== 'undefined') {
    RESEARCH_FILTER_DEFINITIONS.forEach(definition => {
      setResearchFilterEnabled(definition.id, primaryFilters.has(definition.id));
    });
  }
  resetAdvancedStateToDefaults();
  syncResearchFilterUi();
}

function renderHistory() {
  const tbody = byId('history-body');
  if (!tbody) return;

  const hist = readHistoryStore().items;
  const compare = byId('history-comparison');
  if (compare) {
    const [a, b] = hist.slice(-2);
    compare.textContent = 'Save two calculations to compare their medians.';
    if (a && b) {
      const both = [a, b].every(e => e.resultStage && Number.isFinite(e.mcMedianQ50Raw) && e.mcState === 'current');
      const comparable = both && a.resultStage === b.resultStage && a.galaxy === b.galaxy &&
        !a.resultStage.startsWith('exploratory-') && a.mcMedianQ50Raw > 0;
      const change = comparable ? 100 * (b.mcMedianQ50Raw / a.mcMedianQ50Raw - 1) : null;
      const terms = e => Array.isArray(e.activeTerms) ? e.activeTerms : [];
      const added = terms(b).filter(key => !terms(a).includes(key));
      const removed = terms(a).filter(key => !terms(b).includes(key));
      compare.textContent = 'Last two runs - ' +
        (Number.isFinite(change) ? 'Median change: ' + fmtN(change) + '% (' + b.resultUnit + '). ' :
          'No relative change: a common population, galaxy and positive baseline median are required. ') +
        (added.length ? 'Added: ' + added.join(', ') + '. ' : '') +
        (removed.length ? 'Removed: ' + removed.join(', ') + '. ' : '') +
        'Differences also reflect sampling and changed assumptions.';
    }
  }

  tbody.innerHTML = '';

  if (!hist.length) {
    const row = document.createElement('tr');
    const cell = document.createElement('td');
    cell.colSpan = 7;
    cell.style.textAlign = 'center';
    cell.style.color = 'var(--text-dim)';
    cell.style.padding = '16px';
    cell.textContent = 'No saved simulations yet.';
    row.appendChild(cell);
    tbody.appendChild(row);
    return;
  }

  const shortBasisLabel = basis => {
    switch (basis) {
      case MONTE_CARLO_BASIS_MODES.presetLocal: return 'Baseline-local';
      case MONTE_CARLO_BASIS_MODES.modifiedPresetLocal: return 'Research-local';
      case MONTE_CARLO_BASIS_MODES.customInput: return 'Custom input';
      case MONTE_CARLO_BASIS_MODES.globalEnvelope: return 'Global envelope';
      default: return null;
    }
  };

  hist
    .slice()
    .reverse()
    .forEach(e => {
      const r = document.createElement('tr');
      const distanceText = e.displayedDistanceValue !== null && e.displayedDistanceValue !== undefined
        ? `${Number.isFinite(e.displayedDistanceValue) ? fmtN(e.displayedDistanceValue) : e.displayedDistanceValue} ly (${e.activeDistanceModel || e.displayedDistanceLabel || 'distance'})`
        : (e.activeDistanceBasis || e.distance2D || 'N/A');

      // Plain text cells.
      [e.date, e.scenario, e.galaxy].forEach((value, index) => {
        const cell = document.createElement('td');
        cell.textContent = String(value);
        if (index === 1 && Number.isFinite(e.moonTiltDependencePercent)) {
          const assumption = document.createElement('div');
          assumption.style.fontSize = '10px';
          assumption.style.color = 'var(--text-dim)';
          assumption.textContent = `Moon-tilt dependence: ${e.moonTiltDependencePercent}% assumed`;
          cell.appendChild(assumption);
        }
        r.appendChild(cell);
      });

      // MC q50 cell, with the active engine · basis folded in beneath the value.
      const mcCell = document.createElement('td');
      const mcValue = document.createElement('div');
      mcValue.textContent = String(Number.isFinite(e.mcMedianQ50Raw) ? fmtN(e.mcMedianQ50Raw) : (e.mcMedianQ50 ?? e.average)) +
        (e.resultUnit ? ' ' + e.resultUnit : '') + (Number.isInteger(e.seed) ? ' - seed ' + e.seed : '');
      mcCell.appendChild(mcValue);
      if (e.mcConfig && e.mcConfig.shortEngineLabel) {
        const method = document.createElement('div');
        method.style.fontSize = '9px';
        method.style.color = 'var(--text-dim)';
        method.style.marginTop = '2px';
        const sb = shortBasisLabel(e.mcConfig.effectiveBasis);
        method.textContent = sb
          ? `${e.mcConfig.shortEngineLabel} - ${sb}`
          : e.mcConfig.shortEngineLabel;
        mcCell.appendChild(method);
      }
      r.appendChild(mcCell);

      // Remaining plain text cells.
      [Number.isFinite(e.mcQ025Raw) ? fmtN(e.mcQ025Raw) : e.ciLow,
       Number.isFinite(e.mcQ975Raw) ? fmtN(e.mcQ975Raw) : e.ciHigh, distanceText].forEach(value => {
        const cell = document.createElement('td');
        cell.textContent = String(value);
        r.appendChild(cell);
      });

      tbody.appendChild(r);
    });
}

let fullCalculationInProgress = false;

function getStaticResearchShellHeight() {
  if (typeof document.querySelector !== 'function') return 0;
  const staticShell = document.querySelector('.static-research-shell');
  if (!staticShell || typeof staticShell.getBoundingClientRect !== 'function') return 0;
  return staticShell.getBoundingClientRect().height || 0;
}

function scrollToResearchFilters(event) {
  event?.preventDefault();
  if (typeof window === 'undefined' || typeof window.scrollTo !== 'function') return;
  const target = byId('astronomic-filter-grid');
  if (!target || typeof target.getBoundingClientRect !== 'function') return;

  const targetTop = window.scrollY + target.getBoundingClientRect().top
    - getStaticResearchShellHeight() - 12;
  window.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });

  const firstControl = target.querySelector?.('[data-research-filter]');
  firstControl?.focus?.({ preventScroll: true });
}

function scrollToCalculationResults() {
  if (typeof window === 'undefined' || typeof document.querySelector !== 'function') return;
  if (typeof window.scrollTo !== 'function') return;
  const target = byId('result-summary-box') || byId('calculation-results-panel') || byId('deterministicResult');
  if (!target || typeof target.getBoundingClientRect !== 'function') return;

  const shellHeight = getStaticResearchShellHeight();
  const targetTop = window.scrollY + target.getBoundingClientRect().top - shellHeight - 12;
  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'
  });

  const status = byId('calculation-status');
  if (status) {
    const resultWithUnit = line => {
      const number = line?.querySelector?.('.bold-number');
      if (!number) return '';
      const unit = number.nextSibling?.textContent?.replace(/\s+/g, ' ').trim() || '';
      return `${number.textContent.trim()} ${unit}`.trim();
    };
    const deterministic = resultWithUnit(byId('deterministicResult'));
    const median = simulationCompleted ? resultWithUnit(byId('monteCarloResult')) : '';
    status.textContent = median
      ? `Calculation complete. Monte Carlo q50 median: ${median}. Deterministic estimate: ${deterministic}.`
      : deterministic
        ? `Calculation complete. Deterministic estimate: ${deterministic}.`
        : 'Calculation complete. Review the results below.';
  }

  const heading = typeof target.querySelector === 'function' ? target.querySelector('h2, #deterministicResult') : null;
  if (heading && typeof heading.focus === 'function') {
    if (!heading.hasAttribute('tabindex')) heading.setAttribute('tabindex', '-1');
    heading.focus({ preventScroll: true });
  }
}

async function runInteractiveSimulation(steps) {
  const dialog = byId('simulation-dialog');
  const progress = byId('simulation-progress');
  const count = byId('simulation-iteration-count');
  const stop = byId('cancelMonteCarloBtn');
  let cancelled = false;
  const cancel = e => { e.preventDefault(); cancelled = true; };
  stop.addEventListener('click', cancel);
  dialog.addEventListener('cancel', cancel);
  try {
    // The modal keeps the sampled inputs immutable between chunks.
    dialog.showModal();
    let step = steps.next();
    while (!step.done) {
      const { completed, iterations } = step.value;
      progress.max = iterations;
      progress.value = completed;
      count.textContent = completed.toLocaleString('en-US') + ' / ' + iterations.toLocaleString('en-US') + ' iterations';
      await new Promise(resolve => setTimeout(resolve, 0));
      if (cancelled) return null;
      step = steps.next();
    }
    return step.value;
  } finally {
    steps.return();
    dialog.close();
    stop.removeEventListener('click', cancel);
    dialog.removeEventListener('cancel', cancel);
  }
}

async function runFullResearchCalculation() {
  if (fullCalculationInProgress) return;
  const invalidPhysics = Object.values(getConditionalPhysicsSnapshot()).find(branch => branch.invalidId);
  if (invalidPhysics) {
    const field = byId(invalidPhysics.invalidId);
    const panel = field?.closest('details');
    if (panel) panel.open = true;
    byId('calculation-status').textContent = 'Conditional physics requires probabilities between 0 and 1.';
    field?.focus();
    return;
  }
  const profileError = getGalacticDensityConfigurationError();
  if (profileError) {
    const status = byId('calculation-status');
    if (status) status.textContent = profileError;
    renderGalaxyAnnulusSelector();
    const field = getSimpleGalaxyInputError()
      ? byId(rawNumber('galaxy-total-stars') >= 1 ? 'galaxy-ghz-fraction' : 'galaxy-total-stars')
      : profileError === RADIAL_BINS_ERROR ? byId('adv_radial_bins')
      : getGalaxyXDiskError(readRadialBounds().outerKpc) ? byId('galaxy-diameter') : ['adv_ghz_inner', 'adv_ghz_outer', 'adv_scale_length', 'adv_met_thresh']
      .map(byId).find(el => el && !el.disabled && (!el.value || !el.validity?.valid)) || byId('adv_ghz_inner');
    field?.scrollIntoView?.({ block: 'center' });
    field?.focus?.({ preventScroll: true });
    return;
  }

  const inputError = getPopulationInputError();
  if (inputError) {
    invalidateResultsOnly();
    byId('calculation-status').textContent = inputError.text;
    const field = inputError.id && byId(inputError.id);
    if (field) {
      const panel = field.closest('details');
      if (panel) panel.open = true;
      field.scrollIntoView?.({ block: 'center' });
      field.focus?.({ preventScroll: true });
    }
    return;
  }
  const btn = byId('calculateBtn');
  const warnings = byId('equation-alerts-disclosure');
  if (warnings && warnings.parentElement === byId('research-equation-panel')) warnings.open = false;
  fullCalculationInProgress = true;
  // Keep the focused button in the tab order while a run is in progress.
  // The in-progress guard above prevents a second calculation.
  if (btn) btn.setAttribute('aria-busy', 'true');
  const status = byId('calculation-status');
  if (status) status.textContent = '';

  try {
    calculateDeterministic();
    const job = monteCarloCalculate({ triggeredByUnifiedRun: true });
    if (job && !(await job)) {
      invalidateResultsOnly(false);
      byId('simulation-notice').textContent = 'Simulation cancelled. No samples were saved.';
      return;
    }
    calculateDistanceToNearestPlanet();
    setTimeout(scrollToCalculationResults, 120);
  } finally {
    const release = () => {
      fullCalculationInProgress = false;
      if (btn) btn.removeAttribute('aria-busy');
      byId('loading').style.display = 'none';
    };
    if (simulationCompleted) setTimeout(release, 600);
    else release();
  }
}
window.runFullResearchCalculation = runFullResearchCalculation;

// Auto-fill the GHZ fraction with the MW reference ONLY when the user has not
// manually edited it, or when the field is currently blank/invalid. This prevents
// mode switches and re-enables from clobbering a user-entered fraction.
function maybeInitGhzFraction() {
  const el = byId('galaxy-ghz-fraction');
  if (!el) return;
  const current = parseFloat(el.value);
  const blankOrInvalid = String(el.value).trim() === '' || !Number.isFinite(current);
  if (blankOrInvalid || !galaxyGhzFractionTouched) {
    const rawNGHZ = pf('N_GHZ', MW_DEFAULT_N_GHZ);
    el.value = clamp(rawNGHZ / MW_TOTAL_STARS, 0, 1).toFixed(4);
  }
}

// The "Monte Carlo details" disclosure is shown only while one of its lines has content. The
// lines are written from several places, so it follows their DOM state instead.
const RESULT_MC_DETAIL_IDS = Object.freeze(['monteCarloMedian', 'mcConfigLine', 'mc-details', 'simulationModel', 'robustEnvelopeResult']);

function syncResultMcDisclosure() {
  const more = byId('result-mc-more');
  if (!more) return;
  const hasContent = RESULT_MC_DETAIL_IDS
    .map(id => byId(id))
    .some(el => el && el.style.display !== 'none' && el.textContent.trim() !== '');
  if (more.hidden === hasContent) more.hidden = !hasContent;
}

function initResultDisclosures() {
  const more = byId('result-mc-more');
  if (!more || typeof MutationObserver !== 'function') return;
  new MutationObserver(syncResultMcDisclosure)
    .observe(more, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['style'] });
  syncResultMcDisclosure();
}

function initBaseEvents() {
  initOverlapReview();
  initIntroductionDropdownLayout();
  initResearchFilterControls();
  initAdaptiveWorkspace();
  initParameterCalibrations();
  initOptionalFilterRows();
  initResultDisclosures();
  byId('choose-filters-link')?.addEventListener('click', scrollToResearchFilters);

  byId('enable-galaxy-settings').addEventListener('click', () => {
    if (!isGalaxySettingsEnabled) {
      galaxySettingsBaseline = captureGalaxySettingsBaseline();
      // On first enable: anchor GHZ fraction to MW reference (only if untouched/blank).
      maybeInitGhzFraction();
      galaxyName = 'Custom Galaxy X';
    }

    isGalaxySettingsEnabled = !isGalaxySettingsEnabled;
    if (isGalaxySettingsEnabled) applyGalaxyScalingModeUI(galaxyScalingMode);
    byId('enable-galaxy-settings').classList.toggle('enabled', isGalaxySettingsEnabled);
    byId('galaxy-options').style.display = isGalaxySettingsEnabled ? 'block' : 'none';

    if (!isGalaxySettingsEnabled) {
      restoreGalaxySettingsBaseline(galaxySettingsBaseline);
      galaxySettingsBaseline = null;
      // Fresh enable should re-initialize the fraction from MW reference again.
      galaxyGhzFractionTouched = false;
    }

    invalidateResultsOnly();
    refreshRadialDistanceGeometryUi();
  });

  ['galaxy-diameter', 'galaxy-thickness'].forEach(id => {
    byId(id).addEventListener('input', () => {
      invalidateResultsOnly();
      if (id === 'galaxy-diameter') refreshRadialDistanceGeometryUi();
      else renderDistanceObserverNote();
    });
  });

  const galaxyTotalStarsEl = byId('galaxy-total-stars');
  if (galaxyTotalStarsEl) galaxyTotalStarsEl.addEventListener('input', () => {
    invalidateResultsOnly();
    renderGalaxyAnnulusSelector();
  });

  const galaxyGhzFractionEl = byId('galaxy-ghz-fraction');
  if (galaxyGhzFractionEl) {
    galaxyGhzFractionEl.addEventListener('input', () => {
      galaxyGhzFractionTouched = true;
      invalidateResultsOnly();
      renderGalaxyAnnulusSelector();
    });
  }

  document.querySelectorAll('input[name="galaxy-scaling-mode"]').forEach(radio => {
    radio.addEventListener('change', function () {
      // Choosing a different source is an explicit switch, not a second
      // instruction to be silently ignored behind the advanced integrator.
      if (this.value !== 'radial' && ADV.modules.radialGHZ.enabled) {
        ADV.modules.radialGHZ.enabled = false;
        ADV.enabled = Object.values(ADV.modules).some(module => module.enabled);
        syncAdvancedModuleCardUi('radialGHZ');
      }
      applyGalaxyScalingModeUI(this.value);
      // When switching to simple, anchor GHZ fraction to MW reference, but never
      // overwrite a value the user has manually edited.
      if (this.value === 'simple') {
        maybeInitGhzFraction();
      }
      invalidateResultsOnly();
      refreshRadialDistanceGeometryUi();
    });
  });

  const calculateBtn = byId('calculateBtn');
  if (calculateBtn) {
    calculateBtn.addEventListener('click', () => {
      byId('simulation-notice').textContent = '';
      runFullResearchCalculation();
    });
  }

  if (byId('fermi-mode-mc')) {
    byId('fermi-mode-mc').addEventListener('click', () => {
      setFermiMode('mc');
    });
  }

  if (byId('fermi-mode-dt')) {
    byId('fermi-mode-dt').addEventListener('click', () => {
      setFermiMode('dt');
    });
  }

  byId('showHistory').addEventListener('click', () => {
    const hDiv = byId('history');
    if (!hDiv.style.display || hDiv.style.display === 'none') {
      hDiv.style.display = 'block';
      renderHistory();
    } else {
      hDiv.style.display = 'none';
    }
  });

  
  if (byId('recomputeDetBtn')) {
    byId('recomputeDetBtn').addEventListener('click', event => {
      event.preventDefault();
      refreshDetectionControls();
    });
  }

  document.querySelectorAll('[data-detection-preset]').forEach(btn => {
    btn.addEventListener('click', event => {
      event.preventDefault();
      setDetectionPreset(btn.dataset.detectionPreset);
    });
  });

  byId('detection-geometry')?.addEventListener('change', () => {
    renderDistanceObserverNote();
    byId('distance')?.querySelectorAll('[data-signal-geometry-note]').forEach(note => {
      note.textContent = getGalaxyXDetectionGeometryNote();
    });
    refreshDetectionControls();
  });
  ['detection-L', 'detection-H', 'detection-f_tx'].forEach(id => {
    const el = byId(id);
    if (!el) return;

    el.addEventListener('input', () => {
      refreshDetectionControls();
    });

    el.addEventListener('change', () => {
      refreshDetectionControls();
    });

    el.addEventListener('keydown', event => {
      if (event.key === 'Enter') {
        event.preventDefault();
        refreshDetectionControls();
      }
    });
  });

  byId('sampling_uncertainty').addEventListener('input', () => {
    clampSamplingUncertaintyInput();
    invalidateResults(false, false);
  });

  byId('sampling_uncertainty').addEventListener('change', () => {
    clampSamplingUncertaintyInput();
    invalidateResults(false, false);
  });

  byId('iterations').addEventListener('input', () => {
    clampIterationsInput();
    invalidateResults(false, false);
  });

  byId('iterations').addEventListener('change', () => {
    clampIterationsInput();
    invalidateResults(false, false);
  });

  if (byId('monte-carlo-seed-mode')) {
    byId('monte-carlo-seed-mode').addEventListener('change', () => {
      updateMonteCarloSeedControlState();
      invalidateResults(false, false);
    });
  }

  if (byId('monte-carlo-seed')) {
    byId('monte-carlo-seed').addEventListener('input', () => {
      const value = byId('monte-carlo-seed').value;
      if (value === '' || normalizeMonteCarloSeed(value) !== null) clearMonteCarloSeedWarning();
      else showMonteCarloSeedWarning();
      invalidateResults(false, false);
    });
    byId('monte-carlo-seed').addEventListener('change', () => {
      const value = byId('monte-carlo-seed').value;
      if (normalizeMonteCarloSeed(value) === null) showMonteCarloSeedWarning();
      else clearMonteCarloSeedWarning();
      invalidateResults(false, false);
    });
  }

  if (byId('monte-carlo-new-seed')) {
    byId('monte-carlo-new-seed').addEventListener('click', () => {
      const seed = generateMonteCarloSeed();
      if (byId('monte-carlo-seed-mode')) byId('monte-carlo-seed-mode').value = 'fixed';
      if (byId('monte-carlo-seed')) byId('monte-carlo-seed').value = String(seed);
      updateMonteCarloSeedControlState();
      clearMonteCarloSeedWarning();
      invalidateResults(false, false);
    });
  }

  const uncertaintyProfile = byId('uncertainty-profile');
  if (uncertaintyProfile) {
    uncertaintyProfile.addEventListener('change', () => {
      applyUncertaintyProfile(uncertaintyProfile.value);
    });
  }

  byId('clearHistory').addEventListener('click', () => {
    clearHistoryStore();
    renderHistory();
  });

  const universeTail = byId('fermi-tail');
  universeTail?.addEventListener('input', event => {
    if (event.target.id === 'universe-card-stars') updateUniverseTotal(event.target);
  });
  universeTail?.addEventListener('click', event => {
    if (event.target.id !== 'universe-card-reset') return;
    const editor = byId('universe-card-stars');
    editor.value = String(MW_TOTAL_STARS);
    updateUniverseTotal(editor);
  });
  document.querySelectorAll('input, select').forEach(el => {
    if (el.hasAttribute?.('data-workspace-only')) return;
    if (el.hasAttribute?.('data-galaxy-annulus-control')) return;
    // Counterfactual diagnostics do not edit the model or stale completed runs.
    if (el.hasAttribute?.('data-galaxy-diagnostic-control')) return;
    if (el.id === 'galaxy-earth-distance') return; // Export-only metadata for Galaxy X.
    if (el.id === 'detection-L' || el.id === 'detection-H' || el.id === 'detection-f_tx' || el.id === 'detection-geometry') return;
    if (el.id === 'universe-total-stars') {
      el.addEventListener('input', () => updateUniverseTotal(el));
      return;
    }
    if (el.id === 'universe-denominator') {
      el.addEventListener('change', () => invalidateResultsOnly());
      return;
    }
    if (el.id === 'monteCarloChartFormat') return;
    // Central advanced controls change the equation, not just its display.
    // Only sampling limits can retain the existing deterministic result.
    if (el.id?.startsWith('adv_')) {
      const invalidateAdvanced = () => invalidateScenarioResults(!/_(min|max)$/.test(el.id));
      el.addEventListener('input', invalidateAdvanced);
      el.addEventListener('change', invalidateAdvanced);
      return;
    }
    if (
      el.id === 'monte-carlo-seed-mode' ||
      el.id === 'monte-carlo-seed'
    ) return;

    if (
      el.id !== 'iterations' &&
      el.id !== 'sampling_uncertainty' &&
      el.id !== 'distribution' &&
      el.id !== 'uncertainty-profile' &&
      el.id !== 'simulation-engine' &&
      el.id !== 'mc-basis-mode' &&
      el.id !== 'correlation-model' &&
      el.id !== 'robust-bounds' &&
      !el.hasAttribute?.('data-statistics-control') &&
      el.id !== 'galaxy-preset' &&
      el.id !== 'model-radial' &&
      el.id !== 'model-2d' &&
      el.id !== 'model-3d-disk' &&
      el.id !== 'model-3d-sphere' &&
      el.id !== 'distance-observer-R' &&
      el.id !== 'galaxy-diameter' &&
      el.id !== 'galaxy-thickness' &&
      el.id !== 'galaxy-total-stars' &&
      el.id !== 'galaxy-ghz-fraction' &&
      el.name !== 'galaxy-scaling-mode'
    ) {
      el.addEventListener('input', () => { clearOccurrenceOverlayForManualEdit(el.id); applyProbabilityClamp(el.id); invalidateScenarioResults(); });
      el.addEventListener('change', () => { clearOccurrenceOverlayForManualEdit(el.id); applyProbabilityClamp(el.id); invalidateScenarioResults(); });
    } else {
      el.addEventListener('input', () => invalidateDisplayOrDistanceOnly(false));
      el.addEventListener('change', () => invalidateDisplayOrDistanceOnly(false));
    }
  });

  byId('result-model-scope-link')?.addEventListener('click', event => {
    const target = byId('galaxy-model-diagnostics');
    if (!target) return;
    event.preventDefault();
    target.open = true;
    if (typeof renderGalacticModelDiagnostics === 'function') renderGalacticModelDiagnostics();
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    target.querySelector('summary')?.focus({ preventScroll: true });
  });

  syncDetectionPresetUi();
  updateMonteCarloSeedControlState();
  window.addEventListener('load', updateShareButtons);
}

window.addEventListener('load', () => {
  initCharts();
  initAdvancedPanel();
  initBaseEvents();
  if (typeof initAccessibilityHelpers === 'function') initAccessibilityHelpers();
  updateShareButtons();
  loadPreset('kepler');
  initializePrimaryResearchWorkspace();
  renderConfigurationWarnings();
  initWorkspaceTools();
});

function initWorkspaceTools() {
  const view = byId('workspace-view');
  if (!view) return;
  const reset = byId('reset-dialog');
  byId('resetAllBtn').addEventListener('click', () => {
    reset.returnValue = 'keep';
    reset.showModal();
  });
  reset.addEventListener('close', () => {
    if (reset.returnValue !== 'reset' || fullCalculationInProgress) return;
    // Start from the same document without a shared configuration or scroll anchor.
    const clean = new URL(location.href);
    clean.hash = '';
    clean.search = '';
    history.scrollRestoration = 'manual';
    window.scrollTo(0, 0);
    if (location.search) location.replace(clean.href);
    else {
      if (location.hash) history.replaceState(null, '', clean.href);
      location.reload();
    }
  });
  byId('calibrationCsvBtn').addEventListener('click', exportCalibrationCsv);
  const updateView = () => document.body.classList.toggle('basic-view', view.value === 'basic');
  view.addEventListener('change', updateView);
  byId('complete-model').addEventListener('click', () => {
    const missing = getCurrentResultSemantics().missingFilters || [];
    missing.forEach(id => setResearchFilterEnabled(id, true));
    syncResearchFilterUi();
    invalidateScenarioResults();
    byId('calculateBtn').focus({ preventScroll: true });
  });
  document.querySelectorAll('.workspace-nav a, .filter-pair-hint a').forEach(link => link.addEventListener('click', event => {
    const target = byId(link.hash.slice(1));
    if (!target) return;
    event.preventDefault();
    if (target.id === 'adv-panel' || target.closest('#adv-options')) { view.value = 'research'; updateView(); }
    const top = window.scrollY + target.getBoundingClientRect().top - getStaticResearchShellHeight() - 12;
    window.scrollTo({ top, behavior: 'instant' });
    const control = target.querySelector(':scope > .research-filter-toggle, :scope > .adv-module-header');
    if (!control) target.tabIndex = -1;
    (control || target).focus({ preventScroll: true });
  }));
  const uploader = byId('workspace-import');
  const importButton = byId('workspace-import-button');
  importButton.addEventListener('click', () => uploader.click());
  uploader.addEventListener('change', async () => {
    const file = uploader.files[0];
    if (!file) return;
    const status = byId('workspace-import-status');
    byId('workspace-import-name').textContent = file.name;
    importButton.disabled = true;
    status.textContent = 'Reading settings…';
    try {
      if (file.size > 8000000) throw new Error('Use a settings snapshot under 8 MB, not raw samples.');
      const data = JSON.parse(await file.text());
      const snapshot = data?.workspace;
      // Older exports kept this presentation choice outside the workspace.
      if (snapshot && snapshot.fermiMode === undefined && ['mc', 'dt'].includes(data.ui_state?.fermi_mode)) {
        snapshot.fermiMode = data.ui_state.fermi_mode;
      }
      restoreWorkspaceSettings(snapshot);
      status.textContent = 'Settings restored. Choose Calculate to recompute results.' +
        (snapshot.draftFields?.length ? ' Unfinished inputs: ' + snapshot.draftFields.join(', ') + '.' : '');
    } catch (error) {
      const reason = error instanceof SyntaxError ? 'The file is not valid JSON.'
        : error instanceof DOMException ? 'The file could not be read.' : error.message;
      status.textContent = 'Cannot restore settings. ' + reason;
    } finally {
      uploader.value = '';
      importButton.disabled = false;
    }
  });
}

function setTheme(theme) {
  const isLight = theme === 'light';
  document.documentElement.classList.toggle('light', isLight);
  const optWhite = document.getElementById('theme-opt-white');
  const optBlack = document.getElementById('theme-opt-black');
  const line = document.getElementById('theme-switch-line');
  if (optWhite) optWhite.classList.toggle('active', isLight);
  if (optBlack) optBlack.classList.toggle('active', !isLight);
  if (line) line.classList.toggle('is-right', !isLight);
}
window.addEventListener('load', function() { setTheme('light'); });

function renderSobolPanel(result, unavailableReason = '') {
  const panel = byId('sobol-panel');
  const barsEl = byId('sobol-bars');
  const noteEl = byId('sobol-note');
  const nLabel = byId('sobol-N-label');
  if (!panel || !barsEl) return;

  for (const selector of ['.sobol-intro', '.sobol-legend']) {
    const section = panel.querySelector?.(selector);
    if (section) section.style.display = result ? '' : 'none';
  }
  if (!result) {
    barsEl.innerHTML = '';
    if (noteEl) noteEl.textContent = unavailableReason;
    if (nLabel) nLabel.textContent = '';
    panel.style.display = unavailableReason ? 'block' : 'none';
    return;
  }

  panel.style.display = 'block';
  const designs = result.designs || 1;
  if (nLabel) nLabel.textContent = `${designs} × ${result.N_samples} base pairs / ${result.activeIds.length} uncertain inputs`;

  const subheadingEl = byId('sobol-subheading');
  if (subheadingEl) {
    subheadingEl.textContent = '  / Sensitivity Analysis (Sobol / Saltelli 2010)';
  }


  const sorted = result.activeIds.slice().sort(function(a, b){ return result.indices[b].T - result.indices[a].T; });
  const maxT = Math.max.apply(null, sorted.map(function(id){ return result.indices[id].T; }).concat([0.001]));

  const ranking = result.ranking || summarizeSobolRanking(result.runs || [result]);
  const { leader, runnerUp, gap } = ranking;
  const nameOf = id => SENS_LABELS[id] || id;
  const fmtGap = value => value === 0 ? '0' : value.toPrecision(3);
  const ordering = ranking.status === 'unresolved'
    ? '<strong>Warning: the leading order is unresolved.</strong> ' + ranking.reasons.join(' ')
    : '<strong>The same input led in these designs.</strong> This does not establish a unique ranking.';
  const comparison = designs === 1
    ? 'Use Extended Sobol with at least four designs to check the order.'
    : (gap.interval95
      ? 'Approximate 95% paired t interval: [' + gap.interval95.map(fmtGap).join(', ') + ']. '
      : 'Paired interval unavailable. ') +
      'The two inputs were selected by mean T. The interval is descriptive, without adjustment for that selection or multiple comparisons.';
  let html = `<p class="sobol-intro" data-sobol-order="${ranking.status}">${ordering}<br>` +
    `Estimated T difference (${nameOf(leader)} − ${nameOf(runnerUp)}): ${fmtGap(gap.estimate)}. ${comparison}</p>`;
  for (let i = 0; i < sorted.length; i++) {
    const id = sorted[i];
    const S = result.indices[id].S;
    const T = result.indices[id].T;
    const name = SENS_LABELS[id] || id;
    const sW = Math.min(100, (S / maxT) * 100).toFixed(1);
    const tW = Math.min(100, (T / maxT) * 100).toFixed(1);
    html += '<div class="sobol-bar-row">' +
      '<div class="sobol-bar-label">' + name + '</div>' +
      '<div class="sobol-bar-track">' +
        '<div class="sobol-bar-S" style="width:' + sW + '%;height:6px;"></div>' +
        '<div class="sobol-bar-T" style="width:' + tW + '%;height:6px;margin-top:0;"></div>' +
      '</div>' +
      '<div class="sobol-bar-meta">S₁ ' + (result.indices[id].rawS ?? S).toFixed(3) + '<br>T<sub>i</sub> ' + T.toFixed(3) + '</div>' +
    '</div>';
  }
  if (result.designs) {
    const interval = v => v ? '[' + v.map(x => x.toFixed(3)).join(', ') + ']' : 'unavailable';
    html += '<details class="statistical-options"><summary>95% numerical intervals by input</summary>' +
      '<p>Approximate t intervals across designs for the mean indices. The paired percentile bootstrap resamples only design 1 and describes that single design.</p>' +
      sorted.map(id => {
        const row = result.indices[id], boot = row.bootstrapFirstDesign;
        return `<p><strong>${SENS_LABELS[id] || id}</strong> - S₁ ${interval(row.first95)} - T ${interval(row.total95)}<br>Bootstrap (${boot.valid}/${boot.requested} valid): S₁ ${interval(boot.first)} - T ${interval(boot.total)}</p>`;
      }).join('') + '</details>';
  }
  barsEl.innerHTML = html;

  if (noteEl) {
    const top = result.indices[leader];
    const totalEvals = designs * result.N_samples * (2 + result.activeIds.length);
    noteEl.innerHTML =
      `For ${nameOf(leader)}, T = ${top.T.toFixed(3)} (approximate Monte Carlo SE ${top.seT.toFixed(3)}). ` +
      'Bars are sorted by estimated total effect under the selected independent input distributions. ' +
      'The standard error measures simulation noise, not uncertainty in the physical assumptions or the ranking itself. ' +
      'Finite-sample estimates can fall outside [0, 1]; negative estimates are printed but have zero bar length. ' +
      `<br>Saltelli estimates: ${designs * result.N_samples} independent base pairs, ${totalEvals} model evaluations.`;
  }
}
window.renderSobolPanel = renderSobolPanel;

function renderTemporalNtPanel() {
  const panel = byId('temporal-nt-panel');
  const wrap = byId('nt-chart-svg-wrap');
  const meta = byId('nt-meta');
  if (!panel || !wrap) return;
  const stage = getCurrentResultSemantics();
  if (!stage.exoEarthStage || !stage.galaxyScoped || isGalaxySettingsEnabled) {
    panel.style.display = 'none';
    return;
  }
  panel.style.display = 'block';

  const nt = computeTemporalNt();
  const pts = nt.pts;
  const T_gal = nt.T_gal;
  const T_min_met = nt.T_min_met;
  const T_complex = nt.T_complex;
  const T_sun = nt.T_sun;

  const W = 580, H = 100, padL = 34, padR = 10, padT = 10, padB = 24;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  function scX(t){ return padL + (t / T_gal) * innerW; }
  function scY(f){ return padT + (1 - f) * innerH; }

  
  function fracAt(tTarget) {
    return pts.reduce(function(best, p){ return Math.abs(p.t - tTarget) < Math.abs(best.t - tTarget) ? p : best; }, pts[0]).frac;
  }
  const fracAtSun = fracAt(T_sun);
  const fracAtComplex = fracAt(T_complex);

  
  let path = '';
  let area = 'M ' + scX(pts[0].t).toFixed(1) + ' ' + (padT + innerH).toFixed(1);
  for (let i = 0; i < pts.length; i++) {
    const x = scX(pts[i].t).toFixed(1);
    const y = scY(pts[i].frac).toFixed(1);
    if (i === 0) path = 'M ' + x + ' ' + y;
    else path += ' L ' + x + ' ' + y;
    area += ' L ' + x + ' ' + y;
  }
  area += ' L ' + scX(pts[pts.length-1].t).toFixed(1) + ' ' + (padT + innerH).toFixed(1) + ' Z';

  let svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" style="width:100%;font-family:Nunito,sans-serif;">';
  svg += '<defs><linearGradient id="nt-grad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#5b9cf6" stop-opacity="0.28"/><stop offset="100%" stop-color="#5b9cf6" stop-opacity="0.03"/></linearGradient></defs>';

  
  svg += '<rect x="' + padL + '" y="' + padT + '" width="' + (scX(T_min_met) - padL).toFixed(1) + '" height="' + innerH + '" fill="rgba(224,92,92,0.07)"/>';
  svg += '<rect x="' + scX(T_complex).toFixed(1) + '" y="' + padT + '" width="' + (scX(T_gal) - scX(T_complex)).toFixed(1) + '" height="' + innerH + '" fill="rgba(78,204,163,0.07)"/>';

  
  [0, 0.25, 0.5, 0.75, 1.0].forEach(function(fy){
    const y = scY(fy).toFixed(1);
    svg += '<line x1="' + padL + '" y1="' + y + '" x2="' + (W - padR) + '" y2="' + y + '" stroke="rgba(255,255,255,0.05)" stroke-width="1"/>';
    svg += '<text x="' + (padL - 3) + '" y="' + (parseFloat(y) + 3).toFixed(1) + '" text-anchor="end" fill="#6b7280" font-size="6.5">' + (fy * 100).toFixed(0) + '%</text>';
  });

  
  [0, 2, 4, 6, 8, 10, 12, 13.5].forEach(function(gt){
    const x = scX(gt).toFixed(1);
    svg += '<line x1="' + x + '" y1="' + padT + '" x2="' + x + '" y2="' + (padT + innerH).toFixed(1) + '" stroke="rgba(255,255,255,0.04)" stroke-width="1"/>';
    svg += '<text x="' + x + '" y="' + (padT + innerH + 9).toFixed(1) + '" text-anchor="middle" fill="#6b7280" font-size="6">' + gt + '</text>';
  });

  
  svg += '<line x1="' + padL + '" y1="' + padT + '" x2="' + padL + '" y2="' + (padT + innerH).toFixed(1) + '" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>';
  svg += '<line x1="' + padL + '" y1="' + (padT + innerH).toFixed(1) + '" x2="' + (W - padR) + '" y2="' + (padT + innerH).toFixed(1) + '" stroke="rgba(255,255,255,0.09)" stroke-width="1"/>';

  
  svg += '<path d="' + area + '" fill="url(#nt-grad)"/>';
  svg += '<path d="' + path + '" fill="none" stroke="#5b9cf6" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>';

  
  const sunX = scX(T_sun).toFixed(1);
  const sunY = scY(fracAtSun).toFixed(1);
  svg += '<line x1="' + sunX + '" y1="' + padT + '" x2="' + sunX + '" y2="' + (padT + innerH).toFixed(1) + '" stroke="#d4a843" stroke-width="1.2" stroke-dasharray="3 2"/>';
  svg += '<circle cx="' + sunX + '" cy="' + sunY + '" r="2.4" fill="#d4a843"/>';
  svg += '<text x="' + sunX + '" y="' + (padT - 2).toFixed(1) + '" text-anchor="middle" fill="#d4a843" font-size="5.5" font-weight="700">Sun</text>';

  
  svg += '<text x="' + scX(T_min_met / 2).toFixed(1) + '" y="' + (padT + innerH + 18).toFixed(1) + '" text-anchor="middle" fill="rgba(224,92,92,0.65)" font-size="5.5">pre-met.</text>';
  svg += '<text x="' + scX((T_complex + T_gal) / 2).toFixed(1) + '" y="' + (padT + innerH + 18).toFixed(1) + '" text-anchor="middle" fill="rgba(78,204,163,0.65)" font-size="5.5">later epoch</text>';

  
  svg += '<text x="' + (padL + innerW / 2).toFixed(1) + '" y="' + H + '" text-anchor="middle" fill="#6b7280" font-size="6">Time since galaxy formation (Gyr)</text>';
  svg += '<text x="8" y="' + (padT + innerH / 2).toFixed(1) + '" text-anchor="middle" fill="#6b7280" font-size="6" transform="rotate(-90 8 ' + (padT + innerH / 2).toFixed(1) + ')">Model fraction</text>';
  svg += '</svg>';

  wrap.innerHTML = svg;

  if (meta) {
    meta.textContent = 'Illustrative cumulative fraction at solar birth: ' + (fracAtSun * 100).toFixed(0) +
      '% - Before the assumed ' + T_complex.toFixed(1) + ' Gyr marker: ' + (fracAtComplex * 100).toFixed(0) + '%.';
  }
}

function buildDetectionGeometryDiagram(result) {
  if (result.is_external_reference || !result.detection_geometry) return '';
  const g = result.detection_geometry;
  if (![g.innerKpc, g.outerKpc, g.observerKpc, result.H, result.horizon_fraction].every(Number.isFinite) || !(g.outerKpc > g.innerKpc)) return '';
  const scale = Math.min(84 / g.outerKpc, 316 / (g.outerKpc + Math.max(g.outerKpc, g.observerKpc)));
  const cx = 20 + g.outerKpc * scale;
  const cy = 104;
  const observerX = cx + g.observerKpc * scale;
  const reach = Math.min(result.H / KPC_TO_LY, g.maxDistanceKpc) * scale;
  const weighted3d = g.source === 'detection_radial_3d';
  const overlapPct = (result.horizon_fraction * 100).toLocaleString('en-US', { minimumSignificantDigits: 2, maximumSignificantDigits: 3 });
  const source = detectionBoundarySourceLabel(g.boundarySource);
  const title = 'Assumed H search reach and Galactic Habitable Zone overlap';
  const description = `${weighted3d ? 'Projection of weighted 3D disk' : 'Uniform projected 2D annulus'} from ${g.innerKpc.toFixed(2)} to ${g.outerKpc.toFixed(2)} kiloparsecs, observer at ${g.observerKpc.toFixed(2)} kiloparsecs, independently assumed H reach ${fmtN(result.H)} light-years, effective radius within the model ${fmtN(result.d_horizon)} light-years. ${weighted3d ? 'Weighted 3D fraction' : 'Exact area overlap'} ${overlapPct} percent.`;
  return `<figure class="det-geometry-figure">
    <svg class="det-geometry-svg" viewBox="0 0 360 208" role="img" aria-labelledby="det-geometry-title det-geometry-desc" preserveAspectRatio="xMidYMid meet">
      <title id="det-geometry-title">${title}</title><desc id="det-geometry-desc">${description}</desc>
      <defs><mask id="det-annulus-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="360" height="208">
        <circle cx="${cx.toFixed(3)}" cy="${cy}" r="${(g.outerKpc * scale).toFixed(3)}" fill="white" />
        <circle cx="${cx.toFixed(3)}" cy="${cy}" r="${(g.innerKpc * scale).toFixed(3)}" fill="black" />
      </mask></defs>
      <rect width="360" height="208" class="det-geometry-ring" mask="url(#det-annulus-mask)" />
      <circle cx="${observerX.toFixed(3)}" cy="${cy}" r="${reach.toFixed(3)}" class="det-geometry-overlap" mask="url(#det-annulus-mask)" />
      <circle cx="${cx.toFixed(3)}" cy="${cy}" r="${(g.outerKpc * scale).toFixed(3)}" class="det-geometry-boundary" />
      <circle cx="${cx.toFixed(3)}" cy="${cy}" r="${(g.innerKpc * scale).toFixed(3)}" class="det-geometry-boundary" />
      <circle cx="${observerX.toFixed(3)}" cy="${cy}" r="${reach.toFixed(3)}" class="det-geometry-horizon" />
      <circle cx="${cx.toFixed(3)}" cy="${cy}" r="3" class="det-geometry-centre" />
      <circle cx="${observerX.toFixed(3)}" cy="${cy}" r="4" class="det-geometry-observer" />
    </svg>
    <figcaption class="det-geometry-caption">
      <strong>${overlapPct}%</strong> ${weighted3d ? 'of the weighted 3D population lies inside the reach sphere. The diagram is a projection.' : 'of the modelled GHZ annulus lies inside the assumed reach circle.'}
      <span>Inner / outer radius: ${g.innerKpc.toFixed(2)} / ${g.outerKpc.toFixed(2)} kpc. Observer: ${g.observerKpc.toFixed(2)} kpc.</span>
      <span class="det-geometry-key"><i class="det-key-ring"></i> GHZ annulus <i class="det-key-overlap"></i> intersection <i class="det-key-reach"></i> assumed reach <i class="det-key-observer"></i> observer</span>
      <small>${weighted3d ? 'Weighted 3D scenario' : 'Projected uniform 2D scenario'} - ${source}. H is independent of L and is not a calibrated survey boundary.</small>
    </figcaption>
  </figure>`;
}

function renderDetectionPanel() {
  const panel = byId('detection-panel');
  const resultsEl = byId('detection-results');
  const quickEl = byId('detection-quick-result');
  if (!panel || !resultsEl) return;

  if (!simulationCompleted) { panel.style.display = 'none'; return; }
  panel.style.display = 'block';

  const basis = getDetectionPanelBasis();
  const basisSemantics = typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics()
    : { nounPlural: 'model outputs', objectPlural: 'model outputs' };
  const basisNoun = basisSemantics.nounPlural;
  const detectSemantics = typeof getCurrentResultSemantics === 'function'
    ? getCurrentResultSemantics({ detectable: true })
    : { headline: 'Expected sources with a signal arriving now inside H', nounPlural: 'modelled signal sources' };
  const r = computeDetectionFilter(basis.count);
  if (!r) {
    if (quickEl) quickEl.innerHTML = '';
    const applicability = typeof getDetectionApplicability === 'function' ? getDetectionApplicability() : { applicable: true };
    resultsEl.innerHTML = simulationCompleted && !applicability.applicable
      ? `<div class="detection-not-applicable" role="status" style="font-size:11px;color:var(--text-dim);">${escapeHtml(applicability.reason + galaxyXObserverWarning())}</div>`
      : '<div style="font-size:11px;color:var(--text-dim);">No valid population or signal geometry is available.</div>';
    return;
  }
  const mcMixture = typeof computeDetectionMixtureForCurrentRun === 'function'
    ? computeDetectionMixtureForCurrentRun()
    : null;

  const gaugePct = Math.min(100, r.p_detect_pct).toFixed(2);
  const detectionLinkColor = 'var(--detection-link)';
  const detectionPositiveColor = 'var(--detection-positive)';
  const detectionCautionColor = 'var(--detection-caution)';
  const detectionWarningColor = 'var(--detection-warning)';
  const detectionCardStyle = 'background:var(--detection-card-bg);border:1px solid var(--detection-card-border);border-radius:6px;padding:10px 12px;';
  const gaugeColor = r.p_detect_pct > 50 ? detectionPositiveColor : r.p_detect_pct > 2 ? detectionCautionColor : detectionWarningColor;
  const pDetStr = fmtPct(r.p_detect_pct);
  const boundarySource = r.detection_geometry?.boundarySource;
  const weighted3d = r.detection_geometry?.source === 'detection_radial_3d';
  const geometryContext = r.is_external_reference
    ? 'Geometry: this external target uses an Earth-reference H distance gate; no internal GHZ overlap is calculated.'
    : weighted3d
    ? 'Geometry: the chosen radial density and environmental weights are integrated over the shared annulus and ' + fmtN(r.detection_geometry.thicknessLy) + ' ly disk thickness. Signal geometry remains at central values across population samples.'
    : boundarySource === 'milky_way_radial_boundaries'
    ? 'Geometry: Milky Way detection and distance comparisons both use the radial annulus ' +
        r.detection_geometry.innerKpc.toFixed(2) + '-' + r.detection_geometry.outerKpc.toFixed(2) +
        ' kpc (defaults 7-9). Edit the boundaries under Galaxy Settings → Shared radial geometry; enabling the Radial GHZ Integrator also recalculates the candidate count.'
    : boundarySource === 'active_radial_ghz_boundaries'
    ? 'Geometry: detection uses the active adjustable radial GHZ annulus. Its boundaries also affect the modelled candidate count.' +
        (galaxyName === 'Milky Way (MW)' ? '' : ' For Galaxy X this is a transferred Milky Way-style model, not a calibrated galaxy-specific GHZ.')
    : boundarySource === 'galaxy_radial_count_boundaries'
    ? 'Geometry: Galaxy X radial count mode uses the same shared annulus for the candidate count and detection. This transfers a Milky Way-style model; the entered galaxy diameter does not calibrate it.'
    : 'Geometry: detection uses a diameter-scaled annulus proxy for this galaxy, not a published GHZ boundary for it.';
  const mixQuantiles = Array.isArray(mcMixture?.probability_quantiles) ? mcMixture.probability_quantiles : [];
  const mixQ025 = mixQuantiles.find(q => q.level === 0.025)?.probability;
  const mixQ975 = mixQuantiles.find(q => q.level === 0.975)?.probability;
  const mixRangeAvailable = Number.isFinite(mixQ025) && Number.isFinite(mixQ975);
  if (quickEl) {
    const mixtureAvailable = mcMixture && Number.isFinite(mcMixture.p_at_least_one_mc_mixture);
    quickEl.innerHTML =
      '<div class="det-quick-title">Signal arrival / scenario result</div>' +
      '<div class="det-quick-grid">' +
        '<div class="det-quick-cell"><span>Expected signals arriving now inside H</span><strong>' + fmtN(r.N_det) + '</strong></div>' +
        '<div class="det-quick-cell"><span>P at selected ' + (basis.mode === 'mc' ? 'MC q50' : 'DT') + ' count</span><strong>' + pDetStr + '</strong></div>' +
        (mixtureAvailable
          ? '<div class="det-quick-cell"><span>P averaged over current MC run</span><strong>' +
              fmtPct(100 * mcMixture.p_at_least_one_mc_mixture) + '</strong></div>'
          : '') +
      '</div>' +
      '<p>Selected count: ' + escapeHtml(basis.label) + '. ' +
        (mixtureAvailable ? 'MC average uses ' + mcMixture.sample_count.toLocaleString('en-US') + ' valid counts from the current Monte Carlo run.' : '') +
      '</p>' +
      (mixRangeAvailable
        ? '<div class="det-quick-range"><span>Central 95% sampled model range for P</span><strong>' +
            fmtPct(100 * mixQ025) + '-' + fmtPct(100 * mixQ975) + '</strong></div>'
        : '') +
      '<p class="det-quick-geometry">' + geometryContext + galaxyXObserverWarning() + '</p>' +
      '<p>Conditional on user-supplied f<sub>tx</sub>, L, H and uniform emission starts; not a survey forecast. ' +
        '<a href="#detection-results">See calculation and assumptions ↓</a></p>';
  }
  const nearestArriving = r.d_nearest_arriving ?? r.d_nearest_det;
  const pArrivingExists = r.p_arriving_exists ?? r.p_active_exists;
  const effectiveTemporalPct = r.is_external_reference
    ? r.p_temporal_pct
    : (r.mean_arrival_probability_within_H === null ? null : 100 * r.mean_arrival_probability_within_H);
  const timingValue = effectiveTemporalPct === null ? 'N/A (no GHZ area inside H)' : fmtPct(effectiveTemporalPct);
  const timingLabel = r.is_external_reference
    ? 'p_arrive(d_Earth)'
    : (r.timing_factor_constant ? 'L / T_galaxy' : 'mean p_arrive(d) inside H');
  const timingExplanation = r.is_external_reference
    ? 'The arrival chance is evaluated at the target galaxy’s Earth distance. Uniform episode starts are an assumption; the source need not still be emitting.'
    : (effectiveTemporalPct === null
      ? 'No part of the modelled GHZ lies inside H, so the average arrival chance within reach is undefined.'
      : r.timing_factor_constant
      ? 'With one continuous L-year episode and uniform start times, L / galaxy age is the exact arrival chance throughout this annulus. The source need not still be emitting.'
      : 'For this very large galaxy, light-travel time changes the arrival chance across the annulus. This is the spatial mean of p_arrive(d) inside H, computed from the distance-dependent integral.');

  
  var verdictText = '';
  var verdictColor = gaugeColor;
  if (r.N_det === 0) {
    verdictText = 'No signals are expected inside H at the selected count and settings. The corresponding probability is zero.';
  } else if (r.p_detect_pct >= 50) {
    verdictText = 'Under these scenario assumptions, the probability of at least one signal arriving now from inside H is at least 50%.';
  } else if (r.p_detect_pct >= 5) {
    verdictText = 'The model assigns a moderate probability to at least one signal arriving now from inside H. L changes the timing factor; H changes the search-area factor.';
  } else if (r.p_detect_pct >= 0.1) {
    verdictText = 'The model probability is low: the assumed timing and search-reach factors leave few of the ' + basisNoun + ' contributing signals in this scenario.';
  } else {
    verdictText = 'The model probability is very low under these priors and geometry. This number alone cannot explain or test observational non-detections.';
  }

  const distanceBarrierValue = 'H = ' + Math.round(r.H).toLocaleString('en-US') + ' light-years';
  const distanceBarrierCopy = r.is_external_reference && Number.isFinite(r.earth_distance)
    ? 'The target galaxy is about <strong>' + (r.earth_distance < 1e6 ? Math.round(r.earth_distance).toLocaleString('en-US') : (r.earth_distance / 1e6).toFixed(2) + ' million') + ' light-years</strong> away. The search-reach gate is zero unless the independent <strong>H</strong> setting exceeds that distance.'
    : 'Independently assumed reach for the modelled signal and receiver. The finite annulus calculation caps the effective geometric radius at ' + r.d_horizon.toLocaleString('en-US') + ' light-years; H is not determined by L or calibrated to a survey.';
  const withinRangeCopy = r.is_external_reference
    ? fmtHuman(r.N_within) + ' expected transmitter-bearing candidates in this target galaxy inside the assumed H reach'
    : fmtHuman(r.N_within) + (weighted3d ? ' expected transmitter-bearing candidates inside the 3D reach sphere' : ' expected transmitter-bearing candidates inside the exact observer-centred GHZ overlap');
  const combinedResultCopy = effectiveTemporalPct === null
    ? '= 0 because the assumed H reach does not overlap the GHZ annulus'
    : r.is_external_reference
    ? '= (' + fmtHuman(r.N_planets) + ' ' + basisNoun + ' × f_tx ' + String(r.f_tx) + ') × range gate × ' + fmtPct(effectiveTemporalPct)
    : '= (' + fmtHuman(r.N_planets) + ' ' + basisNoun + ' × f_tx ' + String(r.f_tx) + (weighted3d ? ') × weighted 3D fraction × ' : ') × exact overlap fraction × ') + fmtPct(effectiveTemporalPct);
  const formulaCopy = r.is_external_reference
    ? 'Formula: N̂ = (N<sub>model</sub> × f<sub>tx</sub> × assumed H range-gate) × p<sub>arrive</sub>(d<sub>Earth</sub>)<br>P(≥1 signal arriving now) = 1 − e<sup>−N̂</sup><br>'
    : weighted3d
    ? 'Formula: N̂ = N<sub>model</sub> × f<sub>tx</sub> × ∫₀ᴴ p<sub>arrive</sub>(d) dF₃ᴅ(d)<br>P(≥1 signal arriving now) = 1 − e<sup>−N̂</sup><br>'
    : 'Formula: N̂ = (N<sub>model</sub> × f<sub>tx</sub> / |GHZ annulus|) × ∫<sub>H reach ∩ GHZ</sub> p<sub>arrive</sub>(d) dA<br>P(≥1 signal arriving now) = 1 − e<sup>−N̂</sup><br>';
  const geometryFactor = r.is_external_reference
    ? Number(r.H >= r.earth_distance)
    : r.horizon_fraction;
  const geometryFactorLabel = r.is_external_reference ? 'range gate' : weighted3d ? 'weighted 3D fraction' : 'exact overlap fraction';
  const geometryFactorText = r.is_external_reference
    ? (geometryFactor > 0 ? '1 / inside assumed H reach' : '0 / outside assumed H reach')
    : (geometryFactor > 0 ? fmtPct(geometryFactor * 100) : '0%');
  const rawExpectedText = fmtN(r.N_det);
  const basisCopy =
    '<div style="font-size:9.5px;color:var(--text-dim);margin-bottom:8px;line-height:1.45;">' +
      'Count basis: <strong style="color:var(--text-bright);">' + basis.label + '</strong> ' +
      '<span style="opacity:.78;">(' + basis.note + ')</span> / ' +
      '<span class="bold-number">' + fmtHuman(basis.count) + '</span> ' + basisNoun + '.' +
    '</div>';

  resultsEl.innerHTML =
    basisCopy +
    buildDetectionGeometryDiagram(r) +
    '<div class="det-step-grid">' +
      '<div style="' + detectionCardStyle + '">' +
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--text-dim);margin-bottom:4px;">Step 0 / Transmitter prior</div>' +
        '<div style="font-size:11px;font-weight:700;color:var(--text-bright);">f_tx = ' + String(r.f_tx) + '</div>' +
        '<div style="font-size:9.5px;color:var(--text-dim);margin-top:3px;">This share of the active model output (' + basisNoun + ') is assumed ever to produce the modelled signal type. Search reach H is separate.</div>' +
        '<div style="font-size:10px;color:' + detectionLinkColor + ';font-weight:700;margin-top:5px;">' + fmtHuman(r.N_tx_total) + ' transmitter-bearing worlds in the modelled system</div>' +
      '</div>' +
      '<div style="' + detectionCardStyle + '">' +
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--text-dim);margin-bottom:4px;">Step 1 / Assumed search reach H</div>' +
        '<div style="font-size:11px;font-weight:700;color:var(--text-bright);">' + distanceBarrierValue + '</div>' +
        '<div style="font-size:9.5px;color:var(--text-dim);margin-top:3px;">' + distanceBarrierCopy + '</div>' +
        '<div style="font-size:10px;color:' + detectionLinkColor + ';font-weight:700;margin-top:5px;">' + withinRangeCopy + '</div>' +
      '</div>' +
      '<div style="' + detectionCardStyle + '">' +
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--text-dim);margin-bottom:4px;">Step 2 / Arrival-time overlap</div>' +
        '<div style="font-size:11px;font-weight:700;color:var(--text-bright);">' + timingValue + '</div>' +
        '<div style="font-size:9.5px;color:var(--text-dim);margin-top:3px;">' + timingExplanation + '</div>' +
        '<div style="font-size:10px;color:' + detectionPositiveColor + ';font-weight:700;margin-top:5px;">Reach and timing factors multiply →</div>' +
      '</div>' +
    '</div>' +
    (function(){
      var distLabel, distSub;
      var distTitle = r.is_external_reference ? 'Earth-reference distance gate' : 'Nearest arriving-signal source / conditional mean';
      var formatLy = function(value) {
        if (!Number.isFinite(value)) return '∞ light-years';
        if (value < 100) return value.toFixed(1) + ' light-years';
        if (value < 1e6) return Math.round(value).toLocaleString('en-US') + ' light-years';
        return (value / 1e6).toFixed(2) + ' million light-years';
      };
      var subPoissonWarning = r.N_det < 1
        ? '<div style="font-size:9.2px;color:var(--text-dim);margin-top:5px;line-height:1.35;"><strong>Mean below one:</strong> the expected count in the assumed scenario window is below one. P(0) = ' + fmtPct(Math.exp(-r.N_det) * 100) + '; P(at least one) can still exceed 50% when the mean exceeds ln 2.</div>'
        : '';
      if (r.is_external_reference && Number.isFinite(r.earth_distance)) {
        if (r.nearest_beyond_horizon) {
          distLabel = '-';
          distSub = 'The target galaxy sits about ' + (r.earth_distance < 1e6 ? Math.round(r.earth_distance).toLocaleString('en-US') + ' light-years' : (r.earth_distance / 1e6).toFixed(2) + ' million light-years') + ' away, beyond the independently assumed H search reach. The model gate is zero; this is not a physical light-travel limit.';
        } else {
          distLabel = r.earth_distance < 1e6 ? Math.round(r.earth_distance).toLocaleString('en-US') + ' light-years' : (r.earth_distance / 1e6).toFixed(2) + ' million light-years';
          distSub = r.N_det >= 1
            ? 'The target galaxy is inside assumed H reach. This does not establish that a real survey could observe its signals.'
            : 'The target galaxy is inside assumed H reach, but the timing factor leaves a low model probability.';
        }
      } else if (!Number.isFinite(nearestArriving)) {
        distLabel = '-';
        distSub = 'The model expects no arriving signal under these settings, so a nearest-source distance is undefined.';
      } else {
        var d = nearestArriving;
        distLabel = formatLy(d);
        if (r.nearest_beyond_horizon) {
          distTitle = 'Conditional mean beyond assumed reach';
          distLabel = formatLy(d) + ' <span style="font-size:10px;font-weight:400;color:' + detectionWarningColor + ';">(H reach: ' + formatLy(r.H) + ')</span>';
          distSub = 'Mean distance to the nearest source whose signal arrives now anywhere on the finite annulus, given at least one such source exists (P = ' + fmtExistencePct(pArrivingExists, true) + '). This mean exceeds H; it is not a located source or a light-travel waiting time.';
        } else {
          distSub = 'Mean distance to the nearest source whose signal arrives now anywhere on the finite annulus, given at least one such source exists (P = ' + fmtExistencePct(pArrivingExists, true) + '). The mean is within H, but this is not a located source.';
        }
      }
      return '<div style="' + detectionCardStyle + 'border-left:3px solid ' + detectionPositiveColor + ';margin-bottom:8px;">' +
        '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--text-dim);margin-bottom:4px;">' + distTitle + '</div>' +
        '<div style="font-size:15px;font-weight:800;color:' + (r.nearest_beyond_horizon ? detectionWarningColor : detectionPositiveColor) + ';">' + distLabel + '</div>' +
        '<div style="font-size:9.5px;color:var(--text-dim);margin-top:3px;">' + distSub + '</div>' +
        subPoissonWarning +
        '<div style="font-size:8.5px;color:var(--text-dim);margin-top:4px;opacity:.7;">' + (r.is_external_reference
          ? 'For external galaxies this is treated as an Earth-reference distance gate, not an internal GHZ nearest-neighbour gap.'
          : weighted3d ? 'Finite weighted 3D Poisson disk: distance is conditional on at least one arriving source in the whole disk; probability uses the reach sphere.'
          : 'Finite 2D Poisson annulus: d̄ = E[D | at least one arriving-signal source on the full GHZ]. The reported probability uses only the exact area inside H.') + '</div>' +
      '</div>';
    })() +
    '<div style="' + detectionCardStyle + 'border-left:3px solid ' + gaugeColor + ';margin-bottom:10px;">' +
      '<div style="font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.8px;color:var(--text-dim);margin-bottom:4px;">Combined result / ' + detectSemantics.headline + '</div>' +
      '<div style="font-size:16px;font-weight:800;color:' + gaugeColor + ';">' + fmtHuman(r.N_det) + '</div>' +
      '<div style="font-size:9.5px;color:var(--text-dim);margin-top:2px;">' + combinedResultCopy + '</div>' +
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:5px;margin-top:7px;font-size:9.2px;color:var(--text-dim);">' +
        '<span><strong style="color:var(--text-bright);">N<sub>model</sub></strong> = ' + fmtHuman(r.N_planets) + ' ' + basisNoun + '</span>' +
        '<span><strong style="color:var(--text-bright);">f<sub>tx</sub></strong> = ' + String(r.f_tx) + '</span>' +
        '<span><strong style="color:var(--text-bright);">' + geometryFactorLabel + '</strong> = ' + geometryFactorText + '</span>' +
        '<span><strong style="color:var(--text-bright);">' + timingLabel + '</strong> = ' + timingValue + '</span>' +
        '<span><strong style="color:var(--text-bright);">N̂</strong> = ' + rawExpectedText + '</span>' +
      '</div>' +
      '<div style="font-size:9px;color:var(--text-dim);margin-top:6px;line-height:1.45;">N̂ is an expected value, not a counted object. If N̂ is far below 1, the calculator displays the inverse form "1 in X" to make the small Poisson mean readable.</div>' +
    '</div>' +
    '<div style="margin-bottom:6px;font-size:10px;font-weight:700;color:var(--text-dim);">Conditional model probability of at least one signal arriving now from inside H:</div>' +
    '<div class="det-gauge">' +
      '<div class="det-gauge-track"><div class="det-gauge-fill" style="width:' + gaugePct + '%;background:' + gaugeColor + ';"></div></div>' +
      '<div class="det-gauge-label" style="color:' + gaugeColor + ';">' + pDetStr + '</div>' +
    '</div>' +
    (mcMixture && Number.isFinite(mcMixture.p_at_least_one_mc_mixture)
      ? '<div class="det-mixture-card" aria-label="Monte Carlo signal-arrival probability comparison">' +
          '<div class="det-mixture-title">Count uncertainty / two model summaries</div>' +
          '<div class="det-mixture-values">' +
            '<div><span>At selected ' + escapeHtml(basis.label) + '</span><strong>' + pDetStr + '</strong></div>' +
            '<div><span>Average across ' + mcMixture.sample_count.toLocaleString('en-US') + ' MC counts</span><strong>' +
              fmtPct(100 * mcMixture.p_at_least_one_mc_mixture) + '</strong></div>' +
          '</div>' +
          '<p>Each sampled count N<sub>i</sub> gets its own Poisson probability, then those probabilities are averaged. ' +
            'f<sub>tx</sub>, L and H stay fixed. The sampled count spread represents model assumptions, not an observational posterior or a calibrated survey chance.</p>' +
          (mixRangeAvailable
            ? '<div class="det-mixture-interval"><span>Central 95% sampled model range for conditional P</span><strong>' +
                fmtPct(100 * mixQ025) + '-' + fmtPct(100 * mixQ975) +
                '</strong><small>Endpoints transform the MC count q2.5 and q97.5 with the same fixed f<sub>tx</sub>, L and H. This is a sampled model interval, not a confidence interval from observations.</small></div>'
            : '') +
        '</div>'
      : '') +
    '<div style="font-size:10.5px;color:var(--text-dim);margin-top:10px;line-height:1.65;border-top:1px solid var(--border);padding-top:8px;">' +
      verdictText +
      ' <span style="opacity:.7;">Change <strong>L</strong> and <strong>H</strong> separately to inspect timing and search-area sensitivity.</span>' +
    '</div>' +
    '<div style="font-size:8.5px;color:var(--text-dim);margin-top:6px;opacity:.65;line-height:1.6;">' +
      formulaCopy +
      '<span style="color:' + detectionCautionColor + ';opacity:.9;">⚠ f<sub>tx</sub>, L and H are user-supplied assumptions. This is not an empirically calibrated survey-detection probability.</span>' +
    '</div>';
}
