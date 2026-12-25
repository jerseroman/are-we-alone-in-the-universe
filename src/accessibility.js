function setPressedState(el, active) {
  if (!el) return;
  el.classList.toggle('active', active);
  el.setAttribute('aria-pressed', active ? 'true' : 'false');
}


function initAccessibilityHelpers() {
  const galaxy = document.getElementById('enable-galaxy-settings');
  if (galaxy) {
    galaxy.setAttribute('role', 'switch');
    galaxy.tabIndex = 0;
    galaxy.setAttribute('aria-label', 'Custom galaxy settings');
    const sync = () => galaxy.setAttribute('aria-checked', String(galaxy.classList.contains('enabled')));
    sync();
    new MutationObserver(sync).observe(galaxy, { attributes: true, attributeFilter: ['class'] });
    galaxy.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); galaxy.click(); }
    });
  }
  document.querySelectorAll('input[id],select[id]').forEach(field => {
    if (field.labels?.length || field.hasAttribute('aria-labelledby') || field.hasAttribute('aria-label')) return;
    const group = field.closest('.adv-field,.input-card,.sim-option-field') || field.parentElement;
    const label = group?.querySelector('label:not([for]),.sim-option-label')?.cloneNode(true);
    label?.querySelectorAll('button,a,.tooltip,.info-icon,.calibration-badge').forEach(el => el.remove());
    const base = label?.textContent.trim().replace(/\s+/g, ' ') || field.id.replace(/[_-]/g, ' ');
    const suffix = field.id.endsWith('_min') ? ' minimum' : field.id.endsWith('_max') ? ' maximum' : '';
    field.setAttribute('aria-label', base + suffix);
  });
  const tooltip = byId('copy-tooltip');
  if (tooltip) {
    tooltip.setAttribute('role', 'status');
    tooltip.setAttribute('aria-live', 'polite');
  }

  const shareLabels = {
    'share-twitter': 'Share on X',
    'share-reddit': 'Share on Reddit',
    'share-facebook': 'Share on Facebook',
    'share-linkedin': 'Share on LinkedIn',
    'share-whatsapp': 'Share on WhatsApp',
    'share-email': 'Share by email'
  };

  Object.entries(shareLabels).forEach(([id, label]) => {
    const el = byId(id);
    if (el && !el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
  });

  // Native buttons derive their accessible name from their visible text. Copying
  // that text into aria-label freezes the name when a control is relabelled.

  const informationTriggers = [...document.querySelectorAll('.tooltip')];
  const closeInformation = trigger => {
    trigger.classList.remove('is-open');
    trigger.setAttribute('aria-expanded', 'false');
  };
  informationTriggers.forEach((trigger, index) => {
    if (trigger.dataset.tooltipBound === 'true') return;
    const content = trigger.querySelector('.tooltiptext');
    if (!content) return;
    trigger.dataset.tooltipBound = 'true';
    content.id ||= `parameter-information-${index + 1}`;
    const title = content.querySelector('strong')?.textContent?.trim() ||
      trigger.closest('.input-card')?.querySelector('label')?.textContent?.trim() ||
      'this parameter';
    trigger.setAttribute('role', 'button');
    trigger.setAttribute('tabindex', '0');
    trigger.setAttribute('aria-label', `Information about ${title}`);
    trigger.setAttribute('aria-controls', content.id);
    trigger.setAttribute('aria-describedby', content.id);
    trigger.setAttribute('aria-expanded', 'false');
    const icon = trigger.querySelector('img');
    if (icon) icon.alt = '';

    const openInformation = () => {
      const wasOpen = trigger.classList.contains('is-open');
      informationTriggers.forEach(other => {
        if (other !== trigger && other.classList.contains('is-open')) closeInformation(other);
      });
      trigger.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      if (!wasOpen && window.matchMedia?.('(max-width: 820px)').matches) {
        requestAnimationFrame(() => {
          const rect = content.getBoundingClientRect();
          const stickyBottom = document.querySelector('.static-research-shell')?.getBoundingClientRect().bottom || 0;
          const lowerLimit = window.innerHeight - 12;
          if (rect.bottom > lowerLimit) {
            window.scrollBy({ top: rect.bottom - lowerLimit, behavior: 'smooth' });
          } else if (rect.top < stickyBottom + 8) {
            window.scrollBy({ top: rect.top - stickyBottom - 8, behavior: 'smooth' });
          }
        });
      }
    };
    trigger.addEventListener('focus', openInformation);
    trigger.addEventListener('blur', () => closeInformation(trigger));
    trigger.addEventListener('click', openInformation);
    trigger.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openInformation();
      } else if (event.key === 'Escape') {
        event.preventDefault();
        closeInformation(trigger);
      }
    });
  });
  if (!document.documentElement.dataset.informationDismissBound) {
    document.documentElement.dataset.informationDismissBound = 'true';
    document.addEventListener('pointerdown', event => {
      informationTriggers.forEach(trigger => {
        if (!trigger.contains(event.target) && trigger.classList.contains('is-open')) {
          closeInformation(trigger);
        }
      });
    });
  }

  // Calibration badges show their explanation on hover and keyboard focus. Touch screens have
  // neither, so a tap toggles it too; Escape or a tap elsewhere closes it. The explanation is
  // drawn with ::after, which is not reliably exposed, so it is also the badge's description.
  const badges = [...document.querySelectorAll('.calibration-badge[data-tooltip]')];
  badges.forEach(badge => {
    if (badge.dataset.badgeBound === 'true') return;
    badge.dataset.badgeBound = 'true';
    badge.setAttribute('aria-description', badge.dataset.tooltip);
    badge.addEventListener('click', () => {
      const open = !badge.classList.contains('is-open');
      badges.forEach(other => other.classList.remove('is-open'));
      badge.classList.toggle('is-open', open);
      badge.classList.remove('is-dismissed');
    });
    // Escape hides the explanation even while keyboard focus or the pointer keeps the badge
    // in its :focus-visible or :hover state, until focus leaves or the pointer comes back.
    badge.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        badge.classList.remove('is-open');
        badge.classList.add('is-dismissed');
      }
    });
    const reset = () => badge.classList.remove('is-dismissed');
    badge.addEventListener('blur', reset);
    badge.addEventListener('mouseenter', reset);
  });
  if (badges.length && !document.documentElement.dataset.badgeDismissBound) {
    document.documentElement.dataset.badgeDismissBound = 'true';
    document.addEventListener('pointerdown', event => {
      badges.forEach(badge => {
        if (!badge.contains(event.target)) badge.classList.remove('is-open');
      });
    });
  }

  // Card source icons (↗): the image alone is named "Link". Name each icon after the card's
  // first source link (same destination preferred), or after the parameter otherwise.
  document.querySelectorAll('.card-icons > a[href]').forEach(link => {
    if (link.dataset.sourceNamed === 'true') return;
    link.dataset.sourceNamed = 'true';
    const card = link.closest('.input-card, .adv-module-card') || link.parentElement;
    const sources = [...card.querySelectorAll('a.source-link[aria-label]')];
    const match = sources.find(a => a.getAttribute('href') === link.getAttribute('href')) || sources[0];
    const parameter = card.querySelector('.tooltiptext strong')?.textContent?.trim() ||
      card.querySelector('label')?.textContent?.trim() || 'this parameter';
    const name = match ? match.getAttribute('aria-label') : `Open source for ${parameter}`;
    link.setAttribute('aria-label', `${name} (opens in a new tab)`);
    const icon = link.querySelector('img');
    if (icon) icon.alt = '';
  });

  // Interval (±) buttons: name the parameter and expose whether its min/max row is shown.
  document.querySelectorAll('.interval-toggle').forEach(button => {
    const match = /toggleInterval\('([^']+)'\)/.exec(button.getAttribute('onclick') || '');
    if (!match) return;
    const id = match[1];
    const label = button.closest('.input-card')?.querySelector('label')?.textContent?.trim() || id;
    button.setAttribute('aria-label', `Sampling interval (min and max) for ${label}`);
    button.setAttribute('aria-controls', `interval-${id}`);
    button.setAttribute('aria-expanded', document.getElementById(`interval-${id}`)?.classList.contains('visible') ? 'true' : 'false');
  });
}
window.initAccessibilityHelpers = initAccessibilityHelpers;

