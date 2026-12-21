/** مرعى: مخطط جداول وعمليات أساسية لـ Google Sheets. */
const SHEET_SCHEMA = {
  Sheep: ['id','sex','breed','pen','purchaseDate','purchaseCost','status','deathDate','soldDate','notes'],
  Weights: ['id','sheepId','date','weightKg','notes'],
  Treatments: ['id','sheepIds','kind','date','nextDate','dose','notes','status'],
  Finance: ['id','kind','category','date','amount','description'],
  Sales: ['id','mode','sheepIds','count','weightKg','amount','date','market'],
  Settings: ['key','value']
};
const SPREADSHEET_ID = '1Reeko__s_152ttxKuv-ar28VDGgAoaQoE_RNsWZKGTU';
function spreadsheet_() { return SpreadsheetApp.openById(SPREADSHEET_ID); }

/** Run once from the Apps Script editor attached to the target spreadsheet. */
function setupSheets() {
  const ss = spreadsheet_();
  Object.entries(SHEET_SCHEMA).forEach(([name, headers]) => {
    let sheet = ss.getSheetByName(name);
    if (!sheet) sheet = ss.insertSheet(name);
    if (sheet.getLastRow() === 0) sheet.appendRow(headers);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#315d42').setFontColor('#ffffff');
    sheet.autoResizeColumns(1, headers.length);
  });
  return 'Sheets ready';
}

/** Serve the app from Apps Script so it can call google.script.run safely. */
function doGet() {
  setupSheets();
  return HtmlService.createHtmlOutputFromFile('index').setTitle('مرعى | إدارة التسمين');
}

/** Read the browser app's saved collections from the Settings tab. */
function loadStateSnapshot() {
  const sheet = spreadsheet_().getSheetByName('Settings');
  if (!sheet || sheet.getLastRow() < 2) return {};
  const rows = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
  const row = rows.find(item => item[0] === 'appState');
  if (!row || !row[1]) return {};
  try { return JSON.parse(row[1]); } catch (error) { return {}; }
}

/** Persist app collections in one JSON cell while the UI schema stabilizes. */
function saveStateSnapshot(snapshot) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = spreadsheet_().getSheetByName('Settings');
    const rows = sheet.getLastRow() > 1 ? sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues() : [];
    const index = rows.findIndex(item => item[0] === 'appState');
    const row = ['appState', JSON.stringify(snapshot || {})];
    if (index >= 0) sheet.getRange(index + 2, 1, 1, 2).setValues([row]);
    else sheet.appendRow(row);
    writeStructuredTables_(snapshot || {});
    return {ok: true};
  } finally { lock.releaseLock(); }
}

/** Mirror the browser collections into readable domain tabs. */
function writeStructuredTables_(state) {
  const toRows = {
    Sheep: (state['mar3a-sheep'] || []).filter(x => x && x._sheep).map(x => [x.id,x.sex,x.breed,x.pen,x.date,x.purchase,x.status,x.deathDate || '',x.status === 'مباع' ? x.saleDate || '' : '',x.notes || '']),
    Weights: (state['mar3a-weights'] || []).map((x,i) => [String(Date.now())+'-'+i,x[0] || '',x[1] || '',x[2] || '',x[3] || '']),
    Treatments: (state['mar3a-care'] || []).map((x,i) => [String(Date.now())+'-'+i,x[0] || '',x[1] || '',x[2] || '',x[3] || '',x[4] || '',x[5] || '',x[6] || '']),
    Finance: (state['mar3a-finance'] || []).filter(x => x && x._finance).map((x,i) => [String(i+1),x.kind,x.category,x.date,x.amount,x.description]),
    Sales: (state['mar3a-sales'] || []).filter(Array.isArray).map((x,i) => [String(i+1),x[0],x[1],x[2],x[3],x[4],x[5],x[6]])
  };
  Object.entries(toRows).forEach(([name, records]) => {
    const sheet = spreadsheet_().getSheetByName(name);
    if (sheet.getLastRow() > 1) sheet.getRange(2,1,sheet.getLastRow()-1,SHEET_SCHEMA[name].length).clearContent();
    if (records.length) sheet.getRange(2,1,records.length,SHEET_SCHEMA[name].length).setValues(records);
  });
}

/** Internal helper to read tab rows as objects. */
function readTable_(name) {
  const headers = SHEET_SCHEMA[name];
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sheet || sheet.getLastRow() < 2) return [];
  return sheet.getRange(1, 1, sheet.getLastRow(), headers.length).getValues().slice(1)
    .filter(row => row.some(value => value !== ''))
    .map(row => Object.fromEntries(headers.map((key, i) => [key, row[i]])));
}

/** Basic snapshot used by the UI after access is configured. */
function getAppData() {
  return Object.fromEntries(Object.keys(SHEET_SCHEMA).map(name => [name, readTable_(name)]));
}

/** Add or update a record by id. sheetName must be one of the schema tabs. */
function saveRecord(sheetName, record) {
  if (!SHEET_SCHEMA[sheetName]) throw new Error('Unknown table');
  if (!record || !record.id) throw new Error('Record id is required');
  const headers = SHEET_SCHEMA[sheetName];
  const sheet = spreadsheet_().getSheetByName(sheetName);
  const values = headers.map(key => record[key] == null ? '' : record[key]);
  const last = sheet.getLastRow();
  if (last >= 2) {
    const ids = sheet.getRange(2, 1, last - 1, 1).getDisplayValues().flat();
    const index = ids.indexOf(String(record.id));
    if (index >= 0) {
      sheet.getRange(index + 2, 1, 1, headers.length).setValues([values]);
      return {ok: true, action: 'updated'};
    }
  }
  sheet.appendRow(values);
  return {ok: true, action: 'created'};
}

function deleteRecord(sheetName, id) {
  if (!SHEET_SCHEMA[sheetName]) throw new Error('Unknown table');
  const sheet = spreadsheet_().getSheetByName(sheetName);
  if (sheet.getLastRow() < 2) return {ok: false, action: 'not-found'};
  const ids = sheet.getRange(2, 1, sheet.getLastRow() - 1, 1).getDisplayValues().flat();
  const index = ids.indexOf(String(id));
  if (index < 0) return {ok: false, action: 'not-found'};
  sheet.deleteRow(index + 2);
  return {ok: true, action: 'deleted'};
}
