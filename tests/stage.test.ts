import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getTranslations } from '../src/i18n';
import { getDefaultSettings } from '../src/storage/settings';
import { createStage } from '../src/ui/stage';

function dispatchTouch(
  el: HTMLElement,
  type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel',
  x: number,
  y: number,
): void {
  const ev = new Event(type, { bubbles: true, cancelable: true }) as Event & {
    touches: Array<{ clientX: number; clientY: number }>;
    changedTouches: Array<{ clientX: number; clientY: number }>;
  };
  const pt = { clientX: x, clientY: y };
  ev.touches = type === 'touchend' || type === 'touchcancel' ? [] : [pt];
  ev.changedTouches = [pt];
  el.dispatchEvent(ev);
}

describe('Stage touch gestures & Hold-to-Read', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const sampleToken = {
    text: 'unline',
    pauseFactor: 1,
    isSentenceStart: true,
    isParagraphEnd: false,
    chapterIndex: 0,
  };

  it('plays on hold and pauses immediately on release in dedicated Hold-to-Read mode', () => {
    const onStageTap = vi.fn();
    const onHoldStart = vi.fn();
    const onHoldEnd = vi.fn();
    const onSwipePrev = vi.fn();
    const onSwipeNext = vi.fn();

    const stage = createStage({
      onStageTap,
      onHoldStart,
      onHoldEnd,
      onSwipePrev,
      onSwipeNext,
      onRestart: vi.fn(),
    });

    const settings = { ...getDefaultSettings('en'), holdToRead: true };
    const t = getTranslations('en');
    stage.renderWord([sampleToken], 0, [sampleToken], settings, false, false, t);

    dispatchTouch(stage.element, 'touchstart', 200, 300);
    vi.advanceTimersByTime(80);
    expect(onHoldStart).toHaveBeenCalledTimes(1);
    expect(stage.element.classList.contains('is-holding')).toBe(true);

    dispatchTouch(stage.element, 'touchend', 200, 300);
    expect(onHoldEnd).toHaveBeenCalledTimes(1);
    expect(stage.element.classList.contains('is-holding')).toBe(false);

    // Synthetic click right after touchend must not toggle playback back on
    stage.element.click();
    expect(onStageTap).not.toHaveBeenCalled();
  });

  it('supports intuitive long-press Hold-to-Read even in default Tap mode without breaking quick tap', () => {
    const onStageTap = vi.fn();
    const onHoldStart = vi.fn();
    const onHoldEnd = vi.fn();

    const stage = createStage({
      onStageTap,
      onHoldStart,
      onHoldEnd,
      onSwipePrev: vi.fn(),
      onSwipeNext: vi.fn(),
      onRestart: vi.fn(),
    });

    const settings = { ...getDefaultSettings('en'), holdToRead: false };
    const t = getTranslations('en');
    stage.renderWord([sampleToken], 0, [sampleToken], settings, false, false, t);

    // Quick tap (< 260ms) triggers normal tap
    dispatchTouch(stage.element, 'touchstart', 200, 300);
    vi.advanceTimersByTime(90);
    dispatchTouch(stage.element, 'touchend', 200, 300);
    stage.element.click();
    expect(onHoldStart).not.toHaveBeenCalled();
    expect(onStageTap).toHaveBeenCalledTimes(1);

    // Long press (>= 260ms) starts Hold-to-Read and pauses on lift
    dispatchTouch(stage.element, 'touchstart', 200, 300);
    vi.advanceTimersByTime(280);
    expect(onHoldStart).toHaveBeenCalledTimes(1);
    dispatchTouch(stage.element, 'touchend', 200, 300);
    expect(onHoldEnd).toHaveBeenCalledTimes(1);
  });

  it('cancels hold cleanly on horizontal swipe and invokes sentence skip', () => {
    const onHoldStart = vi.fn();
    const onHoldEnd = vi.fn();
    const onSwipeNext = vi.fn();

    const stage = createStage({
      onStageTap: vi.fn(),
      onHoldStart,
      onHoldEnd,
      onSwipePrev: vi.fn(),
      onSwipeNext,
      onRestart: vi.fn(),
    });

    const settings = { ...getDefaultSettings('en'), holdToRead: true };
    stage.renderWord([sampleToken], 0, [sampleToken], settings, false, false, getTranslations('en'));

    dispatchTouch(stage.element, 'touchstart', 260, 300);
    vi.advanceTimersByTime(30);
    dispatchTouch(stage.element, 'touchmove', 160, 302);
    dispatchTouch(stage.element, 'touchend', 160, 302);

    expect(onHoldStart).not.toHaveBeenCalled();
    expect(onSwipeNext).toHaveBeenCalledTimes(1);
  });
});

