/* Newsletter → Google Sheets. The only place the Apps Script URL lives.
 * Paste the web app URL ending in /exec (see apps-script/README.md).
 * This URL is public by design — never put API keys, tokens or passwords here.
 * While it is empty the form shows "temporarily unavailable" and saves nothing. */
window.SARLE_NEWSLETTER = {
  // Cloudflare Turnstile SITE key (public). Empty = no captcha on the forms.
  // The SECRET key never goes here: it is a Script Property in Apps Script.
  turnstileSiteKey: '',
  endpoint: 'https://script.google.com/macros/s/AKfycbzJj238FZOBjAFtKGdiWVA__b-4w_Jrtv5NCxdZGlwSu8gLyOUUDxBULy-nbGMMeA2YAw/exec'
};
