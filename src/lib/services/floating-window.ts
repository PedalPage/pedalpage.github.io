// A small always-on-top window (Document Picture-in-Picture) that uses the app's styles.
declare global {
  interface Window {
    documentPictureInPicture?: {
      requestWindow(options: { width: number; height: number }): Promise<Window>;
    };
  }
}

export const floatingSupported =
  typeof window !== 'undefined' && window.documentPictureInPicture !== undefined;

/** Needs a user gesture. The browser allows one such window at a time. */
export async function openFloatingWindow(width: number, height: number): Promise<Window> {
  if (!window.documentPictureInPicture) throw new Error('Floating windows are not supported.');
  const floating = await window.documentPictureInPicture.requestWindow({ width, height });
  for (const node of document.querySelectorAll('style, link[rel="stylesheet"]')) {
    const copy = floating.document.importNode(node, true);
    if (node instanceof HTMLLinkElement) copy.setAttribute('href', node.href);
    floating.document.head.append(copy);
  }
  return floating;
}
