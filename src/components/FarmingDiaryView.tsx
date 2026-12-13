import { useState } from 'react';
import { BookOpen, Calendar, Download, Plus, Trash2 } from 'lucide-react';
import { LanguageCode } from '../types';

export interface FarmingDiaryEntry {
  id: string;
  date: string;
  cropName: string;
  activityType: 'बुवाई (Sowing)' | 'सिंचाई (Irrigation)' | 'खाद / दवा (Fertilizer/Spray)' | 'कटाई (Harvest)' | 'खर्च / बिक्री (Expense/Note)';
  expenseInr: number;
  notes: string;
}

const DIARY_STORAGE_KEY = 'aff_farming_diary_v1';

export function FarmingDiaryView({ language }: { language: LanguageCode }) {
  const isHi = language === 'hi' || language === 'bho';

  const [entries, setEntries] = useState<FarmingDiaryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(DIARY_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as FarmingDiaryEntry[]) : [];
    } catch {
      return [];
    }
  });

  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [cropName, setCropName] = useState('');
  const [activityType, setActivityType] =
    useState<FarmingDiaryEntry['activityType']>('बुवाई (Sowing)');
  const [expenseInr, setExpenseInr] = useState('0');
  const [notes, setNotes] = useState('');

  const persist = (next: FarmingDiaryEntry[]) => {
    setEntries(next);
    try {
      localStorage.setItem(DIARY_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage errors
    }
  };

  const handleAdd = () => {
    if (!cropName.trim() || !notes.trim()) return;
    const item: FarmingDiaryEntry = {
      id: `diary_${Date.now()}`,
      date,
      cropName: cropName.trim(),
      activityType,
      expenseInr: Math.max(0, Number(expenseInr) || 0),
      notes: notes.trim(),
    };
    persist([item, ...entries]);
    setNotes('');
    setExpenseInr('0');
  };

  const handleDelete = (id: string) => {
    persist(entries.filter((e) => e.id !== id));
  };

  const totalSpent = entries.reduce((sum, e) => sum + e.expenseInr, 0);

  const handleExport = () => {
    const lines = [
      'AGRICULTURE FOR FARMER – खेती डायरी (FARMING DIARY)',
      `कुल दर्ज खर्च: ₹${totalSpent.toLocaleString('en-IN')}`,
      '------------------------------------------------------',
      ...entries.map(
        (e) => `${e.date} | ${e.cropName} | ${e.activityType} | ₹${e.expenseInr} | ${e.notes}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kheti-diary-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="surface-card rounded-3xl p-6 sm:p-8 border border-[#D4AF37]/35 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#EEF2EE]">
          <div>
            <p className="text-xs font-bold text-[#9E781E]">
              {isHi ? 'बुवाई, सिंचाई, खाद-दवा व खर्च का निजी रिकॉर्ड' : 'Personal Sowing, Irrigation & Expense Log'}
            </p>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0B2415] mt-1 flex items-center gap-2">
              <BookOpen className="w-7 h-7 text-[#063B1A]" />
              <span>{isHi ? 'मेरी खेती डायरी (Farming Diary)' : 'Farming Diary'}</span>
            </h2>
          </div>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#063B1A] text-[#F3D37A] text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>डायरी डाउनलोड करें</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 text-xs">
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">तारीख (Date)</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">फसल / बीज का नाम *</label>
            <input
              type="text"
              value={cropName}
              onChange={(e) => setCropName(e.target.value)}
              placeholder="जैसे: गेहूँ DBW-187 / धान"
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">खेती कार्य</label>
            <select
              value={activityType}
              onChange={(e) => setActivityType(e.target.value as FarmingDiaryEntry['activityType'])}
              className="w-full px-3.5 py-2.5 min-h-[44px] bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            >
              <option value="बुवाई (Sowing)">बुवाई (Sowing)</option>
              <option value="सिंचाई (Irrigation)">सिंचाई (Irrigation)</option>
              <option value="खाद / दवा (Fertilizer/Spray)">खाद / दवा (Fertilizer/Spray)</option>
              <option value="कटाई (Harvest)">कटाई (Harvest)</option>
              <option value="खर्च / बिक्री (Expense/Note)">खर्च / बिक्री (Expense/Note)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-[#1E3B29] mb-1">खर्च राशि (₹)</label>
            <input
              type="number"
              min="0"
              value={expenseInr}
              onChange={(e) => setExpenseInr(e.target.value)}
              className="w-full px-3.5 py-2.5 min-h-[44px] font-mono bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label className="block font-semibold text-[#1E3B29] mb-1">विवरण / नोट्स *</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="जैसे: 1 बीघा में 25 किलो बीज डाला, पहला पानी और DAP 50 किलो..."
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAFBF9] border border-[#D8E3DA] rounded-xl"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={!cropName.trim() || !notes.trim()}
          className="inline-flex items-center gap-2 min-h-[48px] px-6 py-3 rounded-xl bg-[#063B1A] text-[#F3D37A] font-bold text-sm hover:bg-[#0A4D23] disabled:opacity-50 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>डायरी में दर्ज करें</span>
        </button>
      </div>

      {/* Diary Entries List */}
      <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#0B2415]">
            दर्ज रिकॉर्ड ({entries.length})
          </h3>
          <span className="text-sm font-bold font-mono tabular-nums text-[#063B1A]">
            कुल खर्च: ₹{totalSpent.toLocaleString('en-IN')}
          </span>
        </div>

        {entries.length === 0 ? (
          <p className="text-sm text-[#4A6153]">
            अभी डायरी में कोई रिकॉर्ड दर्ज नहीं है। ऊपर फॉर्म भरकर अपनी बुवाई या सिंचाई की जानकारी सेव करें।
          </p>
        ) : (
          <div className="divide-y divide-[#EEF2EE]">
            {entries.map((entry) => (
              <div
                key={entry.id}
                className="py-3.5 flex flex-wrap items-start justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A6153]">
                    <span className="inline-flex items-center gap-1 font-mono">
                      <Calendar className="w-3.5 h-3.5" />
                      {entry.date}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-bold text-[#063B1A]">{entry.cropName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{entry.activityType}</span>
                  </div>
                  <p className="text-sm text-[#14241B]">{entry.notes}</p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono tabular-nums font-bold text-sm text-[#063B1A]">
                    ₹{entry.expenseInr.toLocaleString('en-IN')}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                    aria-label="Delete diary entry"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
