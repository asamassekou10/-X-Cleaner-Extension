/**
 * DOM utility functions
 */

/**
 * Delay helper
 */
export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Scroll element into view
 */
export function scrollIntoView(element: Element, options?: ScrollIntoViewOptions): void {
  element.scrollIntoView({
    behavior: 'smooth',
    block: 'center',
    ...options,
  });
}

/**
 * Scroll page by amount
 */
export function scrollBy(x: number, y: number): void {
  window.scrollBy({
    left: x,
    top: y,
    behavior: 'smooth',
  });
}

/**
 * Click element with error handling
 */
export function clickElement(element: HTMLElement): boolean {
  try {
    element.click();
    return true;
  } catch (error) {
    console.error('Error clicking element:', error);
    return false;
  }
}

/**
 * Close any open menus by clicking body
 */
export function closeMenus(): void {
  document.body.click();
}

/**
 * Add visual feedback to element (for debugging)
 */
export function addVisualFeedback(
  element: HTMLElement,
  style: Partial<CSSStyleDeclaration>
): void {
  const originalStyle: Record<string, string> = {};
  const styleObj = element.style as unknown as Record<string, string>;
  Object.keys(style).forEach((key) => {
    const styleKey = key as string;
    originalStyle[styleKey] = styleObj[styleKey] || '';
    styleObj[styleKey] = (style[styleKey as keyof CSSStyleDeclaration] as string) || '';
  });

  // Store original styles for cleanup
  (element as HTMLElement & { __originalStyles?: Record<string, string> }).__originalStyles =
    originalStyle;
}

/**
 * Remove visual feedback from element
 */
export function removeVisualFeedback(element: HTMLElement): void {
  const el = element as HTMLElement & { __originalStyles?: Record<string, string> };
  if (el.__originalStyles) {
    const styleObj = element.style as unknown as Record<string, string>;
    Object.keys(el.__originalStyles).forEach((key) => {
      styleObj[key] = el.__originalStyles![key];
    });
    delete el.__originalStyles;
  }
}

/**
 * Wait for element to appear in DOM
 */
export function waitForElement(
  selector: string,
  timeout: number = 5000
): Promise<Element | null> {
  return new Promise((resolve) => {
    const element = document.querySelector(selector);
    if (element) {
      resolve(element);
      return;
    }

    const observer = new MutationObserver(() => {
      const el = document.querySelector(selector);
      if (el) {
        observer.disconnect();
        resolve(el);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
    });

    setTimeout(() => {
      observer.disconnect();
      resolve(null);
    }, timeout);
  });
}

