import React, { useState } from 'react';
import type { DatabaseTable } from '../types/database';
import type { Language } from '../i18n/translations';

export const PREVIOUS_TABLES_KEY = 'jadoo-studio-tables-previous-v1';

type Props = {
  tables: DatabaseTable[];
  lang: Language;
  onRestore: (tables: DatabaseTable[]) => void;
};

const labels = {
  ku: {
    title: 'کۆپی و گەڕاندنەوەی خشتەکان',
    note: 'کۆپی JSON دابەزێنە و لە ئامێرێکی تر بیگەڕێنەوە. کۆپییەکان بە دەستی هەڵبگرە.',
    download: 'دابەزاندنی کۆپی', import: 'هەڵبژاردنی کۆپی', previous: 'کۆپیی پێشوو',
    confirm: 'جێگرتنەوەی خشتەکان', cancel: 'هەڵوەشاندنەوە',
    warning: 'ئەم کارە خشتە ئێستاکان جێگیر دەکات. پێشتر کۆپییەک دابەزێنە.',
    invalid: 'فایلەکە کۆپییەکی دروستی جادوو نییە.', missing: 'کۆپیی پێشوو بەردەست نییە.',
    done: 'خشتەکان گەڕێندرانەوە.', count: 'خشتە'
  },
  en: {
    title: 'Workspace backup and restore',
    note: 'Download a JSON copy and restore it on another device. Keep a separate copy of the file.',
    download: 'Download backup', import: 'Choose backup', previous: 'Previous local copy',
    confirm: 'Replace tables', cancel: 'Cancel',
    warning: 'This replaces the current tables. Download a backup first.',
    invalid: 'This file is not a valid Jadoo backup.', missing: 'No previous local copy is available.',
    done: 'Tables restored.', count: 'tables'
  },
  ar: {
    title: 'نسخ الجداول واستعادتها',
    note: 'نزّل نسخة JSON واستعدها على جهاز آخر. احتفظ بنسخة منفصلة من الملف.',
    download: 'تنزيل نسخة', import: 'اختيار نسخة', previous: 'النسخة المحلية السابقة',
    confirm: 'استبدال الجداول', cancel: 'إلغاء',
    warning: 'سيتم استبدال الجداول الحالية. نزّل نسخة احتياطية أولاً.',
    invalid: 'الملف ليس نسخة صالحة من جادوو.', missing: 'لا توجد نسخة محلية سابقة.',
    done: 'تمت استعادة الجداول.', count: 'جداول'
  }
};

function parseTables(value: unknown): DatabaseTable[] {
  const data = value as any;
  const list: unknown = Array.isArray(data) ? data : data?.tables;
  if (!Array.isArray(list) || !list.length) throw new Error('Invalid backup');
  const ids = new Set<string>();
  return list.map((t: any) => {
    if (!t || typeof t.id !== 'string' || !t.id || ids.has(t.id) ||
      typeof t.name !== 'string' || !Array.isArray(t.fields) || !Array.isArray(t.records) ||
      !t.fields.every((f: any) => f && typeof f.id === 'string' && typeof f.name === 'string') ||
      !t.records.every((r: any) => r && typeof r.id === 'string') ||
      !['erp', 'crm', 'manufacturing', 'projects'].includes(t.category)) {
      throw new Error('Invalid backup');
    }
    ids.add(t.id);
    return { ...t, nameKu: t.nameKu || t.name, nameAr: t.nameAr || t.name,
      icon: t.icon || 'Table2', descriptionKu: t.descriptionKu || '',
      descriptionEn: t.descriptionEn || '', descriptionAr: t.descriptionAr || '' };
  });
}

export function WorkspaceBackup({ tables, lang, onRestore }: Props) {
  const t = labels[lang] || labels.en;
  const [pending, setPending] = useState<DatabaseTable[] | null>(null);
  const [message, setMessage] = useState('');

  const download = () => {
    const data = { schemaVersion: '3.0.0', platform: 'Jadoo', backupType: 'FULL_WORKSPACE_BACKUP',
      exportedAt: new Date().toISOString(), tables };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'jadoo-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const readFile = async (file?: File) => {
    if (!file) return;
    setMessage('');
    setPending(null);
    try {
      setPending(parseTables(JSON.parse(await file.text())));
    } catch {
      setMessage(t.invalid);
    }
  };

  const previous = () => {
    setMessage('');
    setPending(null);
    try {
      const saved = localStorage.getItem(PREVIOUS_TABLES_KEY);
      if (!saved) { setMessage(t.missing); return; }
      setPending(parseTables(JSON.parse(saved)));
    } catch {
      setMessage(t.invalid);
    }
  };

  return (
    <section className="mx-auto max-w-6xl px-4 py-5" aria-label={t.title}>
      <div className="rounded-xl border border-slate-700 bg-slate-900 p-4">
        <h2 className="font-bold text-white">{t.title}</h2>
        <p className="mt-1 text-sm text-slate-300">{t.note}</p>
        <div className="mt-3 flex flex-wrap gap-3">
          <button type="button" className="rounded-lg bg-indigo-600 px-3 py-2 text-sm" onClick={download}>{t.download}</button>
          <label className="cursor-pointer rounded-lg bg-slate-700 px-3 py-2 text-sm">
            {t.import}
            <input type="file" accept=".json,application/json" className="sr-only"
              onChange={e => { const file = e.target.files?.[0]; void readFile(file); e.target.value = ''; }} />
          </label>
          <button type="button" className="rounded-lg bg-slate-700 px-3 py-2 text-sm" onClick={previous}>{t.previous}</button>
        </div>
        {message && <p role="status" className="mt-3 text-sm text-amber-200">{message}</p>}
        {pending && <div className="mt-4 rounded-lg border border-amber-500 p-3">
          <p>{pending.length} {t.count} · {pending.reduce((n, table) => n + table.records.length, 0)} records</p>
          <p className="my-2 text-sm text-amber-200">{t.warning}</p>
          <div className="flex gap-3">
            <button type="button" className="rounded-lg bg-amber-700 px-3 py-2"
              onClick={() => { onRestore(pending); setPending(null); setMessage(t.done); }}>{t.confirm}</button>
            <button type="button" className="rounded-lg bg-slate-700 px-3 py-2" onClick={() => setPending(null)}>{t.cancel}</button>
          </div>
        </div>}
      </div>
    </section>
  );
}
