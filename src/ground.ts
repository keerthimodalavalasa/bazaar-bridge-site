/** The bright colour of the whole page, also behind it when a phone pulls it down */
export function setGround(colour: string) {
  document.documentElement.style.setProperty('--bb-ground', colour);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
}
