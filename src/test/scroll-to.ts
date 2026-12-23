/**
 * jsdom lacks `Element.scrollTo`: this stand-in moves the element at once,
 * whatever the `behavior`, and fires `scroll` when it moved.
 */
export function installScrollToPolyfill() {
  Element.prototype.scrollTo = function scrollTo(
    options?: ScrollToOptions | number,
  ) {
    const top = typeof options === 'object' ? options.top : undefined;

    if (top !== undefined && top !== this.scrollTop) {
      this.scrollTop = top;
      this.dispatchEvent(new Event('scroll'));
    }
  };
}
