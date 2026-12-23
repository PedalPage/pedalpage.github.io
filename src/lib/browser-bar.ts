/** Gives the bar of the browser or the installed app the color of the theme on the page. */
export function colorBrowserBar(): void {
  const surface = getComputedStyle(document.documentElement).getPropertyValue('--surface');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface);
}
