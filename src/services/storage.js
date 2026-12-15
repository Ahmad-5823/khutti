/**
 * طبقة حفظ البيانات (Storage Service)
 * -----------------------------------
 * كل التطبيق يتعامل مع هذا الملف فقط، ولا يلمس localStorage مباشرة.
 * الواجهة غير متزامنة (async) عمداً، حتى يمكن استبدال المحوّل لاحقاً
 * بمحوّل سحابي (مثل Supabase) دون تغيير أي سطر في بقية التطبيق.
 *
 * لإضافة محوّل جديد: أنشئ كائناً فيه الدوال الثلاث load / save / clear
 * ثم استدعِ setStorageAdapter(adapter) في main.jsx قبل تشغيل التطبيق. مثال لمحوّل Supabase:
 *
 *   const supabaseAdapter = {
 *     name: 'supabase',
 *     async load() {
 *       const { data } = await supabase.from('plans').select('state').eq('user_id', uid).single();
 *       return data ? data.state : null;
 *     },
 *     async save(state) {
 *       await supabase.from('plans').upsert({ user_id: uid, state, updated_at: new Date().toISOString() });
 *     },
 *     async clear() {
 *       await supabase.from('plans').delete().eq('user_id', uid);
 *     },
 *   };
 */

export const STORAGE_KEY = 'khutti:state:v1';
export const SCHEMA_VERSION = 1;
const BACKUP_APP_ID = 'khutti';

const localStorageAdapter = {
  name: 'localStorage',
  async load() {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  },
  async save(state) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  },
  async clear() {
    window.localStorage.removeItem(STORAGE_KEY);
  },
};

let adapter = localStorageAdapter;

export function setStorageAdapter(nextAdapter) {
  adapter = nextAdapter;
}

export function getStorageAdapterName() {
  return adapter.name;
}

export async function loadState() {
  try {
    return await adapter.load();
  } catch (error) {
    console.error('[storage] فشل تحميل البيانات', error);
    return null;
  }
}

export async function saveState(state) {
  try {
    await adapter.save(state);
    return true;
  } catch (error) {
    console.error('[storage] فشل حفظ البيانات', error);
    return false;
  }
}

export async function clearState() {
  try {
    await adapter.clear();
  } catch (error) {
    console.error('[storage] فشل مسح البيانات', error);
  }
}

// طلب تخزين دائم من المتصفح (يقلل احتمال مسح البيانات تلقائياً)
export async function requestPersistentStorage() {
  try {
    if (navigator.storage && navigator.storage.persist) {
      const already = await navigator.storage.persisted();
      if (!already) await navigator.storage.persist();
    }
  } catch (error) {
    // المتصفح لا يدعم الميزة — لا مشكلة
  }
}

export function storageSizeKB() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY) || '';
    return Math.round((new Blob([raw]).size / 1024) * 10) / 10;
  } catch (error) {
    return 0;
  }
}

/* ---------------- النسخ الاحتياطي ---------------- */

export function createBackup(state) {
  return JSON.stringify(
    {
      app: BACKUP_APP_ID,
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function backupFileName(dateKey) {
  return `khutti-backup-${dateKey}.json`;
}

/**
 * يقرأ ملف النسخة الاحتياطية ويعيد كائن الحالة (قبل التطبيع)
 * يرمي خطأً برسالة عربية واضحة إذا كان الملف غير صالح
 */
export function parseBackup(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new Error('الملف ليس بصيغة JSON صالحة.');
  }
  const data = parsed && parsed.app === BACKUP_APP_ID ? parsed.data : parsed;
  if (!data || typeof data !== 'object' || !Array.isArray(data.tasks)) {
    throw new Error('هذا الملف لا يبدو نسخة احتياطية من خطّتي.');
  }
  if (parsed.schemaVersion && parsed.schemaVersion > SCHEMA_VERSION) {
    throw new Error('النسخة الاحتياطية من إصدار أحدث من التطبيق. حدّث التطبيق أولاً.');
  }
  return data;
}
