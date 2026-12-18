// Google Apps Script for the early access sheet. It runs inside Google, not on Vercel:
// paste it into the sheet (Extensions → Apps Script). Steps are in README.md.
//
// api/waitlist.js posts each sign-up here and this adds one row to the "Sign-ups" tab.

const TAB = 'Sign-ups';
const HEADERS = ['Signed up (IST)', 'Name', 'Email', 'Gender', 'Age', 'Page'];

// Run once by hand. Prepares the tab and prints the secret for Vercel.
function setup() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  book.setSpreadsheetTimeZone('Asia/Kolkata');
  const props = PropertiesService.getScriptProperties();
  props.setProperty('SHEET_ID', book.getId());
  if (!props.getProperty('SECRET')) {
    props.setProperty('SECRET', (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''));
  }
  getTab(book);
  console.log('WAITLIST_SHEET_SECRET = ' + props.getProperty('SECRET'));
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const props = PropertiesService.getScriptProperties();
    const secret = props.getProperty('SECRET');
    const d = JSON.parse(e.postData.contents);
    if (!secret || d.secret !== secret) return reply({ ok: false, error: 'wrong secret' });

    lock.waitLock(5000); // two sign-ups at once must not write the same row
    const tab = getTab(SpreadsheetApp.openById(props.getProperty('SHEET_ID')));
    tab.appendRow([new Date(d.when), asText(d.name), asText(d.email), asText(d.gender), Number(d.age), asText(d.page)]);
    tab.getRange(tab.getLastRow(), 1).setNumberFormat('dd mmm yyyy, hh:mm am/pm');
    SpreadsheetApp.flush();
    return reply({ ok: true });
  } catch (err) {
    console.error(err);
    return reply({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

function getTab(book) {
  const tab = book.getSheetByName(TAB) || book.insertSheet(TAB, 0);
  if (tab.getLastRow() === 0) {
    tab.appendRow(HEADERS);
    tab.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    tab.setFrozenRows(1);
  }
  return tab;
}

// Anyone can type into the form, so a value that looks like a formula is kept as plain text.
function asText(value) {
  const s = String(value == null ? '' : value);
  return /^[=+\-@']/.test(s) ? "'" + s : s;
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
