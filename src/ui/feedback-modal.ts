import { APP_VERSION, FEEDBACK_ENDPOINT, resolveGithubRepoUrl } from '../config/app-meta';
import type { BookFormat, ReaderSettings } from '../core/types';
import type { Translations } from '../i18n';
import { attachLightDismissFallback } from './dialogs';
import { ICONS } from './icons';
import { isRunningStandalone } from './install-modal';

export type FeedbackTagId = 'speed' | 'formats' | 'beat' | 'mobile' | 'idea';

export interface FeedbackContextSnapshot {
  settings: ReaderSettings;
  bookFormat?: BookFormat;
}

export interface FeedbackPayload {
  rating: number;
  tags: FeedbackTagId[];
  comment: string;
  setupSummary?: string;
}

export interface FeedbackModalController {
  dialog: HTMLDialogElement;
  open: (ctx: FeedbackContextSnapshot, t: Translations) => void;
  close: () => void;
}

export function buildAnonymousSetupSummary(ctx: FeedbackContextSnapshot): string {
  const isTouch =
    typeof window !== 'undefined' && (window.matchMedia?.('(pointer: coarse)').matches ?? false);
  const device = isTouch ? 'mobile/touch' : 'desktop';
  const mode = isRunningStandalone() ? 'pwa' : 'browser';
  const parts = [
    `v${APP_VERSION}`,
    `lang=${ctx.settings.language}`,
    `theme=${ctx.settings.theme}`,
    `wpm=${ctx.settings.wpm}`,
    `beat=${ctx.settings.beatMode}`,
    `device=${device}/${mode}`,
  ];
  if (ctx.bookFormat) {
    parts.push(`format=${ctx.bookFormat}`);
  }
  return parts.join(' · ');
}

export function formatFeedbackText(payload: FeedbackPayload): string {
  const stars = payload.rating > 0 ? `${'★'.repeat(payload.rating)}${'☆'.repeat(5 - payload.rating)} (${payload.rating}/5)` : 'Not rated';
  const lines = [`Rating: ${stars}`];
  if (payload.tags.length > 0) {
    lines.push(`Topics: ${payload.tags.join(', ')}`);
  }
  if (payload.comment.trim()) {
    lines.push('', payload.comment.trim());
  }
  if (payload.setupSummary) {
    lines.push('', `Setup: ${payload.setupSummary}`);
  }
  return lines.join('\n');
}

export function buildGithubFeedbackUrl(payload: FeedbackPayload, repoUrl = resolveGithubRepoUrl()): string {
  const ratingTag = payload.rating > 0 ? `${payload.rating}/5` : 'note';
  const topicSuffix = payload.tags.length > 0 ? ` · ${payload.tags.join(', ')}` : '';
  const title = `[Feedback] ${ratingTag}${topicSuffix}`;
  const body = formatFeedbackText(payload);
  const params = new URLSearchParams({
    title,
    body,
    labels: 'feedback',
  });
  return `${repoUrl.replace(/\/+$/, '')}/issues/new?${params.toString()}`;
}

export function createFeedbackModal(callbacks: {
  onSubmitted: () => void;
  onCopied: () => void;
}): FeedbackModalController {
  const dialog = document.createElement('dialog');
  dialog.className = 'sheet-dialog sheet-right';
  dialog.id = 'feedback-dialog';
  dialog.setAttribute('aria-labelledby', 'feedback-dialog-title');
  attachLightDismissFallback(dialog);

  const header = document.createElement('div');
  header.className = 'sheet-header';
  const titleEl = document.createElement('h1');
  titleEl.id = 'feedback-dialog-title';
  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'icon-btn';
  closeBtn.innerHTML = ICONS.close;
  closeBtn.addEventListener('click', () => dialog.close());
  header.append(titleEl, closeBtn);

  const body = document.createElement('div');
  body.className = 'sheet-body';
  dialog.append(header, body);

  let rating = 0;
  let selectedTags = new Set<FeedbackTagId>();
  let commentText = '';
  let includeSetup = true;
  let isSending = false;
  let isDone = false;
  let errorText = '';

  function render(ctx: FeedbackContextSnapshot, t: Translations): void {
    titleEl.textContent = t.feedbackTitle;
    closeBtn.setAttribute('aria-label', t.close);
    body.innerHTML = '';

    if (isDone) {
      const thanks = document.createElement('div');
      thanks.className = 'feedback-thanks';

      const heading = document.createElement('h2');
      heading.className = 'feedback-thanks-title';
      heading.textContent = t.feedbackThanksTitle;

      const sub = document.createElement('p');
      sub.className = 'install-lead';
      sub.textContent = t.feedbackThanksDesc;

      const actions = document.createElement('div');
      actions.className = 'feedback-actions';

      const starLink = document.createElement('a');
      starLink.className = 'primary-btn';
      starLink.href = resolveGithubRepoUrl();
      starLink.target = '_blank';
      starLink.rel = 'noopener noreferrer';
      starLink.innerHTML = `${ICONS.github}<span>${t.feedbackStarGithub}</span>`;

      const doneBtn = document.createElement('button');
      doneBtn.type = 'button';
      doneBtn.className = 'ghost-btn';
      doneBtn.textContent = t.close;
      doneBtn.addEventListener('click', () => dialog.close());

      actions.append(starLink, doneBtn);
      thanks.append(heading, sub, actions);
      body.append(thanks);
      return;
    }

    const privacyNote = document.createElement('p');
    privacyNote.className = 'feedback-privacy-note';
    privacyNote.textContent = t.feedbackPrivacyNote;
    body.append(privacyNote);

    // 1. Star rating
    const ratingBlock = document.createElement('section');
    ratingBlock.className = 'settings-block';
    const ratingHead = document.createElement('div');
    ratingHead.className = 'settings-block-head';
    ratingHead.innerHTML = `<h2 class="settings-section-title">${t.feedbackRatingLabel}</h2>`;
    ratingBlock.append(ratingHead);

    const ratingGroup = document.createElement('div');
    ratingGroup.className = 'settings-group';
    const ratingCell = document.createElement('div');
    ratingCell.className = 'settings-cell';

    const starsRow = document.createElement('div');
    starsRow.className = 'feedback-stars';
    starsRow.setAttribute('role', 'radiogroup');
    starsRow.setAttribute('aria-label', t.feedbackRatingLabel);

    for (let value = 1; value <= 5; value++) {
      const starBtn = document.createElement('button');
      starBtn.type = 'button';
      starBtn.className = `feedback-star-btn${value <= rating ? ' is-filled' : ''}`;
      starBtn.setAttribute('role', 'radio');
      starBtn.setAttribute('aria-checked', String(value === rating));
      starBtn.setAttribute('aria-label', `${value} / 5`);
      starBtn.innerHTML = value <= rating ? ICONS.starFilled : ICONS.star;
      starBtn.addEventListener('click', () => {
        rating = value;
        errorText = '';
        render(ctx, t);
      });
      starsRow.append(starBtn);
    }

    const ratingHint = document.createElement('span');
    ratingHint.className = 'setting-hint';
    ratingHint.textContent = rating > 0 ? t.feedbackRatingLabels[rating - 1] : t.feedbackRatingPrompt;

    ratingCell.append(starsRow, ratingHint);
    ratingGroup.append(ratingCell);
    ratingBlock.append(ratingGroup);

    // 2. Quick topic chips
    const tagsBlock = document.createElement('section');
    tagsBlock.className = 'settings-block';
    const tagsHead = document.createElement('div');
    tagsHead.className = 'settings-block-head';
    tagsHead.innerHTML = `<h2 class="settings-section-title">${t.feedbackTopicsLabel}</h2>`;
    tagsBlock.append(tagsHead);

    const tagsWrap = document.createElement('div');
    tagsWrap.className = 'feedback-tags';
    const tagIds: FeedbackTagId[] = ['speed', 'formats', 'beat', 'mobile', 'idea'];
    for (const id of tagIds) {
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'feedback-tag-btn';
      chip.textContent = t.feedbackTags[id];
      chip.setAttribute('aria-pressed', String(selectedTags.has(id)));
      chip.addEventListener('click', () => {
        if (selectedTags.has(id)) {
          selectedTags.delete(id);
        } else {
          selectedTags.add(id);
        }
        chip.setAttribute('aria-pressed', String(selectedTags.has(id)));
      });
      tagsWrap.append(chip);
    }
    tagsBlock.append(tagsWrap);

    // 3. Free-text comment
    const commentField = document.createElement('div');
    commentField.className = 'field';
    const commentLabel = document.createElement('label');
    commentLabel.htmlFor = 'feedback-comment-area';
    commentLabel.textContent = t.feedbackCommentLabel;
    const textarea = document.createElement('textarea');
    textarea.id = 'feedback-comment-area';
    textarea.className = 'text-area feedback-textarea';
    textarea.placeholder = t.feedbackCommentPlaceholder;
    textarea.value = commentText;
    textarea.addEventListener('input', () => {
      commentText = textarea.value;
      if (errorText) {
        errorText = '';
        errEl.hidden = true;
      }
    });
    commentField.append(commentLabel, textarea);

    // 4. Transparent opt-in setup summary
    const setupSummary = buildAnonymousSetupSummary(ctx);
    const setupGroup = document.createElement('div');
    setupGroup.className = 'settings-group';
    const setupCell = document.createElement('div');
    setupCell.className = 'settings-cell';
    const setupRow = document.createElement('div');
    setupRow.className = 'setting-row';
    const setupLabelGroup = document.createElement('div');
    setupLabelGroup.className = 'setting-label-group';
    const setupLabel = document.createElement('label');
    setupLabel.className = 'setting-label';
    setupLabel.htmlFor = 'feedback-include-setup';
    setupLabel.textContent = t.feedbackIncludeSetup;
    const setupHint = document.createElement('span');
    setupHint.className = 'setting-hint';
    setupHint.textContent = setupSummary;
    setupLabelGroup.append(setupLabel, setupHint);

    const setupSwitch = document.createElement('input');
    setupSwitch.id = 'feedback-include-setup';
    setupSwitch.type = 'checkbox';
    setupSwitch.setAttribute('role', 'switch');
    setupSwitch.className = 'rx-switch';
    setupSwitch.checked = includeSetup;
    setupSwitch.addEventListener('change', () => {
      includeSetup = setupSwitch.checked;
    });
    setupRow.append(setupLabelGroup, setupSwitch);
    setupCell.append(setupRow);
    setupGroup.append(setupCell);

    const errEl = document.createElement('p');
    errEl.className = 'feedback-error';
    errEl.hidden = !errorText;
    errEl.textContent = errorText;

    const getPayload = (): FeedbackPayload => ({
      rating,
      tags: Array.from(selectedTags),
      comment: commentText.trim(),
      setupSummary: includeSetup ? setupSummary : undefined,
    });

    const hasContent = (): boolean => rating > 0 || commentText.trim().length > 0 || selectedTags.size > 0;

    // 5. Actions
    const actions = document.createElement('div');
    actions.className = 'feedback-actions';

    if (FEEDBACK_ENDPOINT) {
      const sendBtn = document.createElement('button');
      sendBtn.type = 'button';
      sendBtn.className = 'primary-btn';
      sendBtn.disabled = isSending;
      sendBtn.textContent = isSending ? t.feedbackSending : t.feedbackSendDirect;
      sendBtn.addEventListener('click', async () => {
        if (!hasContent()) {
          errorText = t.feedbackValidationError;
          errEl.textContent = errorText;
          errEl.hidden = false;
          return;
        }
        isSending = true;
        sendBtn.disabled = true;
        sendBtn.textContent = t.feedbackSending;
        try {
          const payload = getPayload();
          const res = await fetch(FEEDBACK_ENDPOINT, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(payload),
          });
          if (!res.ok) throw new Error('HTTP_ERROR');
          isDone = true;
          isSending = false;
          callbacks.onSubmitted();
          render(ctx, t);
        } catch {
          isSending = false;
          errorText = t.feedbackSendError;
          render(ctx, t);
        }
      });
      actions.append(sendBtn);
    }

    const githubBtn = document.createElement('button');
    githubBtn.type = 'button';
    githubBtn.className = FEEDBACK_ENDPOINT ? 'ghost-btn' : 'primary-btn';
    githubBtn.innerHTML = `${ICONS.github}<span>${t.feedbackSendGithub}</span>`;
    githubBtn.addEventListener('click', () => {
      if (!hasContent()) {
        errorText = t.feedbackValidationError;
        errEl.textContent = errorText;
        errEl.hidden = false;
        return;
      }
      const url = buildGithubFeedbackUrl(getPayload());
      window.open(url, '_blank', 'noopener,noreferrer');
      isDone = true;
      callbacks.onSubmitted();
      render(ctx, t);
    });
    actions.append(githubBtn);

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'ghost-btn';
    copyBtn.textContent = t.feedbackCopyBtn;
    copyBtn.addEventListener('click', async () => {
      if (!hasContent()) {
        errorText = t.feedbackValidationError;
        errEl.textContent = errorText;
        errEl.hidden = false;
        return;
      }
      try {
        await navigator.clipboard.writeText(formatFeedbackText(getPayload()));
        callbacks.onCopied();
      } catch {
        // Fallback ignored if clipboard denied
      }
    });
    actions.append(copyBtn);

    body.append(ratingBlock, tagsBlock, commentField, setupGroup, errEl, actions);
  }

  return {
    dialog,
    open(ctx, t) {
      rating = 0;
      selectedTags = new Set();
      commentText = '';
      includeSetup = true;
      isSending = false;
      isDone = false;
      errorText = '';
      render(ctx, t);
      body.scrollTop = 0;
      if (!dialog.open) dialog.showModal();
    },
    close() {
      if (dialog.open) dialog.close();
    },
  };
}

