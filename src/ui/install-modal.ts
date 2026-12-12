import type { Translations } from '../i18n';
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';

export type InstallPlatform = 'ios' | 'android' | 'desktop';

export function detectInstallPlatform(): InstallPlatform {
  if (typeof navigator === 'undefined') return 'desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|iPhone|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
    return 'ios';
  }
  if (/Android/i.test(ua)) {
    return 'android';
  }
  return 'desktop';
}

export function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  const mediaStandalone = window.matchMedia?.('(display-mode: standalone)').matches ?? false;
  return iosStandalone || mediaStandalone;
}

export interface InstallModalController {
  dialog: HTMLDialogElement;
  open: (t: Translations, canNativeInstall: boolean) => void;
  close: () => void;
}

export function createInstallModal(
  onTriggerNativeInstall: () => Promise<boolean>,
): InstallModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-dialog sheet-right';
  dialog.id = 'install-dialog';
  dialog.setAttribute('aria-labelledby', 'install-dialog-title');
  attachLightDismissFallback(dialog);

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'install-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  const body = document.createElement('div');
  body.className = 'sheet-body';
  dialog.append(header, body);

  let selectedPlatform: InstallPlatform = detectInstallPlatform();
  let lastT: Translations | null = null;
  let lastCanNative = false;

  function render(): void {
    const t = lastT;
    if (!t) return;

    titleEl.textContent = t.installModalTitle;
    closeBtn.setAttribute('aria-label', t.close);
    body.innerHTML = '';

    const lead = document.createElement('p');
    lead.className = 'cal-intro-desc';
    lead.textContent = t.installModalLead;
    body.append(lead);

    // One-tap native PWA install CTA when supported by Chrome/Edge/Android
    if (lastCanNative) {
      const nativeBox = document.createElement('div');
      nativeBox.className = 'settings-group';
      const cell = document.createElement('div');
      cell.className = 'settings-cell';

      const nativeBtn = document.createElement('button');
      nativeBtn.type = 'button';
      nativeBtn.className = 'primary-btn';
      nativeBtn.style.width = '100%';
      nativeBtn.innerHTML = `${ICONS.download}<span>${t.installNowBtn}</span>`;
      nativeBtn.addEventListener('click', async () => {
        const installed = await onTriggerNativeInstall();
        if (installed) {
          dialog.close();
        }
      });

      const hint = document.createElement('span');
      hint.className = 'setting-hint';
      hint.textContent = t.installNativeHint;

      cell.append(nativeBtn, hint);
      nativeBox.append(cell);
      body.append(nativeBox);
    }

    // Platform switcher (iOS / Android / Desktop)
    const platformSeg = document.createElement('div');
    platformSeg.className = 'segmented';
    const platforms: Array<{ id: InstallPlatform; label: string }> = [
      { id: 'ios', label: 'iPhone / iPad' },
      { id: 'android', label: 'Android' },
      { id: 'desktop', label: t.installPlatformDesktop },
    ];
    for (const p of platforms) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = p.label;
      btn.setAttribute('aria-pressed', String(selectedPlatform === p.id));
      btn.addEventListener('click', () => {
        selectedPlatform = p.id;
        render();
      });
      platformSeg.append(btn);
    }
    body.append(platformSeg);

    // Steps card
    const stepsGroup = document.createElement('div');
    stepsGroup.className = 'settings-group';
    const stepsCell = document.createElement('div');
    stepsCell.className = 'settings-cell';

    const stepsList = document.createElement('ol');
    stepsList.className = 'install-guide-list';
    const steps =
      selectedPlatform === 'ios'
        ? t.installStepsIos
        : selectedPlatform === 'android'
          ? t.installStepsAndroid
          : t.installStepsDesktop;

    for (const stepText of steps) {
      const li = document.createElement('li');
      li.textContent = stepText;
      stepsList.append(li);
    }

    stepsCell.append(stepsList);

    if (selectedPlatform === 'ios') {
      const iosNote = document.createElement('span');
      iosNote.className = 'setting-hint';
      iosNote.textContent = t.installIosSafariNote;
      stepsCell.append(iosNote);
    }

    stepsGroup.append(stepsCell);
    body.append(stepsGroup);

    // Benefits footnote
    const benefits = document.createElement('span');
    benefits.className = 'setting-hint';
    benefits.textContent = t.installBenefitsNote;
    body.append(benefits);
  }

  return {
    dialog,
    open(t, canNativeInstall) {
      lastT = t;
      lastCanNative = canNativeInstall;
      selectedPlatform = detectInstallPlatform();
      render();
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}

