/* Paste the booking page address between the quotes. Empty means the button opens an email. */
const BOOK_URL = "";
if (BOOK_URL.startsWith("https://")) document.querySelectorAll("a[data-book]").forEach((a) => { a.href = BOOK_URL; });
