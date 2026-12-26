import type { DatabaseTable } from '../types/database';
import type { Language } from '../i18n/translations';

export function localWorkspaceAnswer(prompt: string, table: DatabaseTable, lang: Language): string {
  const q = prompt.toLowerCase();
  const count = table.records.length;
  const fields = table.fields.length;
  const formula = q.includes('formula') || q.includes('هاوکێشە') || q.includes('معادلة');
  const create = q.includes('table') || q.includes('خشتە') || q.includes('جدول');
  if (lang === 'ku') {
    if (formula) return 'نموونەی هاوکێشە: `quantity * unitPrice` بۆ کۆی نرخ. ناوی خانەکان لەگەڵ خشتەکەت بگونجێنە.';
    if (create) return 'بۆ خشتەی داواکاری، ئەم خانانە پێشنیار دەکەم: ژمارەی داواکاری، ناوی کڕیار، بڕ، نرخ و دۆخ. لە ستۆدیۆ دەتوانیت خانەکان زیاد بکەیت.';
    return `خشتەی هەڵبژێردراو ${count} تۆمار و ${fields} خانەی هەیە. بۆ شیکاری وردتر تەنها ئەم زانیارییە بنەڕەتییانە لە وەڵامدانی ناوخۆدا بەردەستن.`;
  }
  if (lang === 'ar') {
    if (formula) return 'مثال للصيغة: `quantity * unitPrice` لحساب الإجمالي. طابق أسماء الحقول مع جدولك.';
    if (create) return 'لجدول الطلبات أقترح رقم الطلب واسم العميل والكمية والسعر والحالة.';
    return `الجدول المحدد يحتوي على ${count} سجل و${fields} حقل. هذه إجابة محلية مختصرة.`;
  }
  if (formula) return 'Example total formula: `quantity * unitPrice`. Match the field names to your table.';
  if (create) return 'For an orders table, consider order number, customer, quantity, unit price and status fields.';
  return `The selected table has ${count} records and ${fields} fields. This local response provides a basic summary.`;
}
