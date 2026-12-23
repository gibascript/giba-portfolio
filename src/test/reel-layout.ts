import { vi } from 'vitest';

/** Heights, in pixels, of the editor reel and of each chapter in it. */
type ReelLayout = {
  reelHeight: number;
  chapterHeight: number;
};

/**
 * Gives the editor reel (`main`) and its chapters (`data-chapter`) the layout
 * jsdom does not compute, and holds its smooth scrolls for the test to play.
 * An instant scroll still moves at once.
 *
 * @returns `scrollReel`, which moves the reel as the visitor or the browser
 * would; `scrollsTo`, the target of the last smooth scroll, `null` before one;
 * and `setLayout`, which changes the heights.
 */
export function mockReelLayout(initial: ReelLayout) {
  let layout = initial;
  let smoothTarget: number | null = null;
  const instantScroll = Element.prototype.scrollTo as (
    this: Element,
    options: ScrollToOptions,
  ) => void;

  vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(
    () => layout.reelHeight,
  );
  vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(
    function scrollHeight(this: Element) {
      return (
        this.querySelectorAll('[data-chapter]').length * layout.chapterHeight
      );
    },
  );
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
    function rect(this: Element) {
      const reel = this.closest('main');
      const index = this.hasAttribute('data-chapter')
        ? [...reel!.querySelectorAll('[data-chapter]')].indexOf(this)
        : -1;

      return index < 0
        ? new DOMRect()
        : new DOMRect(
            0,
            index * layout.chapterHeight - reel!.scrollTop,
            800,
            layout.chapterHeight,
          );
    },
  );
  vi.spyOn(Element.prototype, 'scrollTo').mockImplementation(function scrollTo(
    this: Element,
    options?: ScrollToOptions | number,
  ) {
    const scroll = options as ScrollToOptions;

    if (scroll.behavior === 'smooth') {
      smoothTarget = scroll.top ?? null;
    } else {
      instantScroll.call(this, scroll);
    }
  });

  return {
    scrollReel: (top: number) => {
      const reel = document.querySelector('main')!;
      reel.scrollTop = top;
      reel.dispatchEvent(new Event('scroll'));
    },
    scrollsTo: () => smoothTarget,
    setLayout: (next: ReelLayout) => {
      layout = next;
    },
  };
}
