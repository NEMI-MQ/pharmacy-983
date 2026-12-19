/**
 * صيدلية 983 — API منصة الإدارة (الإصدار 1.5)
 * مدير المنصة: د. قاسم
 *
 * المرحلة 1 (1 ديسمبر 2026): حسابات الصيادلة والعمال (رقم وظيفي + PIN من 6 أرقام)،
 * مهام بداية الشهر، المهام اليومية لكل شيفت، مهام العمال، جدول الشيفتات، وسجل تنفيذ كامل (للأيزو).
 *
 * 1.1: استدعاء العامل المداوم — الصيدلي يضغط على اسم العامل، فيوصل موبايل العامل إشعار (تطبيق ntfy) باسم الدكتور والسبب،
 *      والعامل يرد «جاي ✓» من الإشعار أو من المنصة. العمال اتضافوا لجدول الشيفتات بشيفتات خاصة بيهم. سجل كامل في تبويب «الاستدعاءات».
 *
 * 1.2 (5 ديسمبر 2026): قسم Chronic Refill — المدير يرفع ملف الريفل أول الشهر، والمنصة بتوزّع الوصفات على أيام الشهر،
 *      والفريق يسجّل اللي اتعمل على كل وصفة، والمدير ينزّل الملف الأصلي وفيه الردود في Comments وكل صف ملوّن بلون الرد.
 *
 * 1.3 (7 ديسمبر 2026): ماكيت الصيدلية (كل أستاند بوشوشه) + المهام الميدانية على الماكيت (تسجيل الإكسبايرات، سحبها،
 *      طباعة الاستيكرات، تركيب كروت العروض) بتاريخ بداية ونهاية، والفريق بيكمّل على شغل بعض، وسجل الإكسبايرات.
 *      لغة لكل مستخدم (عربي/إنجليزي/بنجالي/هندي). الاستدعاء بقى فوري (الإشعار بيطلع من موبايل الصيدلي على طول).
 *      نوتة شخصية لكل صيدلي، والنواقص، والأصناف الباقية للعملاء، والأرصدة الغلط (قاعدة الأصناف = items.json جنب التطبيق).
 * 1.5 (19 ديسمبر 2026): Total sales و Casurance و Nupco بالنسبة زي Own brand، «خارج الفريق مؤقتاً»، تكرار وصفتي جوه الريفل،
 *     أخطاء الطلبيات جوه النواقص (مهلة 7 أيام للرفع على DRS + تنبيه ntfy الساعة 10 الصبح).
 * 1.4 (9 ديسمبر 2026): ملخص آخر اليوم على ntfy للمدير، نسخة احتياطية كل أسبوع في Drive، القفل التلقائي بالـ PIN،
 *      وحفظ الطلبات على الموبايل لما النت يقطع. ⚠️ بعد اللصق شغّل setupAuto مرة واحدة من المحرر (Run) ووافق.
 * 1.3.1 (8 ديسمبر 2026): بحث في الريفل (اسم / هوية / جوال) في كل الشهور + ترحيل الوصفة لتاريخ تاني.
 *      التبويبات الجديدة بتتعمل لوحدها أول ما تتستخدم — مش محتاج تشغّل setupApp تاني.
 *
 * ده مشروع Apps Script **جديد ومنفصل** عن مشروع التدريب (Jeddah3 App API). ما تلصقش الكود ده هناك أبداً.
 *
 * التركيب (مرة واحدة، من الكمبيوتر):
 *  1) script.google.com ← New project ← سمّيه «Pharmacy 983 API».
 *  2) امسح الكود الموجود، والصق الملف ده كامل، واحفظ.
 *  3) لو رقمك الوظيفي مش 1: غيّر adminUid تحت لرقمك الوظيفي قبل الخطوة الجاية.
 *  4) اختار الدالة  setupApp  واضغط Run، ووافق على الصلاحيات.
 *     (بتعمل شيت جديد «صيدلية 983 — منصة الإدارة» في My Drive فيه كل التبويبات والمهام والشيفتات، وبتسجّلك مدير المنصة.)
 *  5) Deploy ← New deployment ← Web app:   Execute as: Me   ·   Who has access: Anyone
 *  6) انسخ «Web app URL» وحطه في ملف التطبيق index.html في السطر  const API_URL = '...'
 *
 * لو عدّلت الكود بعد كده: Deploy ← Manage deployments ← ✏️ ← Version: New version ← Deploy (الرابط بيفضل زي ما هو).
 */

const CFG = {
  name: 'صيدلية 983',
  managerName: 'د. قاسم',
  adminUid: '1',                 // رقمك الوظيفي (اللي هتدخل بيه)
  appUrl: 'https://nemi-mq.github.io/pharmacy-983/',   // رابط التطبيق — بيظهر في رسايل الواتساب والإيميل
  timezone: 'Asia/Riyadh',
  dayStartHour: 6,               // اليوم في المنصة بيبدأ 6 الصبح (شيفت الليل بيتحسب على اليوم اللي قبله)
  pinLen: 6,
  tokenDays: 30,                 // «تذكرني»
  otpMinutes: 10,
  tempHours: 24,                 // صلاحية الكود المؤقت اللي المدير بيبعته على الواتساب
  maxTries: 5,
  lockMinutes: 15,
  photosFolderName: 'صيدلية 983 — صور المهام',
  maxPhotoMB: 6,
  ntfyServer: 'https://ntfy.sh',  // سيرفر إشعارات الاستدعاء (مجاني). العامل بينزّل تطبيق ntfy من Google Play
  callDedupSec: 20,              // نفس الصيدلي لنفس العامل خلال 20 ثانية = نفس الاستدعاء (منع التكرار بالغلط)
};

/* ======================= التبويبات والأعمدة ======================= */
const T_USERS = 'المستخدمين', T_SHIFTS = 'الشيفتات', T_TASKS = 'المهام', T_LOG = 'سجل التنفيذ', T_ROSTER = 'جدول الشيفتات', T_CALLS = 'الاستدعاءات';
const USER_COLS = ['الرقم الوظيفي', 'الدور', 'الاسم', 'الجوال', 'الإيميل', 'الحالة', 'الشيفت الأساسي', 'PIN (مشفّر)', 'salt', 'محاولات خاطئة',
  'مقفول حتى', 'نسخة الدخول', 'آخر دخول', 'كود مؤقت (مشفّر)', 'الكود صالح حتى', 'تاريخ الإنشاء', 'ملاحظات', 'قناة الإشعارات', 'اللغة'];
const U = { uid: 1, role: 2, name: 3, phone: 4, email: 5, state: 6, shift: 7, pin: 8, salt: 9, tries: 10, lock: 11, ver: 12, last: 13, temp: 14, tempExp: 15, created: 16, notes: 17, topic: 18, lang: 19 };
const SHIFT_COLS = ['الكود', 'الاسم', 'يبدأ', 'الترتيب', 'نشط', 'الفئة', 'المدة (ساعات)'];
const CALL_COLS = ['الكود', 'الوقت', 'من (رقم)', 'من', 'العامل (رقم)', 'العامل', 'السبب', 'ملاحظة', 'الحالة', 'وقت الرد', 'رد بعد (ثانية)', 'مفتاح الرد'];
// أسباب الاستدعاء (عربي + إنجليزي علشان العامل يفهمها مهما كانت لغته)
const REASONS = { counter: ['تعالى الكاونتر', 'Come to the counter'], order: ['استلام طلبية', 'Receive an order'], delivery: ['أوردر توصيل', 'Delivery order'],
  clean: ['محتاجين تنظيف', 'Cleaning needed'], store: ['تعالى المخزن', 'Come to the store room'], urgent: ['تعالى حالاً', 'Come now — urgent'] };
const TASK_COLS = ['الكود', 'المهمة', 'التفاصيل', 'التكرار', 'اليوم / التاريخ', 'آخر موعد (يوم في الشهر)', 'الفئة', 'المسؤول', 'البنود', 'صورة', 'سؤال', 'نوع خاص', 'نشط', 'الترتيب', 'أنشأها', 'تاريخ الإنشاء', 'الترجمة'];
const LOG_COLS = ['المفتاح', 'كود المهمة', 'المهمة', 'الفترة', 'الشيفت', 'نفذها (رقم)', 'نفذها', 'الوقت', 'ملاحظة', 'الإجابة', 'البنود', 'صورة', 'الحالة'];
const ROSTER_COLS = ['التاريخ', 'الرقم الوظيفي', 'الاسم', 'الشيفت', 'سجّلها'];
const ROLES = { admin: 'مدير', pharmacist: 'صيدلي', worker: 'عامل' };
const FREQ = { daily: 'يومية', weekly: 'أسبوعية', monthly: 'شهرية', once: 'مرة واحدة' };
const WEAK = ['000000', '111111', '222222', '333333', '444444', '555555', '666666', '777777', '888888', '999999', '123456', '654321', '123123', '112233', '121212', '012345'];

/* ======================= البيانات الأولية ======================= */
// الشيفتات حسب جدول الدوام الحالي (تقدر تغيّر الأسماء والمواعيد من التطبيق ← الإعدادات)
const SEED_SHIFTS = [
  ['morning', 'الصباحي', '6:00 ص', 'pharmacist', 8.5], ['ov1', 'أوفرلاب 1', '8:30 ص', 'pharmacist', 8.5], ['ov2', 'أوفرلاب 2', '1:00 م', 'pharmacist', 8.5],
  ['evening', 'المسائي', '2:30 م', 'pharmacist', 8.5], ['ov3', 'أوفرلاب 3', '4:30 م', 'pharmacist', 8.5], ['ov4', 'أوفرلاب 4', '6:30 م', 'pharmacist', 8.5],
  ['night', 'الليل', '9:30 م', 'pharmacist', 8.5],
  ['w_am', 'عمال صباحي', '7:00 ص', 'worker', 12], ['w_pm', 'عمال مسائي', '7:00 م', 'worker', 12],   // افتراض — عدّل المواعيد من التطبيق
];
// [الكود، المهمة، التفاصيل، التكرار، اليوم، آخر موعد، الفئة، المسؤول، البنود، صورة، سؤال، نوع خاص]
const SEED_TASKS = [
  ['M1', 'طباعة وتحديث شيتات الأيزو', 'تتطبع وتتعلّق أول يوم في الشهر.', 'monthly', '', 1, 'pharmacist', 'all',
    'حرارة ساحة الصيدلية | حرارة التلاجات | نظافة الحمامات | نظافة الصيدلية | إكسبيرات التلاجات', 'none', '', ''],
  ['M2', 'استلام كل الطلبيات والتحويلات المعلّقة', 'كل طلبية أو تحويل وصل الصيدلية فعلاً ولسه ما اتستلمش على السيستم.', 'monthly', '', 3, 'pharmacist', 'all', '', 'none', 'عدد الطلبيات والتحويلات', ''],
  ['M3', 'تجهيز المرتجعات', 'حسب قاعدة الصلاحية الموضّحة في المهمة.', 'monthly', '', 3, 'pharmacist', 'all',
    'أدوية بتنتهي الشهر الحالي ← مرتجع | أدوية بتنتهي الشهر الجاي ← إيقاف بيع | باقي الأصناف اللي بتنتهي الشهر الجاي ← مرتجع', 'none', 'عدد الأصناف', 'returns'],
  ['M4', 'تحديث رف قريب الانتهاء', 'أدوية بس. باقي الأصناف ما بتتحطش على رف قريب الانتهاء.', 'monthly', '', 3, 'pharmacist', 'all', '', 'optional', '', 'nearexp'],
  ['M5', 'طباعة ملف Chronic Refill للتأمين', '', 'monthly', '', 1, 'pharmacist', 'all', '', 'none', '', ''],
  ['M6', 'تسليم فواتير التأمين المعلّقة', '', 'monthly', '', 3, 'pharmacist', 'all', '', 'none', 'عدد الفواتير', ''],
  ['D1', 'التأكد إن جهاز هنقرستيشن شغّال', '', 'daily', '', '', 'pharmacist', 'shifts:morning', '', 'none', '', ''],
  ['D2', 'تسليم فواتير التأمين', '', 'daily', '', '', 'pharmacist', 'shifts:morning', '', 'none', 'عدد الفواتير', ''],
  ['D3', 'طلب النواقص', '', 'daily', '', '', 'pharmacist', 'shifts:morning', '', 'none', '', ''],
  ['D4', 'طلبات توصيل التأمين', '', 'daily', '', '', 'pharmacist', 'shifts:ov2,ov4', '', 'none', 'عدد الطلبات', ''],
  ['D5', 'متابعة Dashboard وصفتي', '', 'daily', '', '', 'pharmacist', 'shifts:ov3', '', 'none', '', ''],
  ['D6', 'جرد الطلبيات ورصّها', '', 'daily', '', '', 'pharmacist', 'shifts:night', '', 'none', '', ''],
  ['D7', 'التأكد من ريفل ونضافة ساحة الصيدلية', 'مسؤولية كل شيفت.', 'daily', '', '', 'pharmacist', 'shift-all', '', 'none', '', ''],
  ['D8', 'طباعة كروت الأسعار لأصناف ساحة الصيدلية', '', 'daily', '', '', 'pharmacist', 'shifts:morning', '', 'none', '', ''],
  ['D9', 'متابعة نضافة الأرضيات والحمامات والباركنج', '', 'daily', '', '', 'pharmacist', 'shifts:morning', 'الأرضيات | الحمامات | الباركنج', 'none', '', ''],
  ['W1', 'تنظيف الصيدلية بالكامل', '', 'daily', '', '', 'worker', 'all', '', 'required', '', ''],
  ['W2', 'ريفل البضاعة في ساحة الصيدلية', '', 'daily', '', '', 'worker', 'all', '', 'none', '', ''],
  ['W3', 'ريفل سائل النظافة والمناديل', '', 'daily', '', '', 'worker', 'all', 'الحمامات | استراحة الصيادلة', 'none', '', ''],
  ['W4', 'تنظيف الباركنج', '', 'daily', '', '', 'worker', 'all', '', 'required', '', ''],
  ['W5', 'تركيب كروت العروض والأسعار', '', 'daily', '', '', 'worker', 'all', '', 'optional', '', ''],
  ['W6', 'رصّ الطلبيات', '', 'daily', '', '', 'worker', 'all', '', 'none', '', ''],
  ['W7', 'تحضير أوردرات التوصيل', '', 'daily', '', '', 'worker', 'all', '', 'none', 'عدد الأوردرات', ''],
];

/* ======================= أدوات ======================= */
function props_() { return PropertiesService.getScriptProperties(); }
function ss_() {
  const id = props_().getProperty('SS_ID');
  if (!id) fail_('المنصة لسه ما اتجهّزتش. شغّل setupApp.');
  return SpreadsheetApp.openById(id);
}
function sheet_(name) { const sh = ss_().getSheetByName(name); if (!sh) fail_('تبويب «' + name + '» مش موجود. شغّل setupApp.'); return sh; }
function rows_(name, n) { const sh = sheet_(name), last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues(); }
function now_() { return new Date(); }
function fmt_(d, p) { return Utilities.formatDate(d, CFG.timezone, p); }
function ds_(v) { if (v instanceof Date && !isNaN(v)) return fmt_(v, 'yyyy-MM-dd'); return String(v == null ? '' : v).trim(); }
function bizDate_() { return fmt_(new Date(Date.now() - CFG.dayStartHour * 36e5), 'yyyy-MM-dd'); }
function addDays_(s, n) { const d = new Date(s + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function asDate_(v) { if (v instanceof Date && !isNaN(v)) return v; if (!v) return null; const d = new Date(v); return isNaN(d) ? null : d; }
function digits_(v) { return String(v == null ? '' : v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/\D/g, ''); }
function phoneKey_(p) {
  let d = digits_(p);
  if (d.indexOf('00') === 0) d = d.slice(2);
  if (d.length === 10 && d.indexOf('05') === 0) d = '966' + d.slice(1);
  else if (d.length === 9 && d[0] === '5') d = '966' + d;
  return d;
}
function phoneLocal_(p) { const k = phoneKey_(p); return k.length === 12 && k.indexOf('9665') === 0 ? '0' + k.slice(3) : (k ? '+' + k : ''); }
function maskEmail_(e) { e = String(e || ''); const at = e.indexOf('@'); return at < 1 ? '' : e.slice(0, Math.min(2, at)) + '•••' + e.slice(at); }
function hex_(bytes) { return bytes.map(b => ('0' + (b & 255).toString(16)).slice(-2)).join(''); }
function sha_(s) { return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8)); }
function b64_(s) { return Utilities.base64EncodeWebSafe(s, Utilities.Charset.UTF_8).replace(/=+$/, ''); }
function unb64_(s) { return Utilities.newBlob(Utilities.base64DecodeWebSafe(s + '==='.slice((s.length + 3) % 4))).getDataAsString('UTF-8'); }
function rand_(n) { let s = ''; while (s.length < n) s += String(Math.floor(Math.random() * 10)); return s; }
function esc_(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function waLink_(phone, text) { return 'https://wa.me/' + phoneKey_(phone) + '?text=' + encodeURIComponent(text); }
function bare_(n) { return String(n || '').trim().replace(/^(د\.|دكتور|دكتورة|Dr\.?)\s*/i, ''); }
class ApiError extends Error {}
function fail_(msg) { throw new ApiError(msg); }
function header_(sh, cols, widths) {
  sh.setRightToLeft(true);
  sh.getRange(1, 1, 1, cols.length).setValues([cols]).setBackground('#2C2A6E').setFontColor('#FFFFFF').setFontWeight('bold');
  sh.setFrozenRows(1);
  if (widths) widths.forEach((w, i) => sh.setColumnWidth(i + 1, w));
}

/* ======================= التركيب ======================= */
function setupApp() {
  const p = props_();
  if (!p.getProperty('TOKEN_SECRET')) p.setProperty('TOKEN_SECRET', Utilities.getUuid() + Utilities.getUuid());
  let ss;
  const id = p.getProperty('SS_ID');
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) { ss = SpreadsheetApp.create('صيدلية 983 — منصة الإدارة'); p.setProperty('SS_ID', ss.getId()); }
  ss.setSpreadsheetTimeZone(CFG.timezone);

  let sh = ss.getSheetByName(T_USERS);
  if (!sh) {
    sh = ss.getSheets()[0].getName() === 'Sheet1' || ss.getSheets()[0].getName() === 'الورقة1' ? ss.getSheets()[0].setName(T_USERS) : ss.insertSheet(T_USERS);
    header_(sh, USER_COLS, [110, 80, 170, 110, 210, 70, 110, 120, 120, 90, 130, 80, 130, 120, 130, 120, 200]);
    sh.getRange('A:A').setNumberFormat('@'); sh.getRange('D:D').setNumberFormat('@');
    sh.getRange(1, U.pin).setNote('مشفّر: محدش يقدر يعرف الـ PIN من هنا. التصفير من التطبيق ← الفريق.');
  }
  if (!findUser_(CFG.adminUid)) {
    appendUser_({ uid: CFG.adminUid, role: 'admin', name: CFG.managerName, phone: '', email: Session.getEffectiveUser().getEmail(), shift: '' });
  }
  sh = ss.getSheetByName(T_SHIFTS);
  if (!sh) {
    sh = ss.insertSheet(T_SHIFTS); header_(sh, SHIFT_COLS, [100, 140, 90, 70, 60, 90, 90]);
    sh.getRange('C:C').setNumberFormat('@');
    sh.getRange(2, 1, SEED_SHIFTS.length, SHIFT_COLS.length).setValues(SEED_SHIFTS.map((s, i) => [s[0], s[1], s[2], i + 1, 'نعم', s[3], s[4]]));
  }
  sh = ss.getSheetByName(T_TASKS);
  if (!sh) {
    sh = ss.insertSheet(T_TASKS); header_(sh, TASK_COLS, [60, 260, 240, 80, 100, 90, 80, 140, 300, 70, 140, 80, 50, 60, 110, 120]);
    sh.getRange('E:E').setNumberFormat('@');
    const me = CFG.managerName, now = now_();
    sh.getRange(2, 1, SEED_TASKS.length, TASK_COLS.length).setValues(SEED_TASKS.map((t, i) => t.concat(['نعم', i + 1, me, now])));
  }
  sh = ss.getSheetByName(T_LOG);
  if (!sh) { sh = ss.insertSheet(T_LOG); header_(sh, LOG_COLS, [210, 70, 240, 90, 90, 90, 140, 140, 220, 120, 260, 220, 70]); sh.getRange('D:D').setNumberFormat('@'); sh.getRange('F:F').setNumberFormat('@'); }
  sh = ss.getSheetByName(T_ROSTER);
  if (!sh) { sh = ss.insertSheet(T_ROSTER); header_(sh, ROSTER_COLS, [100, 110, 160, 100, 120]); sh.getRange('A:B').setNumberFormat('@'); }

  callsSheet_();
  refillSetup_(ss);
  const url = (() => { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } })();
  Logger.log('تم ✅ الشيت: ' + ss.getUrl() + '\nالمدير: رقم ' + CFG.adminUid + ' = ' + Session.getEffectiveUser().getEmail() +
    '\nرابط الـ API: ' + (url || 'لسه ما اتنشرش — Deploy ← New deployment ← Web app'));
}

/* ======================= المستخدمين ======================= */
function findUser_(uid) {
  uid = String(uid);
  const sh = sheet_(T_USERS), last = sh.getLastRow();
  if (last < 2) return 0;
  const v = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = 0; i < v.length; i++) if (String(v[i][0]).trim() === uid) return i + 2;
  return 0;
}
function readUser_(row) {
  const v = sheet_(T_USERS).getRange(row, 1, 1, USER_COLS.length).getValues()[0];
  return { row: row, uid: String(v[U.uid - 1]).trim(), role: String(v[U.role - 1]).trim(), name: String(v[U.name - 1] || ''), phone: String(v[U.phone - 1] || ''),
    email: String(v[U.email - 1] || '').trim(), state: String(v[U.state - 1] || 'نشط'), shift: String(v[U.shift - 1] || ''), pin: String(v[U.pin - 1] || ''),
    salt: String(v[U.salt - 1] || ''), tries: Number(v[U.tries - 1]) || 0, lock: asDate_(v[U.lock - 1]), ver: Number(v[U.ver - 1]) || 1,
    temp: String(v[U.temp - 1] || ''), tempExp: asDate_(v[U.tempExp - 1]), topic: String(v[U.topic - 1] || ''), lang: String(v[U.lang - 1] || '') };
}
function appendUser_(u) {
  const sh = sheet_(T_USERS), row = Math.max(sh.getLastRow(), 1) + 1;
  sh.getRange(row, 1, 1, USER_COLS.length).setValues([[u.uid, u.role, u.name, u.phone || '', u.email || '', 'نشط', u.shift || '', '', '', 0, '', 1, '', '', '', now_(), u.notes || '', u.role === 'worker' ? newTopic_() : '', u.lang || '']]);
  return row;
}
/* 1.5: «خارج الفريق مؤقتاً» — الحالة في عمود الحالة، والسبب وتاريخ الرجوع في Script Properties (AWAY) من غير ما نغيّر أعمدة الشيت */
const ST_AWAY = 'خارج الفريق';
function awayMap_() { return jsonOr_(props_().getProperty('AWAY'), {}); }
function awaySet_(m) { props_().setProperty('AWAY', JSON.stringify(m)); }
function awayBack_() {   // اللي تاريخ رجوعه جه يرجع للفريق لوحده
  const m = awayMap_(), day = bizDate_(); let ch = false;
  Object.keys(m).forEach(uid => { if (m[uid].until && m[uid].until <= day) { const row = findUser_(uid); if (row && String(sheet_(T_USERS).getRange(row, U.state).getValue()) === ST_AWAY) sheet_(T_USERS).getRange(row, U.state).setValue('نشط'); delete m[uid]; ch = true; } });
  if (ch) awaySet_(m);
}
function usersAll_() {
  return rows_(T_USERS, USER_COLS.length).filter(v => String(v[0]).trim()).map(v => {
    const ll = asDate_(v[U.last - 1]), lk = asDate_(v[U.lock - 1]), te = asDate_(v[U.tempExp - 1]);
    return { uid: String(v[0]).trim(), role: String(v[U.role - 1]), name: String(v[U.name - 1] || ''), phone: String(v[U.phone - 1] || ''),
      email: String(v[U.email - 1] || ''), state: String(v[U.state - 1] || 'نشط'), shift: String(v[U.shift - 1] || ''), hasPin: !!String(v[U.pin - 1] || ''),
      locked: !!(lk && lk > now_()), tempActive: !!(String(v[U.temp - 1] || '') && te && te > now_()),
      last: ll ? fmt_(ll, 'yyyy-MM-dd HH:mm') : '', topic: String(v[U.topic - 1] || ''), lang: String(v[U.lang - 1] || '') };
  }).map(x => { const a = x.state === ST_AWAY ? awayMap_()[x.uid] : null; if (a) { x.awayReason = a.reason || ''; x.awayUntil = a.until || ''; x.awayFrom = a.from || ''; } return x; });
}
function publicUser_(u) { return { uid: u.uid, role: u.role, roleName: ROLES[u.role] || u.role, name: u.name, shift: u.shift || '', lang: u.lang || '' }; }
function resolveUser_(raw) {
  const id = digits_(raw);
  if (!id) fail_('اكتب رقمك الوظيفي أو رقم جوالك.');
  let row = findUser_(id);
  if (!row && id.length >= 9) {
    const k = phoneKey_(id), sh = sheet_(T_USERS), last = sh.getLastRow();
    if (last > 1) sh.getRange(2, 1, last - 1, U.phone).getValues().forEach((v, i) => { if (!row && phoneKey_(v[U.phone - 1]) === k) row = i + 2; });
  }
  if (!row) fail_('الرقم ده مش متسجّل في المنصة. كلّم مدير الصيدلية.');
  let u = readUser_(row);
  if (u.state === ST_AWAY) { awayBack_(); u = readUser_(row); }
  if (u.state === ST_AWAY) { const a = awayMap_()[u.uid] || {}; fail_('إنت خارج الفريق مؤقتاً' + (a.until ? ' لحد ' + a.until : '') + '. كلّم مدير الصيدلية.'); }
  if (u.state !== 'نشط') fail_('الحساب ده موقوف. كلّم مدير الصيدلية.');
  return u;
}
function admin_(u) { if (u.role !== 'admin') fail_('دي للمدير بس.'); }
function staff_(u) { if (u.role === 'worker') fail_('مش مسموح.'); }

/* ======================= الدخول ======================= */
function token_(u, days) {
  const body = b64_(JSON.stringify({ u: u.uid, v: u.ver, exp: Date.now() + days * 864e5 }));
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, props_().getProperty('TOKEN_SECRET'))).replace(/=+$/, '');
  return body + '.' + sig;
}
function ticket_(u) {   // تذكرة قصيرة (15 دقيقة) لاختيار PIN بعد التحقق بالكود
  const body = b64_(JSON.stringify({ t: 'pin', u: u.uid, v: u.ver, exp: Date.now() + 15 * 6e4 }));
  return body + '.' + Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(body, props_().getProperty('TOKEN_SECRET'))).replace(/=+$/, '');
}
function verifySig_(tok) {
  const parts = String(tok || '').split('.');
  if (parts.length !== 2) return null;
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(parts[0], props_().getProperty('TOKEN_SECRET'))).replace(/=+$/, '');
  if (sig !== parts[1]) return null;
  try { const t = JSON.parse(unb64_(parts[0])); return t.exp && t.exp > Date.now() ? t : null; } catch (e) { return null; }
}
function auth_(token) {
  const t = verifySig_(token);
  if (!t || t.t) fail_('AUTH');
  const row = findUser_(t.u);
  if (!row) fail_('AUTH');
  const u = readUser_(row);
  if (u.ver !== t.v || u.state !== 'نشط') fail_('AUTH');
  return u;
}
function checkLock_(u) { if (u.lock && u.lock > now_()) fail_('محاولات كتير غلط. جرّب تاني بعد ' + Math.ceil((u.lock - now_()) / 60000) + ' دقيقة.'); }
function badTry_(u, msg) {
  const sh = sheet_(T_USERS), tries = u.tries + 1;
  if (tries >= CFG.maxTries) {
    sh.getRange(u.row, U.tries, 1, 2).setValues([[0, new Date(Date.now() + CFG.lockMinutes * 6e4)]]);
    fail_('غلط ' + CFG.maxTries + ' مرات. الحساب اتقفل ' + CFG.lockMinutes + ' دقيقة.');
  }
  sh.getRange(u.row, U.tries).setValue(tries);
  fail_(msg + ' فاضل ' + (CFG.maxTries - tries) + ' محاولات.');
}
function pinOk_(pin) {
  pin = digits_(pin);
  if (pin.length !== CFG.pinLen) fail_('الـ PIN لازم يكون ' + CFG.pinLen + ' أرقام.');
  if (WEAK.indexOf(pin) > -1) fail_('الـ PIN ده سهل يتخمّن. اختار أرقام تانية.');
  return pin;
}
function mailBox_(title, inner) {
  return '<div dir="rtl" style="font-family:Arial,Tahoma,sans-serif;color:#1E1D45;line-height:1.8;max-width:640px"><h2 style="color:#2C2A6E;margin:0 0 4px">' + title + '</h2>' +
    '<div style="height:4px;width:90px;background:#F2B90F;border-radius:2px;margin:8px 0 14px"></div>' + inner +
    '<p style="color:#5D5C7E;font-size:12px;margin-top:20px">' + esc_(CFG.managerName) + ' — ' + esc_(CFG.name) + '</p></div>';
}

/* ======================= المهام والسجل ======================= */
function shiftsAll_() {
  return rows_(T_SHIFTS, SHIFT_COLS.length).filter(v => String(v[0]).trim()).map(v => ({ id: String(v[0]).trim(), name: String(v[1]), start: String(v[2]),
    order: Number(v[3]) || 0, active: String(v[4]) !== 'لا', cat: String(v[5] || 'pharmacist') === 'worker' ? 'worker' : 'pharmacist',
    hours: Number(v[6]) || (String(v[5]) === 'worker' ? 12 : 8.5) })).sort((a, b) => a.order - b.order);
}
function tasksAll_() {
  return rows_(T_TASKS, TASK_COLS.length).filter(v => String(v[0]).trim()).map(v => ({
    id: String(v[0]).trim(), title: String(v[1]), details: String(v[2] || ''), freq: String(v[3] || 'daily'), day: ds_(v[4]), due: Number(v[5]) || 0,
    cat: String(v[6] || 'pharmacist'), assign: String(v[7] || 'all'), checks: String(v[8] || '').split('|').map(s => s.trim()).filter(Boolean),
    photo: String(v[9] || 'none'), ask: String(v[10] || ''), kind: String(v[11] || ''), active: String(v[12]) !== 'لا', order: Number(v[13]) || 0, by: String(v[14] || ''), tr: jsonOr_(v[16], null) }))
    .sort((a, b) => a.order - b.order);
}
function logSince_(fromPeriod) {
  const fromM = String(fromPeriod).slice(0, 7);
  return rows_(T_LOG, LOG_COLS.length).filter(v => {
    if (!String(v[0]).trim() || String(v[12]) === 'ملغية') return false;
    const p = ds_(v[3]);
    return p === 'once' || (p.length === 7 ? p >= fromM : p >= fromPeriod);
  }).map(v => { const at = asDate_(v[7]); return { key: String(v[0]), task: String(v[1]), period: ds_(v[3]), shift: String(v[4] || ''), uid: String(v[5]), name: String(v[6]),
      at: at ? at.toISOString() : '', note: String(v[8] || ''), answer: String(v[9] || ''), checks: String(v[10] || ''), photo: String(v[11] || '') }; });
}
function roster_(from, to) {
  return rows_(T_ROSTER, ROSTER_COLS.length).map(v => ({ date: ds_(v[0]), uid: String(v[1]).trim(), shift: String(v[3]).trim() }))
    .filter(r => r.date >= from && r.date <= to && r.uid && r.shift);
}
function photosFolder_(month) {
  const p = props_();
  let root = null, id = p.getProperty('PHOTOS_FOLDER');
  if (id) { try { root = DriveApp.getFolderById(id); if (root.isTrashed()) root = null; } catch (e) { root = null; } }
  if (!root) { const it = DriveApp.getRootFolder().getFoldersByName(CFG.photosFolderName); root = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(CFG.photosFolderName); p.setProperty('PHOTOS_FOLDER', root.getId()); }
  const it = root.getFoldersByName(month);
  return it.hasNext() ? it.next() : root.createFolder(month);
}
function validPeriod_(task, period) {
  const today = bizDate_();
  if (task.freq === 'monthly') {
    const cal = fmt_(now_(), 'yyyy-MM-dd');   // مهام الشهر بتمشي على التاريخ الفعلي (مش يوم الشيفت)
    const cur = cal.slice(0, 7), prev = addDays_(cal.slice(0, 7) + '-01', -1).slice(0, 7);
    if (period !== cur && period !== prev) fail_('الشهر ده مقفول.');
  } else if (task.freq === 'once') {
    if (period !== 'once') fail_('فترة غير صحيحة.');
  } else {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(period) || period > today || period < addDays_(today, -2)) fail_('اليوم ده مقفول. التسجيل متاح لآخر يومين بس.');
  }
}


/* ======================= الاستدعاءات ======================= */
// كل عامل ليه «قناة» سرية على ntfy (اسم عشوائي محدش يقدر يخمّنه). العامل بيشترك فيها مرة واحدة من تطبيق ntfy.
function newTopic_() { return 'p983-' + Utilities.getUuid().replace(/-/g, '').slice(0, 20); }
function callsSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(T_CALLS);
  if (!sh) { sh = ss.insertSheet(T_CALLS); header_(sh, CALL_COLS, [90, 140, 90, 140, 90, 140, 150, 200, 80, 140, 90, 120]); sh.getRange('C:C').setNumberFormat('@'); sh.getRange('E:E').setNumberFormat('@'); }
  return sh;
}
function callsSince_(ms) {
  const sh = callsSheet_(), last = sh.getLastRow();
  if (last < 2) return [];
  const from = Math.max(2, last - 400);   // آخر 400 استدعاء كفاية
  return sh.getRange(from, 1, last - from + 1, CALL_COLS.length).getValues().map((v, i) => {
    const at = asDate_(v[1]), ack = asDate_(v[9]);
    return { row: from + i, id: String(v[0]), at: at ? at.toISOString() : '', fromUid: String(v[2]), fromName: String(v[3]), to: String(v[4]), toName: String(v[5]),
      reason: String(v[6]), note: String(v[7] || ''), status: String(v[8]) === 'جاي' ? 'ack' : 'sent', ackAt: ack ? ack.toISOString() : '', secs: Number(v[10]) || null, k: String(v[11] || '') };
  }).filter(c => c.id && c.at && Date.parse(c.at) >= ms);
}
function pubCall_(c) { const o = Object.assign({}, c); delete o.k; delete o.row; return o; }
// 1.3: الإشعار بلغة العامل
const REASON_L = { counter: ['কাউন্টারে আসুন', 'काउंटर पर आइए'], order: ['অর্ডার রিসিভ করুন', 'ऑर्डर रिसीव कीजिए'], delivery: ['ডেলিভারি অর্ডার', 'डिलीवरी ऑर्डर'],
  clean: ['পরিষ্কার করা দরকার', 'सफ़ाई करनी है'], store: ['স্টোর রুমে আসুন', 'स्टोर रूम में आइए'], urgent: ['এখনই আসুন — জরুরি', 'अभी आइए — ज़रूरी'] };
function pushPayload_(c, topic, lang) {
  const r = REASONS[c.reasonKey] || null, L = LANGS[lang] ? lang : 'ar';
  const exec = (() => { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } })();
  const nm = L === 'ar' ? c.fromName : 'Dr. ' + String(c.fromName).replace(/^(د\.|دكتور|دكتورة)\s*/, '');
  const title = { ar: nm + ' بيستدعيك', en: nm + ' is calling you', bn: nm + ' আপনাকে ডাকছেন', hi: nm + ' आपको बुला रहे हैं' }[L];
  const loc = !r ? c.reason : L === 'ar' ? r[0] : L === 'en' ? r[1] : ((REASON_L[c.reasonKey] || [])[L === 'bn' ? 0 : 1] || r[1]);
  const p = { topic: topic, title: '📣 ' + title, priority: 5, tags: ['rotating_light'],
    message: loc + (r && L !== 'en' ? '\n' + r[1] : '') + (c.note ? '\n' + c.note : '') };
  if (CFG.appUrl) p.click = CFG.appUrl;
  if (exec) p.actions = [{ action: 'http', label: { ar: 'جاي ✓ Coming', en: 'Coming ✓', bn: 'আসছি ✓ Coming', hi: 'आ रहा हूँ ✓ Coming' }[L], url: exec, method: 'POST', headers: { 'Content-Type': 'text/plain' },
    body: JSON.stringify({ action: 'call.ack', id: c.id, k: c.k }), clear: true }];
  return p;
}
function ackCall_(id, check, k) {
  const sh = callsSheet_(), c = callsSince_(Date.now() - 36e5 * 24).filter(x => x.id === String(id))[0];
  if (!c && k && /^C[0-9A-Z]{6,14}$/.test(String(id))) {
    // 1.3: العامل ممكن يضغط «جاي» قبل ما السيرفر يلحق يسجّل الاستدعاء (الإشعار بقى بيطلع الأول) — نحفظ الرد لحد ما يتسجّل
    CacheService.getScriptCache().put('ack_' + id, JSON.stringify({ k: String(k), at: Date.now() }), 21600);
    return { id: String(id), status: 'ack', early: true };
  }
  if (!c) fail_('الاستدعاء ده مش موجود.');
  check(c);
  if (c.status === 'ack') return c;
  const now = now_(), secs = Math.round((now.getTime() - Date.parse(c.at)) / 1000);
  sh.getRange(c.row, 9, 1, 3).setValues([['جاي', now, secs]]);
  c.status = 'ack'; c.ackAt = now.toISOString(); c.secs = secs;
  return c;
}
function sendCall_(u, toUid, reasonKey, note, cid, ck, cat) {
  staff_(u);
  const row = findUser_(digits_(toUid));
  if (!row) fail_('العامل مش موجود.');
  const w = readUser_(row);
  if (w.role !== 'worker' || w.state !== 'نشط') fail_('ده مش حساب عامل نشط.');
  const r = REASONS[reasonKey];
  const reason = r ? r[0] : 'استدعاء';
  note = String(note || '').trim().slice(0, 120);
  const recent = callsSince_(Date.now() - CFG.callDedupSec * 1000).filter(c => c.fromUid === u.uid && c.to === w.uid && c.status === 'sent')[0];
  // 1.3: التطبيق بيعمل كود الاستدعاء ومفتاحه وبيبعت الإشعار بنفسه على طول، والسيرفر بيسجّل بس
  cid = /^C[0-9A-Z]{6,14}$/.test(String(cid || '')) ? String(cid) : '';
  ck = /^\d{12}$/.test(String(ck || '')) ? String(ck) : '';
  if (cid) { const ex = callsSince_(Date.now() - 36e5).filter(x => x.id === cid)[0]; if (ex) return { call: pubCall_(ex), notify: true, logged: true }; }
  let c = cid ? null : recent;
  if (!c) {
    c = { id: cid || ('C' + Date.now().toString(36).toUpperCase()), at: now_().toISOString(), fromUid: u.uid, fromName: u.name, to: w.uid, toName: w.name, reason: reason, note: note,
      status: 'sent', ackAt: '', secs: null, k: ck || rand_(12) };
    const atD = cid && cat && Math.abs(Date.now() - Date.parse(cat)) < 12e4 ? new Date(Date.parse(cat)) : now_();
    c.at = atD.toISOString();
    callsSheet_().appendRow([c.id, atD, u.uid, u.name, w.uid, w.name, reason, note, 'اتبعت', '', '', c.k]);
    if (cid) {
      const early = jsonOr_(CacheService.getScriptCache().get('ack_' + cid), null);
      if (early && early.k === c.k) {
        const secs = Math.max(1, Math.round((early.at - atD.getTime()) / 1000));
        callsSheet_().getRange(callsSheet_().getLastRow(), 9, 1, 3).setValues([['جاي', new Date(early.at), secs]]);
        c.status = 'ack'; c.ackAt = new Date(early.at).toISOString(); c.secs = secs;
      }
    }
  }
  c.reasonKey = reasonKey;
  if (!w.topic) { const t = newTopic_(); sheet_(T_USERS).getRange(row, U.topic).setValue(t); w.topic = t; }
  return { call: pubCall_(c), push: pushPayload_(c, w.topic, w.lang), notify: true };
}
function topicFor_(uid) {
  const row = findUser_(digits_(uid));
  if (!row) fail_('المستخدم مش موجود.');
  const w = readUser_(row);
  if (w.role !== 'worker') fail_('الإشعارات للعمال بس.');
  if (!w.topic) { w.topic = newTopic_(); sheet_(T_USERS).getRange(row, U.topic).setValue(w.topic); }
  return { topic: w.topic, server: CFG.ntfyServer, name: w.name, phone: w.phone,
    link: 'ntfy://' + CFG.ntfyServer.replace(/^https?:\/\//, '') + '/' + w.topic + '?display=' + encodeURIComponent('استدعاء ' + CFG.name),
    store: 'https://play.google.com/store/apps/details?id=io.heckel.ntfy' };
}
function pushServer_(payload) {
  const r = UrlFetchApp.fetch(CFG.ntfyServer + '/', { method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true });
  if (r.getResponseCode() >= 300) fail_('سيرفر الإشعارات رفض الطلب (' + r.getResponseCode() + '). جرّب تاني بعد شوية.');
  return { pushed: true };
}

/* ======================= Chronic Refill (1.2) ======================= */
// التطبيق بيقرا ملف الريفل (Summary + Details) ويحسب ميعاد كل وصفة من الكمية المصروفة، ويبعت الوصفات هنا.
// الملف الأصلي بيتحفظ في Drive زي ما هو، علشان التنزيل يطلع نفس الملف بالظبط ومعاه الردود والألوان.
const T_RF_FILES = 'Refill — الملفات', T_RF_RX = 'Refill — الوصفات', T_RF_ACT = 'Refill — الإجراءات', T_RF_RESP = 'Refill — الردود';
const RF_FILE_COLS = ['الشهر', 'اسم الملف', 'Drive ID', 'رفعه', 'وقت الرفع', 'عدد الوصفات', 'إجمالي القيمة', 'المرضى'];
const RF_RX_COLS = ['كود الوصفة', 'الشهر', 'تاريخ الاستحقاق', 'الحالة', 'كان مستحق من', 'Membership ID', 'الاسم', 'الجوال', 'شركة التأمين', 'آخر صرف', 'المدة (شهور)', 'الأدوية', 'القيمة'];
const RF_ACT_COLS = ['الكود', 'كود الوصفة', 'الشهر', 'Membership ID', 'كود الرد', 'الرد', 'ملاحظة', 'الرقم الوظيفي', 'الاسم', 'الوقت', 'الحالة'];
const RF_RESP_COLS = ['الكود', 'الرد', 'اللون', 'الترتيب', 'نشط', 'يقفل الوصفة'];
const RF_SEED = [['R1', 'تم الصرف', '#C6EFCE', 1, 'نعم', 'نعم'], ['R2', 'تم التواصل مع العميل لتجديد الوصفة', '#DDEBF7', 2, 'نعم', 'لا'],
  ['R3', 'موافقة مسبقة ولا يمكننا رفع طلب', '#FCE4D6', 3, 'نعم', 'نعم'], ['R4', 'التأمين انتهى', '#D9D9D9', 4, 'نعم', 'نعم'],
  ['R5', 'العميل INELIGIBLE ويحتاج تحويل', '#FFC7CE', 5, 'نعم', 'نعم'], ['R6', 'موعد الصرف بالشهر القادم', '#FFF2CC', 6, 'نعم', 'نعم']];
function refillSetup_(ss) {
  let sh;
  if (!ss.getSheetByName(T_RF_FILES)) { sh = ss.insertSheet(T_RF_FILES); header_(sh, RF_FILE_COLS, [80, 260, 230, 120, 140, 90, 110, 80]); sh.getRange('A:A').setNumberFormat('@'); }
  if (!ss.getSheetByName(T_RF_RX)) { sh = ss.insertSheet(T_RF_RX); header_(sh, RF_RX_COLS, [190, 80, 100, 80, 100, 110, 170, 110, 160, 100, 80, 360, 90]); sh.getRange('A:K').setNumberFormat('@'); }
  if (!ss.getSheetByName(T_RF_ACT)) { sh = ss.insertSheet(T_RF_ACT); header_(sh, RF_ACT_COLS, [90, 190, 80, 110, 60, 220, 220, 90, 140, 140, 70]); sh.getRange('A:E').setNumberFormat('@'); sh.getRange('H:H').setNumberFormat('@'); }
  if (!ss.getSheetByName(T_RF_RESP)) { sh = ss.insertSheet(T_RF_RESP); header_(sh, RF_RESP_COLS, [60, 260, 90, 70, 60, 90]); sh.getRange(2, 1, RF_SEED.length, RF_RESP_COLS.length).setValues(RF_SEED); }
}
function rfFolder_() {
  const p = props_(); let f = null; const id = p.getProperty('RF_FOLDER');
  if (id) { try { f = DriveApp.getFolderById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (!f) { const name = 'صيدلية 983 — ملفات Chronic Refill', it = DriveApp.getRootFolder().getFoldersByName(name); f = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(name); p.setProperty('RF_FOLDER', f.getId()); }
  return f;
}
function rfMonth_(m) { m = String(m || ''); if (!/^\d{4}-\d{2}$/.test(m)) fail_('اختار الشهر.'); return m; }
function rfResp_() {
  return rows_(T_RF_RESP, RF_RESP_COLS.length).filter(v => String(v[0]).trim()).map(v => ({ id: String(v[0]).trim(), label: String(v[1]), color: String(v[2] || '#FFFFFF'),
    order: Number(v[3]) || 0, active: String(v[4]) !== 'لا', closes: String(v[5]) !== 'لا' })).sort((a, b) => a.order - b.order);
}
function rfFiles_() {
  return rows_(T_RF_FILES, RF_FILE_COLS.length).filter(v => ds_(v[0])).map(v => { const at = asDate_(v[4]);
    return { month: ds_(v[0]).slice(0, 7), name: String(v[1]), id: String(v[2]), by: String(v[3]), at: at ? at.toISOString() : '', count: Number(v[5]) || 0, value: Number(v[6]) || 0, patients: Number(v[7]) || 0 }; });
}
function refillBoot_() { try { return { responses: rfResp_(), files: rfFiles_().map(f => { const o = Object.assign({}, f); delete o.id; return o; }), moveMonths: rfMoveMonths_() }; } catch (e) { return { responses: [], files: [], setup: true }; } }
/* 1.3.1: ترحيل الوصفة لتاريخ تاني (مثلاً التأمين رفض علشان المعاد لسه ماجاش) — الوصفة بتظهر في التاريخ الجديد حتى لو في شهر تاني */
const T_RF_MV = 'Refill — الترحيل';
const RF_MV_COLS = ['الكود', 'كود الوصفة', 'من شهر', 'كان مستحق', 'Membership ID', 'الاسم', 'التاريخ الجديد', 'السبب', 'الرقم الوظيفي', 'بواسطة', 'الوقت', 'الحالة', 'الوصفة (JSON)'];
const rfMvSh_ = () => fSheet_(T_RF_MV, RF_MV_COLS, [100, 190, 80, 100, 110, 170, 110, 240, 90, 120, 140, 70, 300]);
function rfMoves_() {   // آخر ترحيل شغال لكل وصفة
  const last = {};
  rowsOf_(rfMvSh_(), RF_MV_COLS.length).forEach(x => { if (String(x.v[11]) === 'ملغي') return;
    const mv = { id: String(x.v[0]), rx: String(x.v[1]), from: String(x.v[2]), due0: ds_(x.v[3]), mid: String(x.v[4]), name: String(x.v[5]), date: ds_(x.v[6]), note: String(x.v[7] || ''),
      uid: String(x.v[8]), by: String(x.v[9]), at: String(x.v[10]), snap: jsonOr_(x.v[12], null) };
    last[mv.rx] = mv; });
  return Object.values(last);
}
// وقت التسجيل كنص ثابت (الشيت ساعات بيحوّله لتاريخ)
function atS_(v) { return v instanceof Date ? fmt_(v, 'yyyy-MM-dd HH:mm') : String(v || ''); }
function rfMoveMonths_() { try { const o = {}; rfMoves_().forEach(m => { o[m.date.slice(0, 7)] = 1; }); return Object.keys(o); } catch (e) { return []; } }
function rfMonthData_(m) {
  const rx = rfRx_(m), ids = {}; rx.forEach(r => { ids[r.id] = 1; });
  const mv = rfMoves_().filter(x => ids[x.rx] || x.date.slice(0, 7) === m);
  const mids = {}; rx.forEach(r => { mids[r.mid] = 1; });   // لو ملف الشهر الجديد فيه نفس العميل، الملف هو الأساس ومش بنكرر الوصفة
  const rxIn = mv.filter(x => !ids[x.rx] && x.date.slice(0, 7) === m && x.snap && !mids[x.mid]).map(x => Object.assign({}, x.snap, { due: x.date }));
  const inIds = {}; rxIn.forEach(r => { inIds[r.id] = 1; });
  const acts = rfActs_(m).concat(Object.keys(inIds).length ? rows_(T_RF_ACT, RF_ACT_COLS.length).filter(v => inIds[String(v[1])] && ds_(v[2]).slice(0, 7) !== m).map(v => { const at = asDate_(v[9]);
    return { id: String(v[0]), rx: String(v[1]), mid: String(v[3]), resp: String(v[4]), label: String(v[5]), note: String(v[6] || ''), uid: String(v[7]), name: String(v[8]), at: at ? at.toISOString() : '', state: String(v[10]) === 'ملغي' ? 'void' : 'ok' }; }) : []);
  return { month: m, rx: rx, acts: acts, moves: mv.map(x => { const o = Object.assign({}, x); delete o.snap; return o; }), rxIn: rxIn };
}
function rfRx_(m) {
  return rows_(T_RF_RX, RF_RX_COLS.length).filter(v => ds_(v[1]).slice(0, 7) === m).map(v => {
    let items = []; try { items = JSON.parse(String(v[11] || '[]')); } catch (e) { items = []; }
    return { id: String(v[0]), due: ds_(v[2]), late: String(v[3]) === 'متأخر', due0: ds_(v[4]), mid: String(v[5]), name: String(v[6]), phone: String(v[7]),
      ins: String(v[8]), last: ds_(v[9]), mo: Number(v[10]) || 0, items: items, value: Number(v[12]) || 0 };
  });
}
function rfActs_(m) {
  return rows_(T_RF_ACT, RF_ACT_COLS.length).filter(v => String(v[0]).trim() && ds_(v[2]).slice(0, 7) === m).map(v => { const at = asDate_(v[9]);
    return { id: String(v[0]), rx: String(v[1]), mid: String(v[3]), resp: String(v[4]), label: String(v[5]), note: String(v[6] || ''), uid: String(v[7]), name: String(v[8]),
      at: at ? at.toISOString() : '', state: String(v[10]) === 'ملغي' ? 'void' : 'ok' }; });
}
const REFILL_ROUTES = {
  'rf.month': (b, u) => { staff_(u); return rfMonthData_(rfMonth_(b.month)); },
  'rf.move': (b, u) => {
    staff_(u);
    const rxId = String(b.rx || ''), date = String(b.date || ''), today = bizDate_();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail_('اختار التاريخ الجديد.');
    if (date < today) fail_('التاريخ الجديد لازم يكون النهارده أو بعد كده.');
    if (date > addDays_(today, 200)) fail_('التاريخ بعيد أوي — اختار تاريخ خلال 6 شهور.');
    let rx = rfRx_(rfMonth_(rxId.slice(0, 7))).filter(r => r.id === rxId)[0];
    const prev = rfMoves_().filter(x => x.rx === rxId)[0];
    if (!rx && prev && prev.snap) rx = prev.snap;
    if (!rx) fail_('الوصفة دي مش موجودة. حدّث الصفحة.');
    const snap = Object.assign({}, rx); delete snap.due;
    const id = 'MV' + Date.now().toString(36).toUpperCase() + rand_(2), at = stamp_(), note = String(b.note || '').trim().slice(0, 200);
    rfMvSh_().appendRow([id, rx.id, rxId.slice(0, 7), prev ? prev.date : (rx.due || ''), rx.mid, rx.name, date, note, u.uid, u.name, at, 'شغال', JSON.stringify(snap).slice(0, 45000)]);
    return { move: { id: id, rx: rx.id, date: date, note: note, by: u.name, at: at }, refill: refillBoot_() };
  },
  'rf.unmove': (b, u) => {
    staff_(u); const sh = rfMvSh_(), x = rowsOf_(sh, RF_MV_COLS.length).filter(r => String(r.v[0]) === String(b.id))[0];
    if (!x) fail_('الترحيل ده مش موجود.');
    const at = Date.parse(String(x.v[10]).replace(' ', 'T') + ':00+03:00');
    if (u.role !== 'admin' && (String(x.v[8]) !== u.uid || (at && Date.now() - at > 12 * 36e5))) fail_('مش مسموح تلغي الترحيل ده.');
    sh.getRange(x.row, 12).setValue('ملغي'); return { undone: String(b.id), refill: refillBoot_() };
  },
  // بحث في كل الشهور بالاسم أو رقم الهوية أو الجوال
  'rf.find': (b, u) => {
    staff_(u); const q = String(b.q || '').trim().toLowerCase(), qd = q.replace(/\D/g, ''); if (q.length < 2) return { list: [] };
    const mv = {}; rfMoves_().forEach(x => { mv[x.rx] = x.date; });
    const out = rows_(T_RF_RX, RF_RX_COLS.length).filter(v => { const name = String(v[6] || '').toLowerCase(), mid = String(v[5]), ph = String(v[7]).replace(/\D/g, '');
      return name.indexOf(q) > -1 || (qd.length >= 3 && (mid.indexOf(qd) > -1 || ph.indexOf(qd.replace(/^0/, '')) > -1)); })
      .map(v => ({ id: String(v[0]), month: ds_(v[1]).slice(0, 7), due: mv[String(v[0])] || ds_(v[2]), moved: !!mv[String(v[0])], name: String(v[6] || ''), mid: String(v[5]), ins: String(v[8] || ''), value: Number(v[12]) || 0 }))
      .sort((a, c) => a.month < c.month ? 1 : a.month > c.month ? -1 : 0).slice(0, 40);
    return { list: out };
  },
  'rf.upload': (b, u) => {
    admin_(u);
    const m = rfMonth_(b.month), list = Array.isArray(b.rx) ? b.rx : [];
    if (!list.length) fail_('مفيش وصفات في الملف للشهر ده.');
    if (!b.file) fail_('الملف مش موجود.');
    const bytes = Utilities.base64Decode(String(b.file).replace(/^data:[^,]+,/, ''));
    if (bytes.length > 25e6) fail_('الملف كبير جداً.');
    const name = String(b.fileName || ('Chronic refill ' + m + '.xlsx')).slice(0, 150);
    const f = rfFolder_().createFile(Utilities.newBlob(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name));
    const fsh = sheet_(T_RF_FILES), old = rows_(T_RF_FILES, RF_FILE_COLS.length);
    for (let i = old.length - 1; i >= 0; i--) if (ds_(old[i][0]).slice(0, 7) === m) fsh.deleteRow(i + 2);
    const total = list.reduce((s, r) => s + (Number(r.value) || 0), 0);
    fsh.appendRow([m, name, f.getId(), u.name, now_(), list.length, Math.round(total * 100) / 100, Number(b.patients) || 0]);
    const sh = sheet_(T_RF_RX), last = sh.getLastRow();
    if (last > 1) {
      const v = sh.getRange(2, 2, last - 1, 1).getValues();
      let i = v.length - 1;
      while (i >= 0) {
        if (ds_(v[i][0]).slice(0, 7) !== m) { i--; continue; }
        let j = i; while (j - 1 >= 0 && ds_(v[j - 1][0]).slice(0, 7) === m) j--;
        sh.deleteRows(j + 2, i - j + 1); i = j - 1;
      }
    }
    const recs = list.map(r => [String(r.id), m, String(r.due), r.late ? 'متأخر' : 'في ميعاده', String(r.due0 || ''), String(r.mid), String(r.name || ''), String(r.phone || ''),
      String(r.ins || ''), String(r.last || ''), String(r.mo || ''), JSON.stringify(r.items || []).slice(0, 45000), Number(r.value) || 0]);
    sh.getRange(sh.getLastRow() + 1, 1, recs.length, RF_RX_COLS.length).setValues(recs);
    return { month: m, count: recs.length, refill: refillBoot_() };
  },
  'rf.act': (b, u) => {
    staff_(u);
    const rxId = String(b.rx || ''), m = rfMonth_(rxId.slice(0, 7)), rx = rfRx_(m).filter(r => r.id === rxId)[0];
    if (!rx) fail_('الوصفة دي مش موجودة. حدّث الصفحة.');
    const r = rfResp_().filter(x => x.id === String(b.resp) && x.active)[0];
    if (!r) fail_('اختار الرد.');
    const id = 'A' + Date.now().toString(36).toUpperCase() + rand_(2), at = now_(), note = String(b.note || '').trim().slice(0, 300);
    sheet_(T_RF_ACT).appendRow([id, rx.id, m, rx.mid, r.id, r.label, note, u.uid, u.name, at, 'تم']);
    return { act: { id: id, rx: rx.id, mid: rx.mid, resp: r.id, label: r.label, note: note, uid: u.uid, name: u.name, at: at.toISOString(), state: 'ok' } };
  },
  'rf.undo': (b, u) => {
    staff_(u);
    const sh = sheet_(T_RF_ACT), last = sh.getLastRow();
    if (last < 2) fail_('مش موجود.');
    const v = sh.getRange(2, 1, last - 1, RF_ACT_COLS.length).getValues();
    for (let i = v.length - 1; i >= 0; i--) {
      if (String(v[i][0]) !== String(b.id) || String(v[i][10]) === 'ملغي') continue;
      const at = asDate_(v[i][9]);
      if (u.role !== 'admin' && (String(v[i][7]) !== u.uid || !at || Date.now() - at.getTime() > 12 * 36e5)) fail_('مش مسموح تلغي التسجيل ده.');
      sh.getRange(i + 2, 11).setValue('ملغي');
      sh.getRange(i + 2, 7).setValue(String(v[i][6] || '') + ' [ألغاه ' + u.name + ' ' + fmt_(now_(), 'yyyy-MM-dd HH:mm') + ']');
      return { undone: String(b.id) };
    }
    fail_('التسجيل ده مش موجود.');
  },
  'rf.resp': (b, u) => {
    admin_(u);
    const list = Array.isArray(b.responses) ? b.responses : [];
    if (!list.filter(r => r.active !== false).length) fail_('لازم رد واحد نشط على الأقل.');
    const used = {}, ids = {}; rfResp_().forEach(r => { ids[r.id] = 1; });
    const recs = list.map((r, i) => {
      const label = String(r.label || '').trim().slice(0, 80);
      if (!label) fail_('اكتب نص كل رد.');
      let id = String(r.id || '').trim();
      if (!id || used[id]) { let n = 1; while (ids['R' + n] || used['R' + n]) n++; id = 'R' + n; }
      used[id] = 1;
      const color = /^#[0-9a-f]{6}$/i.test(String(r.color || '')) ? String(r.color).toUpperCase() : '#FFFFFF';
      return [id, label, color, i + 1, r.active === false ? 'لا' : 'نعم', r.closes === false ? 'لا' : 'نعم'];
    });
    const sh = sheet_(T_RF_RESP);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, RF_RESP_COLS.length).clearContent();
    sh.getRange(2, 1, recs.length, RF_RESP_COLS.length).setValues(recs);
    return { responses: rfResp_() };
  },
  'rf.file': (b, u) => {
    admin_(u);
    const m = rfMonth_(b.month), f = rfFiles_().filter(x => x.month === m)[0];
    if (!f) fail_('مفيش ملف مرفوع للشهر ده.');
    return { name: f.name, file: Utilities.base64Encode(DriveApp.getFileById(f.id).getBlob().getBytes()), acts: rfActs_(m), responses: rfResp_() };
  },
};


/* ======================= 1.5: تكرار وصفتي ======================= */
// المدير بيرفع ملف وصفتي (شكله بيختلف من مرة للتانية) — التطبيق بيتعرّف على الأعمدة ويحسب الاستحقاق:
// الأدوية = آخر صرفية + 25 يوم · الإنسولين وحساسات السكر = + 72 يوم · من غير تاريخ = «وصفات عاجلة».
// الملف الأصلي بيتحفظ في Drive، والتنزيل بيطلع نفس الملف ومعاه عمود الإجراء جنب كل وصفة.
const T_WS_F = 'وصفتي — الملفات', T_WS_I = 'وصفتي — الأصناف', T_WS_A = 'وصفتي — الإجراءات';
const WS_F_COLS = ['الكود', 'اسم الملف', 'Drive ID', 'رفعه', 'وقت الرفع', 'عدد الوصفات', 'عدد الأصناف', 'الشيت', 'صف العناوين', 'الأعمدة (JSON)'];
const WS_I_COLS = ['كود الملف', 'رقم الصف', 'رقم الوصفة', 'رقم الهوية', 'الجوال', 'كود الصنف', 'الصنف', 'النوع', 'آخر صرف', 'الاستحقاق', 'الحي', 'الكمية'];
const WS_A_COLS = ['الكود', 'كود الملف', 'رقم الوصفة', 'رقم الهوية', 'كود الرد', 'الرد', 'ملاحظة', 'الرقم الوظيفي', 'الاسم', 'الوقت', 'الحالة'];
const WS_DAYS = { med: 25, long: 72 };
const WS_RESP_SEED = [
  { id: 'W1', label: 'تم الصرف سابقاً', color: '#D9D9D9', active: true }, { id: 'W2', label: 'العميل وافق على الصرف وسيتم التوصيل', color: '#C6EFCE', active: true },
  { id: 'W3', label: 'العميل وافق على الصرف وسيتم الاستلام من الصيدلية', color: '#DDEBF7', active: true }, { id: 'W4', label: 'العميل لا يرغب بالتكرار', color: '#FCE4D6', active: true },
  { id: 'W5', label: 'العميل خارج نطاق الصيدلية', color: '#FFF2CC', active: true }, { id: 'W6', label: 'الوصفة منتهية', color: '#FFC7CE', active: true }];
const WS_KW_SEED = ['dexcom', 'freestyle', 'libre', 'insulin', 'انسولين', 'إنسولين', 'lantus', 'toujeo', 'tresiba', 'levemir', 'basaglar', 'abasaglar', 'semglee', 'novorapid', 'novomix', 'humalog', 'apidra',
  'fiasp', 'lyumjev', 'mixtard', 'humulin', 'insulatard', 'actrapid', 'ryzodeg', 'xultophy', 'soliqua', 'admelog', 'glargine', 'aspart', 'lispro', 'degludec', 'detemir', 'glulisine'];
const wsFSh_ = () => fSheet_(T_WS_F, WS_F_COLS, [90, 260, 230, 120, 140, 90, 90, 120, 90, 300]);
const wsISh_ = () => fSheet_(T_WS_I, WS_I_COLS, [90, 70, 140, 120, 110, 100, 260, 60, 100, 100, 120, 60]);
const wsASh_ = () => fSheet_(T_WS_A, WS_A_COLS, [100, 90, 140, 120, 60, 260, 220, 90, 140, 140, 70]);
function wsResp_() { const r = jsonOr_(props_().getProperty('WS_RESP'), null); return Array.isArray(r) && r.length ? r : WS_RESP_SEED; }
function wsKw_() { const r = jsonOr_(props_().getProperty('WS_KW'), null); return Array.isArray(r) && r.length ? r : WS_KW_SEED; }
function wsFolder_() {
  const p = props_(); let f = null; const id = p.getProperty('WS_FOLDER');
  if (id) { try { f = DriveApp.getFolderById(id); if (f.isTrashed()) f = null; } catch (e) { f = null; } }
  if (!f) { const name = 'صيدلية 983 — ملفات تكرار وصفتي', it = DriveApp.getRootFolder().getFoldersByName(name); f = it.hasNext() ? it.next() : DriveApp.getRootFolder().createFolder(name); p.setProperty('WS_FOLDER', f.getId()); }
  return f;
}
function wsFiles_() {
  return rowsOf_(wsFSh_(), WS_F_COLS.length).map(x => ({ id: String(x.v[0]), name: String(x.v[1]), drive: String(x.v[2]), by: String(x.v[3]), at: atS_(x.v[4]), rx: Number(x.v[5]) || 0, n: Number(x.v[6]) || 0,
    sheet: String(x.v[7] || ''), hdr: Number(x.v[8]) || 1, map: jsonOr_(x.v[9], {}) })).sort((a, b) => a.at < b.at ? 1 : -1);
}
function wsState_() { return { files: wsFiles_().slice(0, 12).map(f => ({ id: f.id, name: f.name, by: f.by, at: f.at, rx: f.rx, n: f.n })), responses: wsResp_(), kw: wsKw_(), days: WS_DAYS }; }
function wsActs_(fid) {
  return rowsOf_(wsASh_(), WS_A_COLS.length).filter(x => String(x.v[1]) === fid).map(x => ({ id: String(x.v[0]), rx: String(x.v[2]), nid: String(x.v[3]), resp: String(x.v[4]), label: String(x.v[5]),
    note: String(x.v[6] || ''), uid: String(x.v[7]), name: String(x.v[8]), at: atS_(x.v[9]), state: String(x.v[10]) === 'ملغي' ? 'void' : 'ok' }));
}
function wsFile_(fid) { const f = wsFiles_().filter(x => x.id === String(fid || ''))[0]; if (!f) fail_('الملف ده مش موجود. حدّث الصفحة.'); return f; }
const WS_ROUTES = {
  'ws.state': (b, u) => { staff_(u); return { ws: wsState_() }; },
  'ws.data': (b, u) => {
    staff_(u); const f = wsFile_(b.file);
    const items = rowsOf_(wsISh_(), WS_I_COLS.length).filter(x => String(x.v[0]) === f.id).map(x => ({ row: Number(x.v[1]) || 0, rx: String(x.v[2]), nid: String(x.v[3]), phone: String(x.v[4]),
      code: String(x.v[5]), name: String(x.v[6]), type: String(x.v[7]) === 'long' ? 'long' : 'med', last: ds_(x.v[8]), due: ds_(x.v[9]), area: String(x.v[10] || ''), qty: String(x.v[11] || '') }));
    return { file: f.id, items: items, acts: wsActs_(f.id) };
  },
  'ws.upload': (b, u) => {
    admin_(u);
    const rows = Array.isArray(b.rows) ? b.rows : [];
    if (!rows.length) fail_('مفيش وصفات في الملف.');
    if (rows.length > 20000) fail_('الملف كبير جداً (أكتر من 20,000 سطر).');
    if (!b.file) fail_('الملف مش موجود.');
    const bytes = Utilities.base64Decode(String(b.file).replace(/^data:[^,]+,/, ''));
    if (bytes.length > 25e6) fail_('الملف كبير جداً.');
    const name = String(b.fileName || ('وصفتي ' + bizDate_() + '.xlsx')).slice(0, 150);
    const drive = wsFolder_().createFile(Utilities.newBlob(bytes, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', name));
    const id = 'WF' + Date.now().toString(36).toUpperCase(), rx = {};
    const recs = rows.map(r => { const k = String(r.rx || '').trim().slice(0, 60); rx[k] = 1;
      const last = /^\d{4}-\d{2}-\d{2}$/.test(String(r.last || '')) ? String(r.last) : '', type = r.type === 'long' ? 'long' : 'med';
      return [id, Number(r.row) || 0, k, String(r.nid || '').slice(0, 30), String(r.phone || '').slice(0, 20), String(r.code || '').slice(0, 40), String(r.name || '').slice(0, 200), type,
        last, last ? addDays_(last, WS_DAYS[type]) : '', String(r.area || '').slice(0, 80), String(r.qty || '').slice(0, 20)]; });
    const sh = wsISh_(); sh.getRange(sh.getLastRow() + 1, 1, recs.length, WS_I_COLS.length).setNumberFormat('@').setValues(recs);
    wsFSh_().appendRow([id, name, drive.getId(), u.name, stamp_(), Object.keys(rx).length, recs.length, String(b.sheet || '').slice(0, 100), Number(b.hdr) || 1, JSON.stringify(b.map || {}).slice(0, 2000)]);
    return { file: id, ws: wsState_() };
  },
  'ws.act': (b, u) => {
    staff_(u); const f = wsFile_(b.file), rxId = String(b.rx || '').trim();
    if (!rxId) fail_('الوصفة مش موجودة.');
    const r = wsResp_().filter(x => x.id === String(b.resp) && x.active !== false)[0]; if (!r) fail_('اختار الإجراء.');
    const id = newId_('WA'), at = stamp_(), note = String(b.note || '').trim().slice(0, 300);
    wsASh_().appendRow([id, f.id, rxId, String(b.nid || '').slice(0, 30), r.id, r.label, note, u.uid, u.name, at, 'تم']);
    return { act: { id: id, rx: rxId, nid: String(b.nid || ''), resp: r.id, label: r.label, note: note, uid: u.uid, name: u.name, at: at, state: 'ok' } };
  },
  'ws.undo': (b, u) => {
    staff_(u); const sh = wsASh_(), x = findRow_(sh, WS_A_COLS.length, b.id);
    const at = Date.parse(String(x.v[9]).replace(' ', 'T') + ':00+03:00');
    if (u.role !== 'admin' && (String(x.v[7]) !== u.uid || (at && Date.now() - at > 12 * 36e5))) fail_('مش مسموح تلغي التسجيل ده.');
    sh.getRange(x.row, 11).setValue('ملغي'); return { undone: String(b.id) };
  },
  'ws.resp': (b, u) => {
    admin_(u); const list = Array.isArray(b.responses) ? b.responses : [], used = {};
    if (!list.filter(r => r.active !== false && String(r.label || '').trim()).length) fail_('لازم إجراء واحد نشط على الأقل.');
    const out = list.map(r => { const label = String(r.label || '').trim().slice(0, 90); if (!label) fail_('اكتب نص كل إجراء.');
      let id = String(r.id || '').trim(); if (!id || used[id]) { let n = 1; while (used['W' + n] || list.some(y => y.id === 'W' + n && y !== r)) n++; id = 'W' + n; } used[id] = 1;
      return { id: id, label: label, color: /^#[0-9a-f]{6}$/i.test(String(r.color || '')) ? String(r.color).toUpperCase() : '#FFFFFF', active: r.active !== false }; });
    props_().setProperty('WS_RESP', JSON.stringify(out)); return { ws: wsState_() };
  },
  'ws.kw': (b, u) => {
    admin_(u); const kw = (Array.isArray(b.kw) ? b.kw : String(b.kw || '').split(/[,\n،]+/)).map(s => String(s).trim().toLowerCase()).filter(s => s.length >= 3).slice(0, 200);
    if (!kw.length) fail_('اكتب كلمة واحدة على الأقل.'); props_().setProperty('WS_KW', JSON.stringify(kw)); return { ws: wsState_() };
  },
  'ws.file': (b, u) => {
    admin_(u); const f = wsFile_(b.file);
    const rows = rowsOf_(wsISh_(), WS_I_COLS.length).filter(x => String(x.v[0]) === f.id).map(x => [Number(x.v[1]) || 0, String(x.v[2])]);
    return { name: f.name, sheet: f.sheet, hdr: f.hdr, rows: rows, acts: wsActs_(f.id), responses: wsResp_(), file: Utilities.base64Encode(DriveApp.getFileById(f.drive).getBlob().getBytes()) };
  },
};

/* ======================= 1.3: الماكيت والمهام الميدانية والإكسبايرات ======================= */
// الماكيت نفسه (المناطق والأستاندات والأوجه) متعرّف في التطبيق. هنا بنحفظ المهام والتقدم وسجل الإكسبايرات بس.
const T_FM = 'المهام الميدانية', T_FP = 'تقدم المهام الميدانية', T_EX = 'سجل الإكسبايرات';
const FM_COLS = ['الكود', 'النوع', 'العنوان', 'النطاق', 'لمين', 'من', 'إلى', 'أنشأها', 'تاريخ الإنشاء', 'الحالة', 'ملاحظة', 'خيارات'];
const FP_COLS = ['المفتاح', 'كود المهمة', 'الوش', 'نفذها (رقم)', 'نفذها', 'الوقت', 'العدد', 'ملاحظة', 'صورة', 'الحالة'];
const EX_COLS = ['الكود', 'الوش', 'الصنف', 'ينتهي (شهر)', 'الكمية', 'سجّله (رقم)', 'سجّله', 'وقت التسجيل', 'من مهمة', 'الحالة', 'آخر إجراء', 'وقت الإجراء', 'بواسطة', 'الكمية المسحوبة'];
const FM_TYPES = { exp_record: 'تسجيل الإكسبايرات', exp_pull: 'سحب الإكسبايرات', stickers: 'طباعة الاستيكرات', offers: 'تركيب كروت العروض', custom: 'مهمة' };
const PH_ZONES = { P: 1, M: 1, X: 1 };   // الصيدلية من جوه، مستودع الأدوية، رف قريب الانتهاء: للصيادلة بس (غرفة الأونلاين والكاونتر من برّه للكل)
const EX_ACT = { ret: 'مرتجع', stop: 'إيقاف بيع', near: 'رف قريب الانتهاء', gone: 'مش موجود', fix: 'اتعدّل', del: 'اتشال من السجل' };
const LANGS = { ar: 1, en: 1, bn: 1, hi: 1 };
function jsonOr_(v, d) { try { const s = String(v || '').trim(); return s ? JSON.parse(s) : d; } catch (e) { return d; } }
function trJson_(tr) {
  if (!tr || typeof tr !== 'object') return '';
  const o = {}; ['en', 'bn', 'hi'].forEach(k => { const x = String(tr[k] || '').trim().slice(0, 120); if (x) o[k] = x; });
  return Object.keys(o).length ? JSON.stringify(o) : '';
}
function execUrl_() { try { return ScriptApp.getService().getUrl() || ''; } catch (e) { return ''; } }
function ensureTopic_(u) { const t = newTopic_(); sheet_(T_USERS).getRange(u.row, U.topic).setValue(t); u.topic = t; return t; }
function fSheet_(name, cols, widths) {
  const ss = ss_();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); header_(sh, cols, widths); sh.getRange('A:Z').setNumberFormat('@'); }
  return sh;
}
const fmSheet_ = () => fSheet_(T_FM, FM_COLS, [80, 130, 220, 260, 80, 100, 100, 130, 140, 80, 220, 160]);
const fpSheet_ = () => fSheet_(T_FP, FP_COLS, [170, 80, 80, 90, 140, 150, 60, 200, 220, 70]);
const exSheet_ = () => fSheet_(T_EX, EX_COLS, [90, 80, 240, 90, 70, 90, 140, 150, 80, 120, 120, 150, 140, 90]);
function faceOk_(f) { f = String(f || '').trim().toUpperCase(); if (!/^[A-Z]\d{2}-[A-Z]$/.test(f)) fail_('كود الوش مش صحيح.'); return f; }
function zoneOf_(f) { return String(f || '').charAt(0); }
function fRows_(sh, n) { const last = sh.getLastRow(); return last < 2 ? [] : sh.getRange(2, 1, last - 1, n).getValues(); }
function migrate13_() {
  const p = props_(); if (p.getProperty('MIG13')) return;
  try {
    const us = sheet_(T_USERS); if (!String(us.getRange(1, U.lang).getValue())) us.getRange(1, U.lang).setValue('اللغة').setBackground('#2C2A6E').setFontColor('#FFFFFF').setFontWeight('bold');
    const ts = sheet_(T_TASKS); if (!String(ts.getRange(1, 17).getValue())) ts.getRange(1, 17).setValue('الترجمة').setBackground('#2C2A6E').setFontColor('#FFFFFF').setFontWeight('bold');
    fmSheet_(); fpSheet_(); exSheet_();
    p.setProperty('MIG13', '1');
  } catch (e) { console.error(e); }
}
function missionsAll_() {
  return fRows_(fmSheet_(), FM_COLS.length).filter(v => String(v[0]).trim()).map((v, i) => ({ row: i + 2, id: String(v[0]).trim(), type: String(v[1]), title: String(v[2] || ''),
    scope: jsonOr_(v[3], { all: true }), aud: String(v[4] || 'worker'), from: ds_(v[5]), to: ds_(v[6]), by: String(v[7] || ''), at: ds_(v[8]),
    state: String(v[9] || 'نشطة'), note: String(v[10] || ''), opt: jsonOr_(v[11], {}) }));
}
function missionPub_(m) { const o = Object.assign({}, m); delete o.row; return o; }
function progressOf_(ids) {
  const want = {}; ids.forEach(i => { want[i] = 1; });
  return fRows_(fpSheet_(), FP_COLS.length).filter(v => want[String(v[1])] && String(v[9]) !== 'ملغية').map(v => ({ key: String(v[0]), m: String(v[1]), face: String(v[2]),
    uid: String(v[3]), name: String(v[4]), at: ds_(v[5]), n: Number(v[6]) || 0, note: String(v[7] || ''), photo: String(v[8] || '') }));
}
function expAll_(withGone) {
  return fRows_(exSheet_(), EX_COLS.length).filter(v => String(v[0]).trim()).map((v, i) => ({ row: i + 2, id: String(v[0]), face: String(v[1]), item: String(v[2]), exp: ds_(v[3]).slice(0, 7),
    qty: Number(v[4]) || 0, uid: String(v[5]), name: String(v[6]), at: ds_(v[7]), m: String(v[8] || ''), st: String(v[9] || 'نشط'), act: String(v[10] || ''),
    actAt: ds_(v[11]), actBy: String(v[12] || ''), pulled: Number(v[13]) || 0 })).filter(e => withGone || (e.st !== 'ملغي' && e.st !== EX_ACT.del));
}
function expPub_(e) { const o = Object.assign({}, e); delete o.row; return o; }
function fieldBoot_(u) {
  try {
    migrate13_();
    const all = missionsAll_().filter(m => m.state !== 'محذوفة');
    const recent = all.filter(m => m.state === 'نشطة' || m.to >= addDays_(bizDate_(), -30));
    const vis = recent.filter(m => u.role !== 'worker' || m.aud !== 'pharmacist');
    return { missions: vis.map(missionPub_), progress: progressOf_(vis.map(m => m.id)),
      exp: u.role === 'worker' ? expAll_().filter(e => !PH_ZONES[zoneOf_(e.face)]).map(expPub_) : expAll_().map(expPub_), types: FM_TYPES };
  } catch (e) { console.error(e); return { missions: [], progress: [], exp: [], types: FM_TYPES }; }
}
function missionFor_(id, u) {
  const m = missionsAll_().filter(x => x.id === String(id))[0];
  if (!m || m.state === 'محذوفة') fail_('المهمة دي مش موجودة.');
  if (u.role === 'worker' && m.aud === 'pharmacist') fail_('المهمة دي للصيادلة.');
  return m;
}
function canFace_(m, face, u) {
  if (u.role === 'worker' && PH_ZONES[zoneOf_(face)]) fail_('الوش ده للصيادلة بس.');
  const sc = m.scope || {};
  if (!sc.all) {
    const z = sc.zones || [], un = sc.units || [];
    if (z.indexOf(zoneOf_(face)) < 0 && un.indexOf(face.slice(0, 3)) < 0) fail_('الوش ده مش ضمن المهمة.');
  }
}
const FM_TYPES_EN = { exp_record: 'Record expiries', exp_pull: 'Pull expired items', stickers: 'Print stickers', offers: 'Install offer cards', custom: 'New task' };
function notifyWorkers_(titleAr, titleEn, msg) {
  const reqs = usersAll_().filter(x => x.role === 'worker' && x.state === 'نشط' && x.topic).map(x => ({ url: CFG.ntfyServer + '/', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ topic: x.topic, title: '📋 ' + (x.lang === 'ar' ? titleAr : titleEn), message: msg, priority: 4, tags: ['clipboard'], click: CFG.appUrl || undefined }) }));
  if (reqs.length) try { UrlFetchApp.fetchAll(reqs); } catch (e) { console.error(e); }
}
// الخريطة اللي المدير عدّلها من التطبيق (لو فاضية، التطبيق بيستخدم الخريطة الأساسية)
const T_LAY = 'الماكيت';
const laySheet_ = () => fSheet_(T_LAY, ['الخريطة (JSON)', 'آخر تعديل', 'بواسطة'], [600, 150, 140]);
function layoutGet_() { try { const sh = ss_().getSheetByName(T_LAY); if (!sh || sh.getLastRow() < 2) return null; return jsonOr_(sh.getRange(2, 1).getValue(), null); } catch (e) { return null; } }
function layoutOk_(L) {
  if (!Array.isArray(L) || !L.length || L.length > 400) fail_('الخريطة مش صحيحة.');
  const seen = {};
  return L.map(r => {
    if (!Array.isArray(r) || !/^[A-Z]\d{2}$/.test(String(r[0])) || seen[r[0]]) fail_('في أستاند كوده مش صحيح أو متكرر.');
    seen[r[0]] = 1;
    const num = (v, a, b) => { v = Math.round(Number(v)); if (!isFinite(v)) fail_('مقاس مش صحيح.'); return Math.max(a, Math.min(b, v)); };
    return [String(r[0]), Number(r[1]) || 0, String(r[2] || '').slice(0, 80), String(r[3] || '').slice(0, 80), r[4] === 'm' ? 'm' : 'o', ['g', 'i', 'w', 's'].indexOf(r[5]) > -1 ? r[5] : 'g',
      num(r[6], 0, 1100), num(r[7], 0, 1400), num(r[8], 10, 500), num(r[9], 10, 500), String(r[10] || '').replace(/[^LRTB]/g, '').slice(0, 2)];
  });
}
const FIELD_ROUTES = {
  'layout.save': (b, u) => {
    admin_(u);
    const L = layoutOk_(b.layout), at = fmt_(now_(), 'yyyy-MM-dd HH:mm'), sh = laySheet_();
    if (sh.getLastRow() >= 2) sh.getRange(3, 1, 1, 3).setValues([sh.getRange(2, 1, 1, 3).getValues()[0]]);   // النسخة اللي قبلها في الصف 3
    sh.getRange(2, 1, 1, 3).setValues([[JSON.stringify(L), at, u.name]]);
    // لو أستاند اتنقل لمنطقة تانية كوده بيتغيّر: نحدّث سجل الإكسبايرات والمهام
    const rm = {}; Object.keys(b.remap || {}).forEach(k => { const v = String(b.remap[k]); if (/^[A-Z]\d{2}-[A-Z]$/.test(k) && /^[A-Z]\d{2}-[A-Z]$/.test(v)) rm[k] = v; });
    if (Object.keys(rm).length) {
      const exs = exSheet_(); expAll_(true).forEach(e => { if (rm[e.face]) exs.getRange(e.row, 2).setValue(rm[e.face]); });
      const um = {}; Object.keys(rm).forEach(k => { um[k.slice(0, 3)] = rm[k].slice(0, 3); });
      const fms = fmSheet_(); missionsAll_().forEach(m => { const sc = m.scope || {}; if (!sc.units || !sc.units.some(x => um[x])) return; sc.units = sc.units.map(x => um[x] || x); fms.getRange(m.row, 4).setValue(JSON.stringify(sc)); });
    }
    return { layout: L, field: fieldBoot_(u) };
  },
  'me.lang': (b, u) => {
    const l = String(b.lang || ''); if (!LANGS[l]) fail_('لغة غير معروفة.');
    sheet_(T_USERS).getRange(u.row, U.lang).setValue(l);
    return { lang: l };
  },
  'fm.state': (b, u) => ({ field: fieldBoot_(u) }),
  // مهمة ميدانية جديدة / تعديل (المدير)
  'fm.save': (b, u) => {
    admin_(u);
    const m = b.mission || {};
    if (!FM_TYPES[m.type]) fail_('اختار نوع المهمة.');
    const title = String(m.title || FM_TYPES[m.type]).trim().slice(0, 80);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(m.from)) || !/^\d{4}-\d{2}-\d{2}$/.test(String(m.to))) fail_('اختار تاريخ البداية والنهاية.');
    if (m.to < m.from) fail_('تاريخ النهاية قبل البداية.');
    const aud = ['worker', 'pharmacist', 'both'].indexOf(m.aud) > -1 ? m.aud : 'worker';
    const sc = m.scope && !m.scope.all ? { zones: (m.scope.zones || []).filter(z => /^[A-Z]$/.test(z)), units: (m.scope.units || []).filter(x => /^[A-Z]\d{2}$/.test(x)) } : { all: true };
    if (!sc.all && !sc.zones.length && !sc.units.length) fail_('اختار المناطق أو الأستاندات.');
    const opt = { months: Math.min(24, Math.max(1, Number((m.opt || {}).months) || 6)), photo: !!(m.opt || {}).photo, tr: trJson_((m.opt || {}).tr) ? JSON.parse(trJson_((m.opt || {}).tr)) : undefined };
    const sh = fmSheet_(), all = missionsAll_();
    let id = String(m.id || ''), row = 0;
    if (id) { const x = all.filter(y => y.id === id)[0]; if (!x) fail_('المهمة مش موجودة.'); row = x.row; }
    else { let n = all.length + 1; while (all.some(y => y.id === 'F' + n)) n++; id = 'F' + n; }
    const rec = [id, m.type, title, JSON.stringify(sc), aud, m.from, m.to, row ? sh.getRange(row, 8).getValue() : u.name, row ? sh.getRange(row, 9).getValue() : fmt_(now_(), 'yyyy-MM-dd HH:mm'),
      m.state === 'منتهية' ? 'منتهية' : 'نشطة', String(m.note || '').slice(0, 300), JSON.stringify(opt)];
    if (row) sh.getRange(row, 1, 1, FM_COLS.length).setValues([rec]); else sh.appendRow(rec);
    if (!row && aud !== 'pharmacist' && b.notify !== false) notifyWorkers_(title, (opt.tr && opt.tr.en) || FM_TYPES_EN[m.type], m.from + ' → ' + m.to + (m.note ? '\n' + String(m.note).slice(0, 140) : ''));
    return { field: fieldBoot_(u), id: id };
  },
  // إنهاء أو حذف (الحذف بيخفيها من المنصة، والسجل بيفضل في الشيت)
  'fm.close': (b, u) => {
    admin_(u);
    const m = missionsAll_().filter(x => x.id === String(b.id))[0];
    if (!m) fail_('المهمة مش موجودة.');
    fmSheet_().getRange(m.row, 10).setValue(b.del ? 'محذوفة' : (b.reopen ? 'نشطة' : 'منتهية'));
    return { field: fieldBoot_(u) };
  },
  // تسجيل وش: تم + (للتسجيل) الأصناف + (للسحب) الإجراءات
  'fm.face': (b, u) => {
    const m = missionFor_(b.id, u), face = faceOk_(b.face);
    if (m.state !== 'نشطة') fail_('المهمة دي اتقفلت.');
    if (bizDate_() < m.from) fail_('المهمة لسه ما بدأتش.');
    canFace_(m, face, u);
    const key = m.id + '|' + face;
    const ex = progressOf_([m.id]).filter(p => p.key === key)[0];
    if (ex) fail_('الوش ده اتسجّل بالفعل بواسطة ' + ex.name + '.');
    const at = fmt_(now_(), 'yyyy-MM-dd HH:mm');
    let photo = '';
    if (b.photo) {
      const bytes = Utilities.base64Decode(String(b.photo).replace(/^data:[^,]+,/, ''));
      if (bytes.length > CFG.maxPhotoMB * 1e6) fail_('الصورة كبيرة.');
      photo = photosFolder_(fmt_(now_(), 'yyyy-MM')).createFile(Utilities.newBlob(bytes, 'image/jpeg', m.id + '_' + face + '_' + u.uid + '.jpg')).getUrl();
    }
    const exs = exSheet_();
    let added = 0;
    if (m.type === 'exp_record' || m.type === 'exp_pull') {
      (Array.isArray(b.items) ? b.items : []).slice(0, 60).forEach(it => {
        const name = String(it.item || '').trim().slice(0, 120), exp = String(it.exp || ''), qty = Math.max(0, Math.min(9999, Number(it.qty) || 0));
        if (!name || !/^\d{4}-\d{2}$/.test(exp)) return;
        const pull = m.type === 'exp_pull';   // في السحب: الصنف اللي اتلقى ومش متسجّل بيتسجّل مرتجع على طول
        exs.appendRow(['E' + Date.now().toString(36).toUpperCase() + rand_(3), face, name, exp, qty, u.uid, u.name, at, m.id, pull ? 'مرتجع' : 'نشط', pull ? 'مرتجع (' + m.id + ')' : '', pull ? at : '', pull ? u.name : '', pull ? qty : '']);
        added++;
      });
    }
    if (m.type === 'exp_pull' && Array.isArray(b.acts)) {
      const all = expAll_(), byId = {}; all.forEach(e => { byId[e.id] = e; });
      b.acts.slice(0, 80).forEach(a => {
        const e = byId[String(a.id)], act = EX_ACT[a.act];
        if (!e || !act || a.act === 'fix' || a.act === 'del') return;
        const st = a.act === 'near' ? 'رف قريب الانتهاء' : a.act === 'gone' ? 'مش موجود' : a.act === 'stop' ? 'إيقاف بيع' : 'مرتجع';
        const newFace = a.act === 'near' && /^[A-Z]\d{2}-[A-Z]$/.test(String(a.to || '')) ? String(a.to) : e.face;
        exs.getRange(e.row, 2).setValue(newFace);
        exs.getRange(e.row, 10, 1, 5).setValues([[st, act + ' (' + m.id + ')', at, u.name, Math.max(0, Number(a.qty) || e.qty)]]);
      });
    }
    fpSheet_().appendRow([key, m.id, face, u.uid, u.name, at, Math.max(0, Number(b.n) || added), String(b.note || '').slice(0, 300), photo, 'تمت']);
    return { field: fieldBoot_(u) };
  },
  'fm.undo': (b, u) => {
    const m = missionFor_(b.id, u), face = faceOk_(b.face), key = m.id + '|' + face;
    const sh = fpSheet_(), last = sh.getLastRow();
    for (let r = last; r >= 2; r--) {
      const v = sh.getRange(r, 1, 1, FP_COLS.length).getValues()[0];
      if (String(v[0]) !== key || String(v[9]) === 'ملغية') continue;
      const at = Date.parse(String(v[5]).replace(' ', 'T') + ':00+03:00');
      if (u.role !== 'admin' && (String(v[3]) !== u.uid || (at && Date.now() - at > 12 * 36e5))) fail_('مش مسموح تلغي التسجيل ده.');
      sh.getRange(r, 10).setValue('ملغية');
      const exs = exSheet_();
      expAll_().filter(e => e.m === m.id && e.face === face && e.uid === String(v[3]) && e.at === String(v[5])).forEach(e => exs.getRange(e.row, 10).setValue('ملغي'));
      // إجراءات السحب اللي اتعملت في نفس التسجيل بترجع «نشط»
      expAll_().filter(e => e.actAt === String(v[5]) && e.actBy === String(v[4]) && e.act.indexOf('(' + m.id + ')') > -1 && e.m !== m.id).forEach(e => exs.getRange(e.row, 10, 1, 5).setValues([['نشط', '', '', '', '']]));
      return { field: fieldBoot_(u) };
    }
    fail_('التسجيل ده مش موجود.');
  },
  // تعديل صنف في السجل (الصيدلي/المدير، أو العامل اللي سجّله)
  'exp.edit': (b, u) => {
    const e = expAll_().filter(x => x.id === String(b.id))[0];
    if (!e) fail_('الصنف مش موجود.');
    if (u.role === 'worker' && e.uid !== u.uid) fail_('مش مسموح.');
    const sh = exSheet_(), at = fmt_(now_(), 'yyyy-MM-dd HH:mm');
    if (b.del) { sh.getRange(e.row, 10, 1, 4).setValues([[EX_ACT.del, EX_ACT.del, at, u.name]]); return { field: fieldBoot_(u) }; }
    const name = String(b.item || e.item).trim().slice(0, 120), exp = /^\d{4}-\d{2}$/.test(String(b.exp)) ? String(b.exp) : e.exp, qty = Math.max(0, Number(b.qty != null ? b.qty : e.qty) || 0);
    sh.getRange(e.row, 3, 1, 3).setValues([[name, exp, qty]]);
    sh.getRange(e.row, 11, 1, 3).setValues([[EX_ACT.fix, at, u.name]]);
    return { field: fieldBoot_(u) };
  },
};


/* ======================= 1.3: نوتتي + النواقص + باقي العملاء + أرصدة غلط ======================= */
// قاعدة الأصناف نفسها ملف ثابت (items.json) جنب التطبيق على GitHub. هنا بنحفظ الأصناف المؤقتة والحركة بس.
const T_NOTE = 'مهامي الشخصية', T_SH = 'النواقص', T_CU = 'باقي العملاء', T_ST = 'أرصدة غلط', T_TMP = 'أصناف مؤقتة';
const NOTE_COLS = ['الكود', 'الرقم الوظيفي', 'الاسم', 'المهمة', 'النوع', 'تفضل لحد ما أشيلها', 'اليوم', 'الحالة', 'وقت التنفيذ', 'وقت الإضافة'];
const SH_COLS = ['الكود', 'النوع', 'كود الصنف', 'الصنف', 'الكمية', 'كود العميل', 'سجّله (رقم)', 'سجّله', 'الوقت', 'الحالة', 'وقت الحالة', 'بواسطة', 'ملاحظة'];
const CU_COLS = ['كود العميل', 'جوال العميل', 'نوع الفاتورة', 'ملاحظة', 'سجّله (رقم)', 'سجّله', 'الوقت', 'الحالة', 'وقت الحالة', 'بواسطة'];
const ST_COLS = ['الكود', 'كود الصنف', 'الصنف', 'الفرق', 'الكمية', 'ملاحظة', 'سجّله (رقم)', 'سجّله', 'الوقت', 'الحالة', 'وقت الحالة', 'بواسطة'];
const TMP_COLS = ['كود الصنف', 'الصنف', 'ضافه', 'الوقت'];
// 1.5: أخطاء الطلبيات — لازم تترفع على DRS خلال 7 أيام من وصول الطلبية
const T_OE = 'أخطاء الطلبيات';
const OE_COLS = ['الكود', 'رقم الطلبية', 'الرقم الوظيفي للسواق', 'تاريخ الوصول', 'آخر ميعاد للرفع', 'الأصناف (JSON)', 'ملاحظة', 'سجّله (رقم)', 'سجّله', 'الوقت',
  'الحالة', 'رقم بلاغ DRS', 'رفعه', 'وقت الرفع', 'قفله', 'وقت القفل', 'الصورة'];
const OE_TYPES = ['ناقص', 'زيادة', 'صنف غلط', 'تالف / مكسور', 'إكسباير قريب', 'سعر غلط'];
const OE_DAYS = 7;
const oeSh_ = () => fSheet_(T_OE, OE_COLS, [100, 110, 110, 100, 110, 380, 200, 90, 120, 140, 70, 120, 120, 140, 120, 140, 200]);
function oeList_() {
  const since = addDays_(bizDate_(), -45);
  return rowsOf_(oeSh_(), OE_COLS.length).map(x => ({ id: String(x.v[0]), order: String(x.v[1]), driver: String(x.v[2]), date: ds_(x.v[3]), due: ds_(x.v[4]), items: jsonOr_(x.v[5], []), note: String(x.v[6] || ''),
    uid: String(x.v[7]), by: String(x.v[8]), at: atS_(x.v[9]), st: String(x.v[10] || 'مفتوح'), ref: String(x.v[11] || ''), drsBy: String(x.v[12] || ''), drsAt: atS_(x.v[13]),
    closeBy: String(x.v[14] || ''), closeAt: atS_(x.v[15]), photo: String(x.v[16] || '') }))
    .filter(o => o.st !== 'ملغي' && (o.st !== 'اتقفل' || o.closeAt.slice(0, 10) >= since || o.date >= since));
}
const INV_TYPES = { cash: 'كاش', ins: 'تأمين', del: 'طلب توصيل', hs: 'هنقرستيشن', wsf: 'وصفتي' };
const noteSh_ = () => fSheet_(T_NOTE, NOTE_COLS, [90, 90, 120, 320, 90, 110, 100, 80, 140, 140]);
const shSh_ = () => fSheet_(T_SH, SH_COLS, [100, 70, 110, 260, 60, 100, 90, 120, 140, 80, 140, 120, 200]);
const cuSh_ = () => fSheet_(T_CU, CU_COLS, [100, 120, 100, 200, 90, 120, 140, 80, 140, 120]);
const stSh_ = () => fSheet_(T_ST, ST_COLS, [100, 110, 260, 70, 60, 200, 90, 120, 140, 80, 140, 120]);
const tmpSh_ = () => fSheet_(T_TMP, TMP_COLS, [120, 280, 120, 140]);
const stamp_ = () => fmt_(now_(), 'yyyy-MM-dd HH:mm');
const newId_ = p => p + Date.now().toString(36).toUpperCase() + rand_(2);
function itemOk_(it) {
  const code = String((it && it.code) || '').trim().slice(0, 40), name = String((it && it.name) || '').trim().slice(0, 160);
  if (!code || !name) fail_('اختار الصنف.');
  return { code, name };
}
function qtyOk_(q) { const n = Math.round(Number(q)); if (!(n > 0) || n > 9999) fail_('اكتب الكمية.'); return n; }
function phoneOk_(p) { let d = digits_(p); if (d.indexOf('966') === 0) d = '0' + d.slice(3); if (d.length === 9 && d[0] === '5') d = '0' + d; if (!/^05\d{8}$/.test(d)) fail_('رقم الجوال لازم يكون 10 أرقام ويبدأ بـ 05.'); return d; }
function rowsOf_(sh, n) { return fRows_(sh, n).map((v, i) => ({ v: v, row: i + 2 })).filter(x => String(x.v[0]).trim()); }
function opsBoot_(u) {
  if (u.role === 'worker') return null;
  try {
    const today = bizDate_(), since3 = addDays_(today, -3), since7 = addDays_(today, -7);
    const notes = rowsOf_(noteSh_(), NOTE_COLS.length).filter(x => String(x.v[1]) === u.uid && String(x.v[7]) !== 'محذوفة')
      .map(x => ({ id: String(x.v[0]), text: String(x.v[3]), tag: String(x.v[4] || ''), keep: String(x.v[5]) === 'نعم', date: ds_(x.v[6]), done: String(x.v[7]) === 'تمت', doneAt: atS_(x.v[8]), at: atS_(x.v[9]) }))
      .filter(n => n.keep || n.date === today || !n.done);   // المهمة بتفضل طول ما هي ما اتعملتش
    const lines = rowsOf_(shSh_(), SH_COLS.length).map(x => ({ id: String(x.v[0]), kind: String(x.v[1]), code: String(x.v[2]), name: String(x.v[3]), qty: Number(x.v[4]) || 0, cust: String(x.v[5] || ''),
      uid: String(x.v[6]), by: String(x.v[7]), at: atS_(x.v[8]), st: String(x.v[9] || 'مفتوح'), stAt: atS_(x.v[10]), stBy: String(x.v[11] || ''), note: String(x.v[12] || '') }))
      .filter(l => l.st !== 'ملغي' && (l.st === 'مفتوح' || l.stAt.slice(0, 10) >= since3 || l.kind === 'عميل'));
    const custs = rowsOf_(cuSh_(), CU_COLS.length).map(x => ({ id: String(x.v[0]), phone: String(x.v[1]), type: String(x.v[2] || ''), note: String(x.v[3] || ''), uid: String(x.v[4]), by: String(x.v[5]), at: atS_(x.v[6]),
      st: String(x.v[7] || 'مستني'), stAt: atS_(x.v[8]), stBy: String(x.v[9] || '') }))
      .filter(c => c.st === 'مستني' || (c.st === 'اتسلّم' && c.stAt.slice(0, 10) >= since7));
    const keepC = {}; custs.forEach(c => { keepC[c.id] = 1; });
    const stock = rowsOf_(stSh_(), ST_COLS.length).map(x => ({ id: String(x.v[0]), code: String(x.v[1]), name: String(x.v[2]), dir: String(x.v[3]), qty: Number(x.v[4]) || 0, note: String(x.v[5] || ''),
      uid: String(x.v[6]), by: String(x.v[7]), at: atS_(x.v[8]), st: String(x.v[9] || 'مفتوح'), stAt: atS_(x.v[10]), stBy: String(x.v[11] || '') }))
      .filter(t => t.st === 'مفتوح' || (t.st === 'اتعدّل' && t.stAt.slice(0, 10) >= since7));
    const temp = rowsOf_(tmpSh_(), TMP_COLS.length).map(x => [String(x.v[0]), String(x.v[1])]);
    let oes = []; try { oes = oeList_(); } catch (e) { console.error(e); }
    return { notes, lines: lines.filter(l => l.kind !== 'عميل' || keepC[l.cust]), custs, stock, temp, types: INV_TYPES, oes: oes, oeTypes: OE_TYPES, oeDays: OE_DAYS };
  } catch (e) { console.error(e); return { notes: [], lines: [], custs: [], stock: [], temp: [], types: INV_TYPES, oes: [], oeTypes: OE_TYPES, oeDays: OE_DAYS }; }
}
function findRow_(sh, n, id) { const x = rowsOf_(sh, n).filter(r => String(r.v[0]) === String(id))[0]; if (!x) fail_('السطر ده مش موجود.'); return x; }
function ownOrAdmin_(u, uid) { if (u.role !== 'admin' && String(uid) !== u.uid) fail_('مش مسموح — اللي سجّله أو المدير بس.'); }
const OPS_ROUTES = {
  'ops.state': (b, u) => { staff_(u); return { ops: opsBoot_(u) }; },
  // نوتتي
  'note.add': (b, u) => {
    staff_(u); const text = String(b.text || '').trim().slice(0, 300); if (!text) fail_('اكتب المهمة.');
    noteSh_().appendRow([newId_('N'), u.uid, u.name, text, String(b.tag || '').slice(0, 30), b.keep ? 'نعم' : 'لا', bizDate_(), 'مفتوحة', '', stamp_()]);
    return { ops: opsBoot_(u) };
  },
  'note.done': (b, u) => {
    staff_(u); const sh = noteSh_(), x = findRow_(sh, NOTE_COLS.length, b.id); ownOrAdmin_(u, x.v[1]); if (String(x.v[1]) !== u.uid) fail_('دي نوتة زميل.');
    sh.getRange(x.row, 8, 1, 2).setValues([[b.undo ? 'مفتوحة' : 'تمت', b.undo ? '' : stamp_()]]);
    return { ops: opsBoot_(u) };
  },
  'note.del': (b, u) => {
    staff_(u); const sh = noteSh_(), x = findRow_(sh, NOTE_COLS.length, b.id); if (String(x.v[1]) !== u.uid) fail_('دي نوتة زميل.');
    sh.getRange(x.row, 8).setValue('محذوفة'); return { ops: opsBoot_(u) };
  },
  // صنف جديد مؤقت (لحد ما قاعدة الأصناف تتحدّث)
  'item.add': (b, u) => {
    staff_(u); const it = itemOk_(b.item), sh = tmpSh_();
    if (rowsOf_(sh, TMP_COLS.length).some(x => String(x.v[0]).toUpperCase() === it.code.toUpperCase())) fail_('الكود ده متضاف بالفعل.');
    sh.appendRow([it.code, it.name, u.name, stamp_()]); return { ops: opsBoot_(u), item: it };
  },
  // النواقص
  'sh.add': (b, u) => {
    staff_(u); const it = itemOk_(b.item), q = qtyOk_(b.qty);
    shSh_().appendRow([newId_('S'), 'ناقص', it.code, it.name, q, '', u.uid, u.name, stamp_(), 'مفتوح', '', '', String(b.note || '').slice(0, 200)]);
    return { ops: opsBoot_(u) };
  },
  // «اتطلب» لكود أو أكتر: كل السطور المفتوحة بتاعته (نواقص + عملاء)
  'sh.order': (b, u) => {
    staff_(u); const codes = {}; (b.codes || []).forEach(c => { codes[String(c)] = 1; }); if (!Object.keys(codes).length) fail_('اختار الأصناف.');
    const sh = shSh_(), at = stamp_(); let n = 0;
    rowsOf_(sh, SH_COLS.length).forEach(x => { if (codes[String(x.v[2])] && String(x.v[9] || 'مفتوح') === 'مفتوح') { sh.getRange(x.row, 10, 1, 3).setValues([['اتطلب', at, u.name]]); n++; } });
    return { ops: opsBoot_(u), n: n };
  },
  'sh.unorder': (b, u) => {
    staff_(u); const sh = shSh_(), code = String(b.code), at = String(b.at || '');
    rowsOf_(sh, SH_COLS.length).forEach(x => { if (String(x.v[2]) === code && String(x.v[9]) === 'اتطلب' && (!at || String(x.v[10]) === at)) sh.getRange(x.row, 10, 1, 3).setValues([['مفتوح', '', '']]); });
    return { ops: opsBoot_(u) };
  },
  'sh.del': (b, u) => { staff_(u); const sh = shSh_(), x = findRow_(sh, SH_COLS.length, b.id); ownOrAdmin_(u, x.v[6]); sh.getRange(x.row, 10, 1, 3).setValues([['ملغي', stamp_(), u.name]]); return { ops: opsBoot_(u) }; },
  // باقي العملاء: العميل + الأصناف الباقية (بتدخل في النواقص لوحدها)
  'cu.add': (b, u) => {
    staff_(u); const phone = phoneOk_(b.phone), type = INV_TYPES[b.type] ? INV_TYPES[b.type] : '';
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 30).map(it => Object.assign(itemOk_(it), { qty: qtyOk_(it.qty) }));
    if (!items.length) fail_('ضيف صنف واحد على الأقل.');
    const id = newId_('U'), at = stamp_();
    cuSh_().appendRow([id, phone, type, String(b.note || '').slice(0, 200), u.uid, u.name, at, 'مستني', '', '']);
    const sh = shSh_(); items.forEach((it, k) => sh.appendRow([id + '-' + (k + 1), 'عميل', it.code, it.name, it.qty, id, u.uid, u.name, at, 'مفتوح', '', '', '']));
    return { ops: opsBoot_(u), id: id };
  },
  'cu.done': (b, u) => {
    staff_(u); const sh = cuSh_(), x = findRow_(sh, CU_COLS.length, b.id), at = stamp_();
    sh.getRange(x.row, 8, 1, 3).setValues([[b.undo ? 'مستني' : 'اتسلّم', b.undo ? '' : at, b.undo ? '' : u.name]]);
    return { ops: opsBoot_(u) };
  },
  'cu.del': (b, u) => {
    staff_(u); const sh = cuSh_(), x = findRow_(sh, CU_COLS.length, b.id); ownOrAdmin_(u, x.v[4]); const at = stamp_();
    sh.getRange(x.row, 8, 1, 3).setValues([['ملغي', at, u.name]]);
    const ls = shSh_(); rowsOf_(ls, SH_COLS.length).forEach(l => { if (String(l.v[5]) === String(b.id) && String(l.v[9]) === 'مفتوح') ls.getRange(l.row, 10, 1, 3).setValues([['ملغي', at, u.name]]); });
    return { ops: opsBoot_(u) };
  },
  // أرصدة غلط
  'st.add': (b, u) => {
    staff_(u); const it = itemOk_(b.item), q = qtyOk_(b.qty), dir = b.dir === 'plus' ? 'زيادة' : 'نقص';
    stSh_().appendRow([newId_('R'), it.code, it.name, dir, q, String(b.note || '').slice(0, 200), u.uid, u.name, stamp_(), 'مفتوح', '', '']);
    return { ops: opsBoot_(u) };
  },
  'st.done': (b, u) => {
    staff_(u); const sh = stSh_(), x = findRow_(sh, ST_COLS.length, b.id);
    sh.getRange(x.row, 10, 1, 3).setValues([[b.undo ? 'مفتوح' : 'اتعدّل', b.undo ? '' : stamp_(), b.undo ? '' : u.name]]);
    return { ops: opsBoot_(u) };
  },
  'st.del': (b, u) => { staff_(u); const sh = stSh_(), x = findRow_(sh, ST_COLS.length, b.id); ownOrAdmin_(u, x.v[6]); sh.getRange(x.row, 10, 1, 3).setValues([['ملغي', stamp_(), u.name]]); return { ops: opsBoot_(u) }; },
  // 1.5: أخطاء الطلبيات
  'oe.add': (b, u) => {
    staff_(u);
    const order = String(b.order || '').trim().slice(0, 40), driver = digits_(b.driver).slice(0, 12), date = String(b.date || '');
    if (!order) fail_('اكتب رقم الطلبية.');
    if (!driver) fail_('اكتب الرقم الوظيفي للسواق.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date > bizDate_()) fail_('اختار تاريخ وصول الطلبية (مش بعد النهارده).');
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 40).map(it => Object.assign(itemOk_(it), { qty: qtyOk_(it.qty), type: OE_TYPES.indexOf(String(it.type)) > -1 ? String(it.type) : OE_TYPES[0] }));
    if (!items.length) fail_('ضيف صنف واحد على الأقل.');
    const id = newId_('E');
    let photo = '';
    if (b.photo) { const bytes = Utilities.base64Decode(String(b.photo).replace(/^data:[^,]+,/, '')); if (bytes.length > 6e6) fail_('الصورة كبيرة.'); photo = photosFolder_(fmt_(now_(), 'yyyy-MM')).createFile(Utilities.newBlob(bytes, 'image/jpeg', 'order-error_' + order + '_' + id + '.jpg')).getUrl(); }
    oeSh_().appendRow([id, order, driver, date, addDays_(date, OE_DAYS), JSON.stringify(items), String(b.note || '').slice(0, 300), u.uid, u.name, stamp_(), 'مفتوح', '', '', '', '', '', photo]);
    return { ops: opsBoot_(u), id: id };
  },
  'oe.drs': (b, u) => {   // اترفع على DRS (برقم البلاغ) — أو رجوع
    staff_(u); const sh = oeSh_(), x = findRow_(sh, OE_COLS.length, b.id);
    if (b.undo) sh.getRange(x.row, 11, 1, 4).setValues([['مفتوح', '', '', '']]);
    else sh.getRange(x.row, 11, 1, 4).setValues([['اترفع', String(b.ref || '').trim().slice(0, 60), u.name, stamp_()]]);
    return { ops: opsBoot_(u) };
  },
  'oe.close': (b, u) => {   // اتقفل (اتعوّض أو اتسوّى)
    staff_(u); const sh = oeSh_(), x = findRow_(sh, OE_COLS.length, b.id);
    if (b.undo) sh.getRange(x.row, 11).setValue(String(x.v[11] || '') ? 'اترفع' : 'مفتوح'), sh.getRange(x.row, 15, 1, 2).setValues([['', '']]);
    else { sh.getRange(x.row, 11).setValue('اتقفل'); sh.getRange(x.row, 15, 1, 2).setValues([[u.name, stamp_()]]); }
    return { ops: opsBoot_(u) };
  },
  'oe.del': (b, u) => { staff_(u); const sh = oeSh_(), x = findRow_(sh, OE_COLS.length, b.id); ownOrAdmin_(u, x.v[7]); sh.getRange(x.row, 11).setValue('ملغي'); return { ops: opsBoot_(u) }; },
};


/* ======================= 1.3: التحقيقات (التارجت الشهري) + المسابقات والمشاريع ======================= */
const T_TG = 'التارجت', T_TGD = 'التحقيقات اليومية', T_CP = 'المسابقات والمشاريع', T_CPU = 'تحديثات المسابقات';
const TG_KEYS = ['total', 'cas', 'nupco', 'diamond', 'gold', 'silver', 'own'];
const tgSh_ = () => fSheet_(T_TG, ['الشهر', 'التارجت (JSON)', 'آخر تعديل', 'بواسطة'], [90, 420, 140, 120]);
const tgdSh_ = () => fSheet_(T_TGD, ['الشهر', 'عدد الأيام', 'المبيعات (JSON)', 'الوقت', 'بواسطة'], [90, 80, 420, 140, 120]);
const cpSh_ = () => fSheet_(T_CP, ['الكود', 'النوع', 'العنوان', 'من', 'إلى', 'الوحدة', 'التارجت', 'الأصناف (JSON)', 'ملاحظة', 'الحالة', 'الوقت', 'بواسطة'], [80, 70, 220, 100, 100, 70, 90, 300, 220, 70, 140, 120]);
const cpuSh_ = () => fSheet_(T_CPU, ['الكود', 'الوقت', 'بواسطة', 'الإجمالي', 'لكل صنف (JSON)', 'ملاحظة'], [80, 140, 120, 90, 300, 200]);
function numMap_(o, allowPct) { const r = {}; TG_KEYS.forEach(k => { const v = Number(o && o[k]); if (isFinite(v) && v >= 0) r[k] = Math.round(v * 100) / 100; }); if (allowPct) ['total', 'cas', 'nupco', 'own'].forEach(k => { const raw = o && o[k + 'Pct'], p = Number(raw); if (raw !== '' && raw != null && isFinite(p) && p >= 0) r[k + 'Pct'] = Math.round(p * 100) / 100; }); return r; }
function tgAmt_(k, v, T, d, D) { const p = v ? v[k + 'Pct'] : null; return p != null && p !== '' && isFinite(+p) ? (+p / 100) * T * d / D : Number(v && v[k]) || 0; }   // 1.5: بالنسبة زي Own brand
function tgBoot_(u) {
  if (u.role === 'worker') return null;
  try {
    const months = {};
    rowsOf_(tgSh_(), 4).forEach(x => { const m = ds_(x.v[0]).slice(0, 7); months[m] = months[m] || { month: m, targets: {}, days: [] }; months[m].targets = jsonOr_(x.v[1], {}); months[m].tAt = String(x.v[2] || ''); });
    rowsOf_(tgdSh_(), 5).forEach(x => { const m = ds_(x.v[0]).slice(0, 7); months[m] = months[m] || { month: m, targets: {}, days: [] }; months[m].days.push({ d: Number(x.v[1]) || 0, vals: jsonOr_(x.v[2], {}), at: String(x.v[3] || ''), by: String(x.v[4] || '') }); });
    const list = Object.values(months).sort((a, b) => a.month < b.month ? 1 : -1).slice(0, 6);
    const ups = {}; rowsOf_(cpuSh_(), 6).forEach(x => { (ups[String(x.v[0])] = ups[String(x.v[0])] || []).push({ at: String(x.v[1]), by: String(x.v[2]), total: Number(x.v[3]) || 0, per: jsonOr_(x.v[4], {}), note: String(x.v[5] || '') }); });
    const since = addDays_(bizDate_(), -60);
    const cps = rowsOf_(cpSh_(), 12).map(x => ({ id: String(x.v[0]), kind: String(x.v[1]), title: String(x.v[2]), from: ds_(x.v[3]), to: ds_(x.v[4]), unit: String(x.v[5] || ''), target: Number(x.v[6]) || 0,
      items: jsonOr_(x.v[7], []), note: String(x.v[8] || ''), st: String(x.v[9] || 'شغال'), at: String(x.v[10] || ''), by: String(x.v[11] || '') }))
      .filter(c => c.st !== 'محذوف' && (c.st === 'شغال' || !c.to || c.to >= since)).map(c => Object.assign(c, { ups: (ups[c.id] || []).slice(-30) }));
    return { months: list, cps: cps };
  } catch (e) { console.error(e); return { months: [], cps: [] }; }
}
const TG_ROUTES = {
  'tg.state': (b, u) => { staff_(u); return { tg: tgBoot_(u) }; },
  'tg.target': (b, u) => {
    admin_(u); const m = String(b.month || ''); if (!/^\d{4}-\d{2}$/.test(m)) fail_('اختار الشهر.');
    const t = numMap_(b.targets); if (!Object.keys(t).length) fail_('اكتب التارجت.');
    const sh = tgSh_(), x = rowsOf_(sh, 4).filter(r => ds_(r.v[0]).slice(0, 7) === m)[0], rec = [m, JSON.stringify(t), stamp_(), u.name];
    if (x) sh.getRange(x.row, 1, 1, 4).setValues([rec]); else sh.appendRow(rec);
    return { tg: tgBoot_(u) };
  },
  'tg.day': (b, u) => {
    admin_(u); const m = String(b.month || ''); if (!/^\d{4}-\d{2}$/.test(m)) fail_('اختار الشهر.');
    const dim = new Date(Date.UTC(+m.slice(0, 4), +m.slice(5, 7), 0)).getUTCDate(), d = Math.round(Number(b.days));
    if (!(d >= 1 && d <= dim)) fail_('عدد الأيام لازم يكون من 1 لـ ' + dim + '.');
    const v = numMap_(b.vals, true); if (!Object.keys(v).length) fail_('اكتب المبيعات.');
    const sh = tgdSh_(), x = rowsOf_(sh, 5).filter(r => ds_(r.v[0]).slice(0, 7) === m && Number(r.v[1]) === d)[0], rec = [m, d, JSON.stringify(v), stamp_(), u.name];
    if (x) sh.getRange(x.row, 1, 1, 5).setValues([rec]); else sh.appendRow(rec);
    return { tg: tgBoot_(u) };
  },
  'tg.dayDel': (b, u) => { admin_(u); const sh = tgdSh_(), x = rowsOf_(sh, 5).filter(r => ds_(r.v[0]).slice(0, 7) === String(b.month) && Number(r.v[1]) === Number(b.days))[0]; if (x) sh.getRange(x.row, 1, 1, 5).setValues([['', '', '', '', '']]); return { tg: tgBoot_(u) }; },
  // مسابقة أو مشروع جديد / تعديل
  'cp.save': (b, u) => {
    admin_(u); const c = b.cp || {}, kind = c.kind === 'proj' ? 'مشروع' : 'مسابقة';
    const title = String(c.title || '').trim().slice(0, 100); if (!title) fail_('اكتب الاسم.');
    const from = /^\d{4}-\d{2}-\d{2}$/.test(String(c.from)) ? c.from : '', to = /^\d{4}-\d{2}-\d{2}$/.test(String(c.to)) ? c.to : '';
    if (kind === 'مسابقة' && (!from || !to)) fail_('اختار بداية ونهاية المسابقة.'); if (from && to && to < from) fail_('تاريخ النهاية قبل البداية.');
    const items = (Array.isArray(c.items) ? c.items : []).slice(0, 300).map(it => [String(it[0] || '').slice(0, 40), String(it[1] || '').slice(0, 160)]).filter(it => it[0]);
    const sh = cpSh_(); let id = String(c.id || ''), row = 0;
    if (id) { const x = rowsOf_(sh, 12).filter(r => String(r.v[0]) === id)[0]; if (!x) fail_('مش موجود.'); row = x.row; } else id = newId_('P');
    const rec = [id, kind, title, from, to, String(c.unit || '').slice(0, 20), Math.max(0, Number(c.target) || 0), JSON.stringify(items), String(c.note || '').slice(0, 400), c.st === 'خلص' ? 'خلص' : 'شغال', stamp_(), u.name];
    if (row) sh.getRange(row, 1, 1, 12).setValues([rec]); else sh.appendRow(rec);
    return { tg: tgBoot_(u), id: id };
  },
  'cp.state': (b, u) => { admin_(u); const sh = cpSh_(), x = rowsOf_(sh, 12).filter(r => String(r.v[0]) === String(b.id))[0]; if (!x) fail_('مش موجود.'); sh.getRange(x.row, 10).setValue(b.del ? 'محذوف' : b.done ? 'خلص' : 'شغال'); return { tg: tgBoot_(u) }; },
  // تحديث المبيعات (تراكمي): الإجمالي أو لكل صنف
  'cp.up': (b, u) => {
    admin_(u); const x = rowsOf_(cpSh_(), 12).filter(r => String(r.v[0]) === String(b.id))[0]; if (!x) fail_('مش موجود.');
    const per = {}; Object.keys(b.per || {}).slice(0, 300).forEach(k => { const v = Number(b.per[k]); if (isFinite(v) && v >= 0) per[String(k).slice(0, 40)] = v; });
    const total = Object.keys(per).length ? Object.keys(per).reduce((s2, k) => s2 + per[k], 0) : Math.max(0, Number(b.total) || 0);
    cpuSh_().appendRow([String(b.id), stamp_(), u.name, total, JSON.stringify(per), String(b.note || '').slice(0, 200)]);
    return { tg: tgBoot_(u) };
  },
};

/* ======================= الطلبات ======================= */
const ROUTES = {
  'ping': () => ({ name: CFG.name, time: new Date().toISOString() }),

  'auth.start': b => {
    const u = resolveUser_(b.uid);
    return { uid: u.uid, first: bare_(u.name).split(' ')[0] || u.name, role: u.role, hasPin: !!u.pin, email: maskEmail_(u.email), pinLen: CFG.pinLen };
  },

  'auth.pin': b => {
    const u = resolveUser_(b.uid);
    checkLock_(u);
    if (!u.pin) fail_('لسه ما اخترتش PIN.');
    if (sha_(u.salt + ':' + digits_(b.pin)) !== u.pin) badTry_(u, 'الـ PIN غلط.');
    const sh = sheet_(T_USERS);
    sh.getRange(u.row, U.tries, 1, 2).setValues([[0, '']]);
    sh.getRange(u.row, U.last).setValue(now_());
    return { token: token_(u, b.remember === false ? 1 : CFG.tokenDays), user: publicUser_(u) };
  },

  'auth.sendCode': b => {
    const u = resolveUser_(b.uid);
    checkLock_(u);
    if (!u.email) fail_('مفيش إيميل متسجّل ليك. اطلب كود من مدير الصيدلية.');
    const cache = CacheService.getScriptCache();
    if (cache.get('otp_wait_' + u.uid)) fail_('الكود اتبعت من شوية. استنى دقيقة وجرّب تاني.');
    const code = rand_(6);
    cache.put('otp_' + u.uid, sha_(u.uid + ':' + code), CFG.otpMinutes * 60);
    cache.put('otp_wait_' + u.uid, '1', 60);
    MailApp.sendEmail({ to: u.email, name: CFG.name, subject: 'كود الدخول: ' + code + ' — ' + CFG.name,
      htmlBody: mailBox_('أهلاً ' + esc_(u.name), '<p>كود الدخول بتاعك:</p><p style="font-size:30px;letter-spacing:6px;font-weight:bold;color:#2C2A6E" dir="ltr">' + code +
        '</p><p>صالح ' + CFG.otpMinutes + ' دقايق. لو ما طلبتش الكود ده، تجاهل الرسالة.</p>') });
    return { sent: true, email: maskEmail_(u.email) };
  },

  // الكود: إما اللي اتبعت على الإيميل، أو الكود المؤقت من المدير
  'auth.verifyCode': b => {
    const u = resolveUser_(b.uid);
    checkLock_(u);
    const code = digits_(b.code);
    const cache = CacheService.getScriptCache(), h = cache.get('otp_' + u.uid);
    let ok = !!(h && h === sha_(u.uid + ':' + code));
    if (!ok && u.temp && u.tempExp && u.tempExp > now_() && sha_(u.uid + ':temp:' + code) === u.temp) ok = true;
    if (!ok) badTry_(u, 'الكود غلط أو انتهت صلاحيته.');
    cache.remove('otp_' + u.uid);
    sheet_(T_USERS).getRange(u.row, U.tries, 1, 2).setValues([[0, '']]);
    return { ticket: ticket_(u) };
  },

  'auth.setPin': b => {
    const u = resolveUser_(b.uid);
    const t = verifySig_(b.ticket);
    if (!t || t.t !== 'pin' || t.u !== u.uid || t.v !== u.ver) fail_('الجلسة انتهت. اطلب كود جديد.');
    const pin = pinOk_(b.pin), salt = Utilities.getUuid(), sh = sheet_(T_USERS);
    sh.getRange(u.row, U.pin, 1, 2).setValues([[sha_(salt + ':' + pin), salt]]);
    sh.getRange(u.row, U.tries, 1, 3).setValues([[0, '', u.ver + 1]]);
    sh.getRange(u.row, U.temp, 1, 2).setValues([['', '']]);
    sh.getRange(u.row, U.last).setValue(now_());
    u.ver += 1;
    return { token: token_(u, b.remember === false ? 1 : CFG.tokenDays), user: publicUser_(u) };
  },

  // كل اللي التطبيق محتاجه مرة واحدة
  'boot': (b, u) => {
    const today = bizDate_(), monthStart = addDays_(today.slice(0, 7) + '-01', -1).slice(0, 7) + '-01';
    const users = usersAll_().filter(x => x.state === 'نشط').map(x => {
      const o = { uid: x.uid, name: x.name, role: x.role, shift: x.shift };
      if (x.role === 'worker') o.notify = !!x.topic;
      if (u.role !== 'worker') { o.phone = x.phone; o.lang = x.lang; if (x.role === 'worker') o.topic = x.topic; }
      return o;
    });
    let tasks = tasksAll_(), log = logSince_(monthStart);
    if (u.role === 'worker') { tasks = tasks.filter(t => t.cat === 'worker'); const ids = {}; tasks.forEach(t => { ids[t.id] = 1; }); log = log.filter(l => ids[l.task]); }
    if (u.role !== 'admin') log.forEach(l => { l.photo = l.photo ? '1' : ''; });
    return { me: publicUser_(u), today: today, now: new Date().toISOString(), dayStartHour: CFG.dayStartHour, appName: CFG.name,
      reasons: REASONS, shifts: shiftsAll_(), tasks: tasks, users: users, roster: roster_(addDays_(today, -35), addDays_(today, 21)), log: log,
      refill: u.role === 'worker' ? null : refillBoot_(), field: fieldBoot_(u), layout: layoutGet_(), ops: opsBoot_(u), tg: tgBoot_(u), myTopic: u.role === 'worker' ? (u.topic || ensureTopic_(u)) : '', exec: execUrl_(), lockMin: autoCfg_().lockMin };
  },

  'task.done': (b, u) => {
    const task = tasksAll_().filter(t => t.id === String(b.taskId))[0];
    if (!task || !task.active) fail_('المهمة دي مش موجودة أو متوقفة.');
    if (u.role === 'worker' && task.cat !== 'worker') fail_('المهمة دي مش من مهامك.');
    const period = String(b.period || ''), shift = String(b.shift || '-');
    validPeriod_(task, period);
    const key = task.id + '|' + period + '|' + shift;
    const ex = logSince_(period === 'once' ? '0' : period).filter(l => l.key === key)[0];
    if (ex) fail_('المهمة دي اتسجّلت بالفعل بواسطة ' + ex.name + '.');
    let photo = '';
    if (b.photo) {
      const bytes = Utilities.base64Decode(String(b.photo).replace(/^data:[^,]+,/, ''));
      if (bytes.length > CFG.maxPhotoMB * 1e6) fail_('الصورة كبيرة. الحد ' + CFG.maxPhotoMB + ' MB.');
      const f = photosFolder_(fmt_(now_(), 'yyyy-MM')).createFile(Utilities.newBlob(bytes, 'image/jpeg', task.id + '_' + period + '_' + shift + '_' + u.uid + '.jpg'));
      photo = f.getUrl();
    } else if (task.photo === 'required') fail_('المهمة دي محتاجة صورة.');
    if (task.ask && !String(b.answer || '').trim()) fail_('اكتب ' + task.ask + '.');
    const checks = Array.isArray(b.checks) ? b.checks.filter(c => task.checks.indexOf(c) > -1) : [];
    const at = now_();
    sheet_(T_LOG).appendRow([key, task.id, task.title, period, shift, u.uid, u.name, at, String(b.note || '').slice(0, 500), String(b.answer || '').slice(0, 100), checks.join(' | '), photo, 'تمت']);
    return { entry: { key: key, task: task.id, period: period, shift: shift, uid: u.uid, name: u.name, at: at.toISOString(), note: String(b.note || ''), answer: String(b.answer || ''),
      checks: checks.join(' | '), photo: photo ? (u.role === 'admin' ? photo : '1') : '' } };
  },

  // التراجع: صاحب التسجيل خلال 12 ساعة، أو المدير في أي وقت. السطر بيفضل في السجل بحالة «ملغية».
  'task.undo': (b, u) => {
    const sh = sheet_(T_LOG), last = sh.getLastRow();
    if (last < 2) fail_('مش موجودة.');
    const v = sh.getRange(2, 1, last - 1, LOG_COLS.length).getValues();
    for (let i = v.length - 1; i >= 0; i--) {
      if (String(v[i][0]) !== String(b.key) || String(v[i][12]) === 'ملغية') continue;
      const at = asDate_(v[i][7]);
      if (u.role !== 'admin' && (String(v[i][5]) !== u.uid || !at || Date.now() - at.getTime() > 12 * 36e5)) fail_('مش مسموح تلغي التسجيل ده.');
      sh.getRange(i + 2, 13).setValue('ملغية');
      sh.getRange(i + 2, 9).setValue(String(v[i][8] || '') + ' [ألغاها ' + u.name + ' ' + fmt_(now_(), 'yyyy-MM-dd HH:mm') + ']');
      return { undone: b.key };
    }
    fail_('التسجيل ده مش موجود.');
  },

  // الشيفت: الصيدلي يسجّل شيفته النهارده/بكره، والمدير يسجّل لأي حد وأي يوم
  'roster.set': (b, u) => {
    const list = Array.isArray(b.items) ? b.items : [{ date: b.date, uid: b.uid, shift: b.shift }];
    if (u.role !== 'admin') {
      staff_(u);
      const today = bizDate_();
      list.forEach(x => { if (String(x.uid) !== u.uid || (x.date !== today && x.date !== addDays_(today, 1))) fail_('تقدر تسجّل شيفتك إنت بس، للنهارده أو بكره.'); });
    }
    const shifts = {}; shiftsAll_().forEach(s => { shifts[s.id] = s; });
    const names = {}; usersAll_().forEach(x => { names[x.uid] = x.name; });
    const sh = sheet_(T_ROSTER), last = sh.getLastRow();
    const v = last > 1 ? sh.getRange(2, 1, last - 1, 2).getValues() : [];
    const index = {}; v.forEach((r, i) => { index[ds_(r[0]) + '|' + String(r[1]).trim()] = i + 2; });
    const del = [];
    list.forEach(x => {
      const date = String(x.date || ''), uid = String(x.uid || ''), s = String(x.shift || '');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !names[uid]) fail_('بيانات الجدول مش صحيحة.');
      if (s && !shifts[s]) fail_('الشيفت مش موجود.');
      const row = index[date + '|' + uid];
      if (!s) { if (row) del.push(row); return; }
      const rec = [date, uid, names[uid], s, u.name];
      if (row) sh.getRange(row, 1, 1, 5).setValues([rec]);
      else { sh.appendRow(rec); index[date + '|' + uid] = sh.getLastRow(); }
    });
    del.sort((a, b2) => b2 - a).forEach(r => sh.deleteRow(r));
    const today = bizDate_();
    return { roster: roster_(addDays_(today, -35), addDays_(today, 21)) };
  },

  'tpl.save': (b, u) => {
    admin_(u);
    const t = b.task || {};
    const title = String(t.title || '').trim();
    if (title.length < 3) fail_('اكتب اسم المهمة.');
    if (!FREQ[t.freq]) fail_('اختار التكرار.');
    if (t.cat !== 'pharmacist' && t.cat !== 'worker') fail_('اختار الفئة.');
    if (t.freq === 'weekly' && !/^[0-6]$/.test(String(t.day))) fail_('اختار يوم الأسبوع.');
    if (t.freq === 'once' && !/^\d{4}-\d{2}-\d{2}$/.test(String(t.day))) fail_('اختار تاريخ التسليم.');
    const assign = String(t.assign || 'all');
    if (!/^(all|shift-all|shifts:[\w,]+|user:\d+)$/.test(assign)) fail_('اختار المسؤول.');
    const sh = sheet_(T_TASKS), all = tasksAll_();
    let id = String(t.id || ''), row = 0;
    if (id) { const v = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues(); v.forEach((r, i) => { if (String(r[0]).trim() === id) row = i + 2; }); if (!row) fail_('المهمة مش موجودة.'); }
    else {
      const p = t.freq === 'monthly' ? 'M' : t.cat === 'worker' ? 'W' : t.freq === 'once' ? 'X' : 'D';
      let n = 1; while (all.some(x => x.id === p + n)) n++; id = p + n;
    }
    const checks = (Array.isArray(t.checks) ? t.checks : String(t.checks || '').split(/\n|\|/)).map(s => String(s).trim()).filter(Boolean).join(' | ');
    const rec = [id, title, String(t.details || '').trim(), t.freq, t.freq === 'weekly' || t.freq === 'once' ? String(t.day) : '', t.freq === 'monthly' ? Math.min(28, Math.max(1, Number(t.due) || 1)) : '',
      t.cat, assign, checks, ['none', 'optional', 'required'].indexOf(t.photo) > -1 ? t.photo : 'none', String(t.ask || '').trim(), String(t.kind || ''), t.active === false ? 'لا' : 'نعم',
      row ? sh.getRange(row, 14).getValue() : all.length + 1, row ? sh.getRange(row, 15).getValue() : u.name, row ? sh.getRange(row, 16).getValue() : now_(), trJson_(t.tr)];
    if (row) sh.getRange(row, 1, 1, TASK_COLS.length).setValues([rec]); else sh.appendRow(rec);
    return { tasks: tasksAll_() };
  },

  'tpl.delete': (b, u) => {
    admin_(u);
    const sh = sheet_(T_TASKS), last = sh.getLastRow();
    for (let i = last; i >= 2; i--) if (String(sh.getRange(i, 1).getValue()).trim() === String(b.id)) { sh.deleteRow(i); return { tasks: tasksAll_() }; }
    fail_('المهمة مش موجودة.');
  },

  'shift.save': (b, u) => {
    admin_(u);
    const list = Array.isArray(b.shifts) ? b.shifts : [];
    if (!list.length) fail_('لازم شيفت واحد على الأقل.');
    const seen = {};
    const rows = list.map((s, i) => {
      const id = String(s.id || '').trim() || ('s' + Date.now().toString(36) + i);
      if (!/^[\w-]{1,20}$/.test(id) || seen[id]) fail_('كود شيفت مكرر أو غلط.');
      seen[id] = 1;
      const name = String(s.name || '').trim();
      if (!name) fail_('اكتب اسم كل شيفت.');
      const hrs = Math.min(24, Math.max(1, Number(s.hours) || 8.5));
      return [id, name, String(s.start || '').trim(), i + 1, s.active === false ? 'لا' : 'نعم', s.cat === 'worker' ? 'worker' : 'pharmacist', hrs];
    });
    const sh = sheet_(T_SHIFTS);
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, SHIFT_COLS.length).clearContent();
    sh.getRange(2, 1, rows.length, SHIFT_COLS.length).setValues(rows);
    return { shifts: shiftsAll_() };
  },

  'users.list': (b, u) => { admin_(u); return { users: usersAll_() }; },

  'users.save': (b, u) => {
    admin_(u);
    const x = b.user || {}, uid = digits_(x.uid), name = String(x.name || '').trim(), email = String(x.email || '').trim().toLowerCase();
    const phone = x.phone ? phoneLocal_(x.phone) : '';
    if (!uid || uid.length > 10) fail_('اكتب الرقم الوظيفي (أرقام بس).');
    if (name.length < 2) fail_('اكتب الاسم.');
    if (!ROLES[x.role]) fail_('اختار الدور.');
    if (phone && !/^05\d{8}$/.test(phone)) fail_('رقم الجوال لازم يكون سعودي (05xxxxxxxx).');
    if (email && !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) fail_('الإيميل مش صحيح.');
    const sh = sheet_(T_USERS);
    const oldUid = digits_(x.oldUid || '');
    let row = findUser_(oldUid || uid);
    if (x.isNew) { if (findUser_(uid)) fail_('الرقم الوظيفي ده متسجّل بالفعل.'); row = appendUser_({ uid: uid, role: x.role, name: name, phone: phone, email: email, shift: x.shift || '' }); }
    else {
      if (!row) fail_('المستخدم مش موجود.');
      if (uid !== (oldUid || uid) && findUser_(uid)) fail_('الرقم الوظيفي ده متسجّل لحد تاني.');
      if ((oldUid || uid) === u.uid && x.role !== 'admin') fail_('ما ينفعش تشيل صلاحية المدير من نفسك.');
      sh.getRange(row, 1, 1, 7).setValues([[uid, x.role, name, phone, email, sh.getRange(row, U.state).getValue() || 'نشط', x.shift || '']]);
      if (x.role === 'worker' && !String(sh.getRange(row, U.topic).getValue() || '')) sh.getRange(row, U.topic).setValue(newTopic_());
    }
    return { users: usersAll_() };
  },

  'users.state': (b, u) => {
    admin_(u);
    const row = findUser_(digits_(b.uid));
    if (!row || digits_(b.uid) === u.uid) fail_('مش مسموح.');
    sheet_(T_USERS).getRange(row, U.state).setValue(b.state === 'موقوف' ? 'موقوف' : 'نشط');
    const m = awayMap_(); if (m[digits_(b.uid)]) { delete m[digits_(b.uid)]; awaySet_(m); }
    return { users: usersAll_() };
  },
  // 1.5: خارج الفريق مؤقتاً (away=true) أو رجوع للفريق (away=false)
  'users.away': (b, u) => {
    admin_(u);
    const uid = digits_(b.uid), row = findUser_(uid);
    if (!row || uid === u.uid) fail_('مش مسموح.');
    const m = awayMap_();
    if (b.away) {
      const until = String(b.until || '').trim();
      if (until && (!/^\d{4}-\d{2}-\d{2}$/.test(until) || until <= bizDate_())) fail_('تاريخ الرجوع لازم يكون بعد النهارده.');
      m[uid] = { reason: String(b.reason || '').trim().slice(0, 120), until: until, from: bizDate_(), by: u.name };
      sheet_(T_USERS).getRange(row, U.state).setValue(ST_AWAY);
    } else {
      delete m[uid];
      sheet_(T_USERS).getRange(row, U.state).setValue('نشط');
    }
    awaySet_(m);
    return { users: usersAll_() };
  },

  'users.resetPin': (b, u) => {
    admin_(u);
    const row = findUser_(digits_(b.uid));
    if (!row) fail_('المستخدم مش موجود.');
    const x = readUser_(row);
    sheet_(T_USERS).getRange(row, U.pin, 1, 5).setValues([['', '', 0, '', x.ver + 1]]);
    return { users: usersAll_() };
  },

  // كود مؤقت (6 أرقام، 24 ساعة) للي معندوش إيميل: المدير يبعته على الواتساب، والشخص يدخل بيه ويختار PIN
  'users.tempCode': (b, u) => {
    admin_(u);
    const row = findUser_(digits_(b.uid));
    if (!row) fail_('المستخدم مش موجود.');
    const x = readUser_(row), code = rand_(6);
    sheet_(T_USERS).getRange(row, U.temp, 1, 2).setValues([[sha_(x.uid + ':temp:' + code), new Date(Date.now() + CFG.tempHours * 36e5)]]);
    sheet_(T_USERS).getRange(row, U.tries, 1, 2).setValues([[0, '']]);
    const msg = 'أهلاً ' + x.name + '،\nحسابك في منصة ' + CFG.name + ' جاهز.\nرقم الدخول: ' + x.uid + '\nالكود المؤقت: ' + code +
      '\n(صالح ' + CFG.tempHours + ' ساعة) — ادخل بالرقم، اختار «عندي كود من المدير»، واكتب الكود، وبعدين اختار PIN من ' + CFG.pinLen + ' أرقام.' +
      (CFG.appUrl ? '\nرابط المنصة: ' + CFG.appUrl : '') + '\n— ' + CFG.managerName;
    return { code: code, hours: CFG.tempHours, msg: msg, wa: x.phone ? waLink_(x.phone, msg) : '' };
  },

  'users.delete': (b, u) => {
    admin_(u);
    const uid = digits_(b.uid), row = findUser_(uid);
    if (!row || uid === u.uid) fail_('مش مسموح.');
    sheet_(T_USERS).deleteRow(row);
    return { users: usersAll_() };
  },


  // ---- الاستدعاء ----
  // الصيدلي يضغط على اسم العامل: بيتسجّل الاستدعاء، والتطبيق بيبعت الإشعار لـ ntfy مباشرة (ولو فشل، call.push بيبعته من هنا)
  'call.send': (b, u) => sendCall_(u, b.to, String(b.reason || 'counter'), b.note, b.id, b.k, b.at),
  'call.push': (b, u) => {
    staff_(u);
    const c = callsSince_(Date.now() - 10 * 6e4).filter(x => x.id === String(b.id) && x.fromUid === u.uid)[0];
    if (!c) fail_('الاستدعاء ده قديم. ابعت واحد جديد.');
    const key = Object.keys(REASONS).filter(k => REASONS[k][0] === c.reason)[0];
    c.reasonKey = key;
    return pushServer_(pushPayload_(c, topicFor_(c.to).topic));
  },
  // زرار «جاي ✓» في إشعار ntfy (من غير دخول — بالمفتاح السري للاستدعاء)
  'call.ack': b => { const c = ackCall_(b.id, c => { if (!b.k || c.k !== String(b.k)) fail_('مش مسموح.'); }, b.k); return { call: c.early ? c : pubCall_(c) }; },
  // «جاي ✓» من جوه المنصة
  'call.ackMe': (b, u) => { const c = ackCall_(b.id, c => { if (c.to !== u.uid && u.role !== 'admin') fail_('الاستدعاء ده مش ليك.'); }); return { call: pubCall_(c) }; },
  // آخر الاستدعاءات: العامل يشوف اللي جاله، الصيدلي اللي بعته، والمدير الكل (آخر 24 ساعة)
  'calls': (b, u) => {
    const list = callsSince_(Date.now() - 864e5).filter(c => u.role === 'admin' || (u.role === 'worker' ? c.to === u.uid : c.fromUid === u.uid));
    return { calls: list.map(pubCall_).reverse() };
  },
  // ربط إشعارات العامل: المدير لأي عامل، والعامل لنفسه
  'call.topic': (b, u) => {
    const uid = u.role === 'admin' ? digits_(b.uid || u.uid) : u.uid;
    if (u.role === 'admin' && b.reset) { const row = findUser_(uid); if (row) sheet_(T_USERS).getRange(row, U.topic).setValue(newTopic_()); }
    return topicFor_(uid);
  },
  // إشعار تجربة
  'call.test': (b, u) => {
    const uid = u.role === 'admin' ? digits_(b.uid || u.uid) : u.uid, t = topicFor_(uid);
    return { push: { topic: t.topic, title: '✅ تجربة — ' + CFG.name, message: 'لو الإشعار ده وصلك، الاستدعاء شغّال.\nIf you see this, calls work.', priority: 5, tags: ['white_check_mark'] } };
  },
  'call.testServer': (b, u) => {
    const uid = u.role === 'admin' ? digits_(b.uid || u.uid) : u.uid, t = topicFor_(uid);
    return pushServer_({ topic: t.topic, title: '✅ تجربة — ' + CFG.name, message: 'لو الإشعار ده وصلك، الاستدعاء شغّال.\nIf you see this, calls work.', priority: 5, tags: ['white_check_mark'] });
  },

  'me.pin': (b, u) => {
    if (sha_(u.salt + ':' + digits_(b.old)) !== u.pin) badTry_(u, 'الـ PIN الحالي غلط.');
    const pin = pinOk_(b.pin), salt = Utilities.getUuid(), sh = sheet_(T_USERS);
    sh.getRange(u.row, U.pin, 1, 2).setValues([[sha_(salt + ':' + pin), salt]]);
    sh.getRange(u.row, U.tries, 1, 3).setValues([[0, '', u.ver + 1]]);
    u.ver += 1;
    return { token: token_(u, CFG.tokenDays) };
  },
};
Object.assign(ROUTES, REFILL_ROUTES, WS_ROUTES);
Object.assign(ROUTES, FIELD_ROUTES, OPS_ROUTES, TG_ROUTES);
const READ_ONLY = { 'ping': 1, 'boot': 1, 'calls': 1, 'auth.start': 1, 'rf.month': 1, 'rf.file': 1, 'rf.find': 1, 'fm.state': 1, 'ops.state': 1, 'tg.state': 1, 'ws.state': 1, 'ws.data': 1, 'ws.file': 1 };
/* ======================= 1.4: التشغيل التلقائي (ملخص آخر اليوم + نسخة احتياطية أسبوعية) ======================= */
// لازم تشغّل setupAuto مرة واحدة من المحرر (Run) علشان جوجل يطلب الموافقة على المؤقّت. بعد كده كله لوحده.
const AUTO_DEF = { lockMin: 10, eodOn: true, eodHour: 22, bkOn: true, bkDay: 5, bkHour: 3, bkKeep: 8 };   // bkDay: 5 = الجمعة
function autoCfg_() { const o = jsonOr_(props_().getProperty('AUTO_CFG'), {}); return Object.assign({}, AUTO_DEF, o || {}); }
function autoState_() {
  const p = props_(), c = autoCfg_();
  return Object.assign(c, { installed: p.getProperty('AUTO_ON') === '1', lastTick: p.getProperty('AUTO_TICK') || '', lastEod: p.getProperty('EOD_SENT') || '',
    lastBk: p.getProperty('BK_LAST') || '', bkUrl: p.getProperty('BK_FOLDER') ? 'https://drive.google.com/drive/folders/' + p.getProperty('BK_FOLDER') : '' });
}
function setupAuto() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'autoTick').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('autoTick').timeBased().everyHours(1).create();
  props_().setProperty('AUTO_ON', '1');
  DriveApp.getRootFolder();   // علشان الموافقة تشمل Drive (النسخ الاحتياطية)
  Logger.log('التشغيل التلقائي اشتغل ✓ — الملخص الساعة ' + autoCfg_().eodHour + ' والنسخة الاحتياطية كل جمعة.');
}
function autoTick() {
  const p = props_(), c = autoCfg_(), now = new Date(), hr = Number(fmt_(now, 'H')), dow = Number(fmt_(now, 'u')) % 7, day = bizDate_();
  p.setProperty('AUTO_TICK', fmt_(now, 'yyyy-MM-dd HH:mm'));
  try { awayBack_(); } catch (e) { console.error(e); }
  if (hr === 10 && p.getProperty('OE_REM') !== day) { try { oeRemind_(); p.setProperty('OE_REM', day); } catch (e) { console.error(e); } }
  if (c.eodOn && hr === Number(c.eodHour) && p.getProperty('EOD_SENT') !== day) { try { eodSend_(); p.setProperty('EOD_SENT', day); } catch (e) { console.error(e); } }
  const wk = fmt_(now, 'yyyy') + '-' + fmt_(now, 'w');
  if (c.bkOn && dow === Number(c.bkDay) && hr === Number(c.bkHour) && p.getProperty('BK_WEEK') !== wk) { try { backupNow_(); p.setProperty('BK_WEEK', wk); } catch (e) { console.error(e); } }
}
function eodText_() {
  const day = bizDate_(), m = day.slice(0, 7), lines = [];
  const ops = opsBoot_({ role: 'admin', uid: '' }), shOpen = ops.lines.filter(l => l.st === 'مفتوح' && l.kind !== 'عميل'), cuOpen = ops.custs.filter(c => c.st === 'مستني'), stOpen = ops.stock.filter(s => s.st === 'مفتوح' || !s.st);
  lines.push('🛒 نواقص مش متطلبة: ' + shOpen.length + (cuOpen.length ? ' · باقي عملاء مستنيين: ' + cuOpen.length : '') + (stOpen.length ? ' · أرصدة غلط: ' + stOpen.length : ''));
  try { const oe = (ops.oes || []).filter(o => o.st === 'مفتوح'); if (oe.length) { const late = oe.filter(o => o.due < day).length, soon = oe.filter(o => o.due >= day && o.due <= addDays_(day, 2)).length;
    lines.push('🚚 أخطاء طلبيات لسه ما اترفعتش على DRS: ' + oe.length + (late ? ' · فات ميعادها: ' + late : '') + (soon ? ' · ميعادها خلال يومين: ' + soon : '')); } } catch (e) { console.error(e); }
  try {   // الريفل
    const d = rfMonthData_(m), resp = {}; rfResp_().forEach(r => { resp[r.id] = r; });
    const last = {}; d.acts.filter(a => a.state === 'ok').forEach(a => { if (!last[a.rx] || last[a.rx].at < a.at) last[a.rx] = a; });
    const out = {}; d.moves.forEach(x => { if (x.date.slice(0, 7) !== m) out[x.rx] = 1; });
    const all = d.rx.concat(d.rxIn).filter(r => !out[r.id]), closed = all.filter(r => last[r.id] && resp[last[r.id].resp] && resp[last[r.id].resp].closes);
    const dueToday = all.filter(r => r.due === day && !closed.some(c => c.id === r.id)).length, late = all.filter(r => r.due < day && !closed.some(c => c.id === r.id)).length;
    if (all.length) lines.push('💊 الريفل: اتقفل ' + closed.length + ' من ' + all.length + ' (' + Math.round(closed.length / all.length * 100) + '%)' + (dueToday ? ' · النهارده لسه ' + dueToday : '') + (late ? ' · متأخر ' + late : ''));
  } catch (e) { /* مفيش ملف للشهر */ }
  try {   // التحقيقات
    const tg = tgBoot_({ role: 'admin', uid: '' }), r = (tg.months || []).filter(x => x.month === m)[0];
    if (r && r.targets && Number(r.targets.total) && r.days.length) {
      const lastD = r.days.slice().sort((a, b) => b.d - a.d)[0], T = Number(r.targets.total), D = Number(fmt_(new Date(Number(m.slice(0, 4)), Number(m.slice(5)), 0), 'd')) || 30, A = tgAmt_('total', lastD.vals, T, lastD.d, D);
      const fc = A / lastD.d * D / T;
      lines.push('🎯 Total sales: ' + Math.round(A).toLocaleString('en-US') + ' من ' + T.toLocaleString('en-US') + ' (' + Math.round(A / T * 100) + '%) · المفروض ' + Math.round(lastD.d / D * 100) + '% · المتوقع آخر الشهر ' + Math.round(fc * 100) + '%');
    } else lines.push('🎯 التحقيقات: لسه مفيش تحديث للشهر ده');
  } catch (e) { console.error(e); }
  const done = rows_(T_LOG, 8).filter(v => { const t = asDate_(v[7]); return t && fmt_(new Date(t.getTime() - CFG.dayStartHour * 36e5), 'yyyy-MM-dd') === day; }).length;
  lines.push('✅ مهام اتسجلت النهارده: ' + done);
  return { title: 'ملخص ' + CFG.name + ' — ' + fmt_(new Date(day + 'T12:00:00'), 'd/M'), body: lines.join('\n') };
}
function eodSend_() {
  const t = eodText_(), admins = usersAll_().filter(x => x.role === 'admin' && x.state === 'نشط');
  const reqs = admins.map(a => ({ url: CFG.ntfyServer + '/', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ topic: a.topic || ensureTopic_(resolveUser_(a.uid)), title: t.title, message: t.body, tags: ['bar_chart'], priority: 3, click: CFG.appUrl || undefined }) }));
  if (reqs.length) UrlFetchApp.fetchAll(reqs);
  return t;
}
function oeRemind_() {   // 1.5: تنبيه للمدير قبل آخر ميعاد لرفع خطأ الطلبية على DRS بيومين (أو لو الميعاد عدّى)
  const day = bizDate_(), list = oeList_().filter(o => o.st === 'مفتوح' && o.due <= addDays_(day, 2));
  if (!list.length) return;
  const body = list.map(o => (o.due < day ? '⛔ ' : '⏳ ') + 'طلبية ' + o.order + ' · آخر ميعاد ' + o.due + ' · ' + o.items.length + ' صنف').join('\n');
  const admins = usersAll_().filter(x => x.role === 'admin' && x.state === 'نشط');
  const reqs = admins.map(a => ({ url: CFG.ntfyServer + '/', method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ topic: a.topic || ensureTopic_(resolveUser_(a.uid)), title: 'أخطاء طلبيات لازم تترفع على DRS', message: body, tags: ['truck'], priority: 4, click: CFG.appUrl || undefined }) }));
  if (reqs.length) UrlFetchApp.fetchAll(reqs);
}
function backupNow_() {
  const p = props_(), c = autoCfg_();
  let folder = null; const fid = p.getProperty('BK_FOLDER');
  if (fid) try { folder = DriveApp.getFolderById(fid); if (folder.isTrashed()) folder = null; } catch (e) { folder = null; }
  if (!folder) { folder = DriveApp.createFolder('نسخ احتياطية — ' + CFG.name); p.setProperty('BK_FOLDER', folder.getId()); }
  const name = CFG.name + ' — نسخة ' + fmt_(new Date(), 'yyyy-MM-dd HH:mm');
  DriveApp.getFileById(ss_().getId()).makeCopy(name, folder);
  const files = []; const it = folder.getFiles(); while (it.hasNext()) files.push(it.next());
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(Math.max(1, Number(c.bkKeep) || 8)).forEach(f => f.setTrashed(true));
  p.setProperty('BK_LAST', fmt_(new Date(), 'yyyy-MM-dd HH:mm'));
  return { name: name, count: Math.min(files.length, Number(c.bkKeep) || 8) };
}
const AUTO_ROUTES = {
  'auto.state': (b, u) => { admin_(u); const x = resolveUser_(u.uid); return { auto: autoState_(), myTopic: x.topic || ensureTopic_(x), ntfy: CFG.ntfyServer }; },
  'auto.cfg': (b, u) => {
    admin_(u); const c = autoCfg_(), n = (v, lo, hi, d) => { v = Number(v); return isFinite(v) && v >= lo && v <= hi ? Math.round(v) : d; };
    if (b.lockMin != null) c.lockMin = [0, 5, 10, 15, 30].indexOf(Number(b.lockMin)) > -1 ? Number(b.lockMin) : c.lockMin;
    if (b.eodOn != null) c.eodOn = !!b.eodOn; if (b.eodHour != null) c.eodHour = n(b.eodHour, 0, 23, c.eodHour);
    if (b.bkOn != null) c.bkOn = !!b.bkOn; if (b.bkKeep != null) c.bkKeep = n(b.bkKeep, 2, 30, c.bkKeep);
    props_().setProperty('AUTO_CFG', JSON.stringify(c)); return { auto: autoState_() };
  },
  'auto.eodTest': (b, u) => { admin_(u); const t = eodSend_(); return { sent: t }; },
  'auto.backup': (b, u) => { admin_(u); const r = backupNow_(); return { backup: r, auto: autoState_() }; },
  // القفل التلقائي: التأكد من الـ PIN من غير ما تخرج
  'auth.recheck': (b, u) => {
    const x = resolveUser_(u.uid); checkLock_(x);
    if (sha_(x.salt + ':' + digits_(b.pin)) !== x.pin) badTry_(x, 'الـ PIN غلط.');
    sheet_(T_USERS).getRange(x.row, U.tries, 1, 2).setValues([[0, '']]); return { okPin: true };
  },
};
Object.assign(ROUTES, AUTO_ROUTES);

const PUBLIC = { 'ping': 1, 'auth.start': 1, 'auth.pin': 1, 'auth.sendCode': 1, 'auth.verifyCode': 1, 'auth.setPin': 1, 'call.ack': 1 };

function doGet() { return out_({ ok: true, name: CFG.name }); }
function doPost(e) {
  let body = {};
  try { body = JSON.parse((e && e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false, error: 'طلب غير مفهوم.' }); }
  const fn = ROUTES[body.action];
  if (!fn) return out_({ ok: false, error: 'طلب غير معروف.' });
  const lock = LockService.getScriptLock();
  const readOnly = READ_ONLY[body.action];   // القراية مش محتاجة تستنى القفل (العمال بيسألوا عن الاستدعاءات كل شوية)
  try {
    if (!readOnly) lock.waitLock(20000);
    const user = PUBLIC[body.action] ? null : auth_(body.token);
    // 1.4: الطلبات اللي اتحفظت على الموبايل وقت ما النت قطع بتيجي بكود ثابت — لو وصل قبل كده ما نكررهوش
    const cid = body.cid && /^[A-Za-z0-9_-]{6,40}$/.test(String(body.cid)) ? 'cid_' + body.cid : '', cache = cid ? CacheService.getScriptCache() : null;
    if (cid && cache.get(cid)) return out_({ ok: true, dup: true });
    const res = out_(Object.assign({ ok: true }, fn(body, user)));
    if (cid) cache.put(cid, '1', 21600);
    return res;
  } catch (err) {
    if (err instanceof ApiError) return out_({ ok: false, error: err.message });
    console.error(err);
    return out_({ ok: false, error: 'حصل خطأ في السيرفر. جرّب تاني بعد شوية.' });
  } finally { if (!readOnly) { try { lock.releaseLock(); } catch (e2) { /* ignore */ } } }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
