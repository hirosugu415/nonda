/**
 * のんだ - Google Apps Script（スプレッドシートに紐づけて使う）
 * Cloudflare Worker からだけ呼ばれる想定。合言葉（SECRET）で保護しています。
 *
 * 初回だけ: エディタ上部の関数選択で「setup」を選んで ▷実行 してください。
 * （コードを更新して列が増えたときも、もう一度 setup を実行すれば見出しが追加されます。データは消えません）
 */

var TZ = 'Asia/Tokyo';
var SHEETS = {
  users: ['userId', 'name', 'times', 'shareCode', 'createdAt', 'updatedAt', 'pill'],
  subscriptions: ['endpoint', 'role', 'targetUserId', 'subscription', 'createdAt'],
  logs: ['date', 'userId', 'name', 'takenAt', 'takenAtJST'],
};

/** 初回セットアップ：シート作成と合言葉の発行 */
function setup() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (name) {
    var sh = ss.getSheetByName(name) || ss.insertSheet(name);
    sh.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight('bold');
    sh.getRange('A:Z').setNumberFormat('@'); // 自動で日付や数値に変換されないよう全て文字列扱い
    sh.setFrozenRows(1);
  });
  var def = ss.getSheetByName('シート1') || ss.getSheetByName('Sheet1');
  if (def && ss.getSheets().length > 1) ss.deleteSheet(def);

  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('SECRET')) props.setProperty('SECRET', Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''));
  Logger.log('合言葉（GAS_SECRET）: ' + props.getProperty('SECRET'));
}

/** 動作確認用（ブラウザで URL を開くと ok と表示される） */
function doGet() {
  return json_({ ok: true, service: 'nonda-gas' });
}

function doPost(e) {
  try {
    var req = JSON.parse(e.postData.contents);
    if (!req.secret || req.secret !== PropertiesService.getScriptProperties().getProperty('SECRET')) {
      return json_({ ok: false, status: 401, error: 'unauthorized' });
    }
    var fn = ACTIONS[req.action];
    if (!fn) return json_({ ok: false, status: 404, error: 'unknown action' });
    return json_(fn(req));
  } catch (err) {
    var status = err && err.status ? err.status : 500;
    return json_({ ok: false, status: status, error: String(err && err.message ? err.message : err) });
  }
}

// ---------------- actions ----------------
var ACTIONS = {
  registerPatient: function (req) {
    return withLock_(function () {
      var users = readAll_('users');
      var codes = users.map(function (u) { return u.shareCode; });
      var code;
      do { code = randomCode_(6); } while (codes.indexOf(code) >= 0);
      var userId = Utilities.getUuid();
      var now = isoNow_();
      append_('users', { userId: userId, name: req.name, times: req.times.join(','), shareCode: code, createdAt: now, updatedAt: now });
      return { ok: true, userId: userId, shareCode: code };
    });
  },

  updatePatient: function (req) {
    return withLock_(function () {
      var u = findUser_({ userId: req.userId });
      updateRow_('users', u._row, { name: req.name, times: req.times.join(','), updatedAt: isoNow_() });
      return { ok: true };
    });
  },

  status: function (req) {
    var u = findUser_(req);
    var dates = req.dates || [];
    var records = {};
    readAll_('logs').forEach(function (l) {
      if (l.userId === u.userId && dates.indexOf(l.date) >= 0) records[l.date] = l.takenAt;
    });
    return {
      ok: true,
      name: u.name,
      times: splitTimes_(u.times),
      shareCode: req.userId ? u.shareCode : undefined,
      pill: parsePill_(u.pill),
      records: records,
    };
  },

  take: function (req) {
    return withLock_(function () {
      var u = findUser_({ userId: req.userId });
      var existing = readAll_('logs').filter(function (l) { return l.userId === u.userId && l.date === req.date; })[0];
      if (existing) return { ok: true, takenAt: existing.takenAt };
      var jstText = Utilities.formatDate(new Date(req.takenAt), TZ, 'yyyy-MM-dd HH:mm:ss');
      append_('logs', { date: req.date, userId: u.userId, name: u.name, takenAt: req.takenAt, takenAtJST: jstText });
      return { ok: true, takenAt: req.takenAt };
    });
  },

  /** 任意の日の記録を設定（takenAt が空なら削除）。過去日の記録・修正用 */
  setRecord: function (req) {
    return withLock_(function () {
      var u = findUser_({ userId: req.userId });
      var rows = readAll_('logs').filter(function (l) { return l.userId === u.userId && l.date === req.date; });
      deleteRows_('logs', rows.map(function (r) { return r._row; }));
      if (req.takenAt) {
        var jstText = Utilities.formatDate(new Date(req.takenAt), TZ, 'yyyy-MM-dd HH:mm:ss');
        append_('logs', { date: req.date, userId: u.userId, name: u.name, takenAt: req.takenAt, takenAtJST: jstText });
      }
      return { ok: true, takenAt: req.takenAt || null };
    });
  },

  /** ピル（シート・休薬・お休み）設定の保存 */
  setPill: function (req) {
    return withLock_(function () {
      var u = findUser_({ userId: req.userId });
      updateRow_('users', u._row, { pill: req.pill ? JSON.stringify(req.pill) : '', updatedAt: isoNow_() });
      return { ok: true, pill: req.pill || null };
    });
  },

  untake: function (req) {
    return withLock_(function () {
      var u = findUser_({ userId: req.userId });
      var rows = readAll_('logs').filter(function (l) { return l.userId === u.userId && l.date === req.date; });
      deleteRows_('logs', rows.map(function (r) { return r._row; }));
      return { ok: true };
    });
  },

  subscribe: function (req) {
    return withLock_(function () {
      var u = req.role === 'patient' ? findUser_({ userId: req.userId }) : findUser_({ shareCode: req.shareCode });
      var subs = readAll_('subscriptions');
      deleteRows_('subscriptions', subs.filter(function (s) { return s.endpoint === req.subscription.endpoint; }).map(function (s) { return s._row; }));
      append_('subscriptions', {
        endpoint: req.subscription.endpoint,
        role: req.role,
        targetUserId: u.userId,
        subscription: JSON.stringify(req.subscription),
        createdAt: isoNow_(),
      });
      return { ok: true };
    });
  },

  unsubscribe: function (req) {
    return withLock_(function () {
      var subs = readAll_('subscriptions');
      deleteRows_('subscriptions', subs.filter(function (s) { return s.endpoint === req.endpoint; }).map(function (s) { return s._row; }));
      return { ok: true };
    });
  },

  /** Cron 用：全員の時刻・今日飲んだか・購読一覧 */
  cronState: function (req) {
    var takenToday = {};
    readAll_('logs').forEach(function (l) { if (l.date === req.date) takenToday[l.userId] = true; });
    var users = readAll_('users').map(function (u) {
      return { userId: u.userId, name: u.name, times: splitTimes_(u.times), taken: !!takenToday[u.userId], pill: parsePill_(u.pill) };
    });
    var subs = readAll_('subscriptions').map(function (s) {
      return { role: s.role, targetUserId: s.targetUserId, endpoint: s.endpoint, subscription: JSON.parse(s.subscription) };
    });
    return { ok: true, users: users, subs: subs };
  },
};

// ---------------- helpers ----------------
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}

function sheet_(name) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name);
  if (!sh) throw new Error('シート「' + name + '」がありません。setup を実行してください');
  return sh;
}

function norm_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v);
}

function readAll_(name) {
  var sh = sheet_(name);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var cols = SHEETS[name];
  return sh.getRange(2, 1, last - 1, cols.length).getValues().map(function (row, i) {
    var o = { _row: i + 2 };
    cols.forEach(function (c, j) { o[c] = norm_(row[j]); });
    return o;
  }).filter(function (o) { return o[cols[0]] !== ''; });
}

function append_(name, obj) {
  var sh = sheet_(name);
  var row = SHEETS[name].map(function (c) { return obj[c] === undefined ? '' : String(obj[c]); });
  var r = sh.getLastRow() + 1;
  sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row]);
}

function updateRow_(name, rowNum, patch) {
  var sh = sheet_(name);
  SHEETS[name].forEach(function (c, j) {
    if (patch[c] !== undefined) sh.getRange(rowNum, j + 1).setNumberFormat('@').setValue(String(patch[c]));
  });
}

function deleteRows_(name, rowNums) {
  var sh = sheet_(name);
  rowNums.sort(function (a, b) { return b - a; }).forEach(function (r) { sh.deleteRow(r); });
}

function findUser_(q) {
  var users = readAll_('users');
  var u = users.filter(function (x) {
    return q.userId ? x.userId === q.userId : x.shareCode === String(q.shareCode || '').toUpperCase();
  })[0];
  if (!u) throw { status: 404, message: q.userId ? 'ユーザーが見つかりません' : '共有コードが見つかりません' };
  return u;
}

function parsePill_(s) {
  if (!s) return null;
  try { return JSON.parse(s); } catch (e) { return null; }
}

function splitTimes_(s) {
  return String(s).split(',').filter(function (x) { return x; }).sort();
}

function randomCode_(len) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 紛らわしい 0/O/1/I は除外
  var s = '';
  for (var i = 0; i < len; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}

function isoNow_() {
  return new Date().toISOString();
}
