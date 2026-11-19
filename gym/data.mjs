// 手写记录按 2026 年归档。保留原单位，未写明组数按一组记录。
export const stations = [
  { id: 'pull', name: '拉力训练', en: 'PULL STATION', zone: 'back', color: '#568b7a', description: '高位下拉 · 高拉力背肌 · 中立握下拉 · 杠杆 / 钢索下拉', exercises: ['lat', 'high-pull', 'neutral-lat', 'double-d-lat', 'cable-lat', 'lever-lat'] },
  { id: 'row', name: '坐姿划船', en: 'SEATED ROW', zone: 'back', color: '#568b7a', description: '一拉一放，慢慢积累。', exercises: ['row'] },
  { id: 'fly', name: '蝴蝶机', en: 'PEC DECK', zone: 'chest', color: '#bf8263', description: '夹胸、上位飞鸟与反向飞鸟。', exercises: ['fly', 'upper-fly', 'reverse-fly'] },
  { id: 'chest', name: '坐式胸肌', en: 'CHEST PRESS', zone: 'chest', color: '#bf8263', description: '向前推一点，也向前走一点。', exercises: ['chest'] },
  { id: 'shoulder', name: '坐姿肩推', en: 'SHOULDER PRESS', zone: 'shoulders', color: '#b99b5c', description: '包括那些有点吃力的时刻。', exercises: ['shoulder'] },
  { id: 'abs', name: '坐式腹肌', en: 'AB CRUNCH', zone: 'core', color: '#9381aa', description: '小小的动作，稳稳的核心。', exercises: ['abs'] },
  { id: 'legs', name: '腿部训练', en: 'LEG STATION', zone: 'legs', color: '#718ba6', description: '大腿内侧 · 大腿伸展 · 蹬腿', exercises: ['adductor', 'extension', 'leg-press'] },
  { id: 'leg-curl', name: '腿屈伸 / 腿弯曲', en: 'LEG EXTENSION / CURL', zone: 'legs', color: '#718ba6', description: '双功能腿部训练器', exercises: ['extension-curl'] },
  { id: 'cardio', name: '跑步机', en: 'SLOW & STEADY', zone: 'cardio', color: '#b99b5c', description: '爬坡、放松，还有多走的那几分钟。', exercises: ['cardio'] },
  { id: 'weight', name: '体重记录', en: 'BODY JOURNAL', zone: 'life', color: '#568b7a', description: '体重秤旁，留一点身体的变化。', exercises: [] },
  { id: 'calendar', name: '训练日历', en: 'SHOWING UP', zone: 'life', color: '#bf8263', description: '每一个来过的日子，都算数。', exercises: [] },
];

export const exercises = [
  { id: 'lat', name: '高位下拉', unit: 'lb' },
  { id: 'neutral-lat', name: '高位中立握下拉', unit: 'kg' },
  { id: 'double-d-lat', name: '双D高位下拉', unit: 'kg' },
  { id: 'cable-lat', name: '钢索高位下拉', unit: 'kg' },
  { id: 'lever-lat', name: '杠杆高位下拉', unit: 'lb' },
  { id: 'upper-fly', name: '上位蝴蝶机飞鸟', unit: 'kg' },
  { id: 'reverse-fly', name: '反向飞鸟', unit: 'kg' },
  { id: 'leg-press', name: '蹬腿', unit: 'kg' },
  { id: 'back-extension', name: '坐式背肌', unit: 'kg' },
  { id: 'row', name: '坐姿划船', unit: 'lb' },
  { id: 'fly', name: '蝴蝶机', unit: 'lb' },
  { id: 'high-pull', name: '高拉力背肌', unit: 'kg' },
  { id: 'abs', name: '坐式腹肌', unit: 'kg' },
  { id: 'chest', name: '坐式胸肌', unit: 'kg' },
  { id: 'adductor', name: '大腿内侧', unit: 'kg' },
  { id: 'extension', name: '大腿伸展', unit: 'kg' },
  { id: 'extension-curl', name: '腿屈伸 / 腿弯曲', unit: 'lb' },
  { id: 'shoulder', name: '坐姿肩推', unit: 'lb' },
  { id: 'cardio', name: '跑步机 / 爬坡', unit: null },
];

const strength = (id, date, exercise, weight, reps, sets = 1, note = '') =>
  ({ id, date, exercise, loads: [{ weight, reps, sets, unit: exercises.find(e => e.id === exercise).unit }], note });

export const publishedEntries = [
  strength('published-01', '2026-10-22', 'lat', 27, 12, 3),
  strength('published-02', '2026-10-22', 'row', 27, 12, 2),
  strength('published-03', '2026-10-22', 'fly', 27, 10),
  { id: 'published-04', date: '2026-10-22', exercise: 'abs', loads: [{ weight: 35, unit: 'kg', reps: 12, sets: 1 }, { weight: 40, unit: 'kg', reps: 12, sets: 1 }], note: '' },
  strength('published-05', '2026-10-22', 'chest', 15, 12),
  strength('published-06', '2026-10-22', 'adductor', 40, 12),
  strength('published-07', '2026-10-22', 'shoulder', 27, 7, 1, '吃力'),
  { id: 'published-08', date: '2026-10-22', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 20 }, { name: '放松', minutes: 5 }], note: '' },
  strength('published-09', '2026-10-26', 'row', 27, 12, 3),
  strength('published-10', '2026-10-26', 'fly', 27, 12, 3),
  strength('published-11', '2026-10-26', 'high-pull', 35, 12, 3),
  strength('published-12', '2026-10-26', 'abs', 40, 12, 3),
  strength('published-13', '2026-10-26', 'extension', 40, 12),
  strength('published-14', '2026-10-28', 'row', 27, 12, 3),
  strength('published-15', '2026-10-28', 'shoulder', 17, 12, 3),
  strength('published-16', '2026-10-28', 'lat', 27, 12, 3),
  strength('published-17', '2026-10-28', 'abs', 40, 12, 3),
  strength('published-18', '2026-10-28', 'extension-curl', 27, 12, 2),
  strength('published-19', '2026-10-28', 'fly', 27, 12),
  { id: 'published-20', date: '2026-10-28', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.4 km' },
  strength('published-21', '2026-10-30', 'row', 27, 12, 3),
  strength('published-22', '2026-10-30', 'abs', 40, 12, 3),
  { id: 'published-23', date: '2026-10-30', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 2 }, { weight: 5, unit: 'kg', reps: 1, sets: 1 }], note: '吃力' },
  strength('published-24', '2026-10-30', 'extension', 40, 12, 3),
  { id: 'published-25', date: '2026-10-30', exercise: 'high-pull', loads: [{ weight: 25, unit: 'kg', reps: 12, sets: 1 }, { weight: 30, unit: 'kg', reps: 12, sets: 2 }], note: '' },
  { id: 'published-26', date: '2026-10-30', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 26 }], note: '距离 2.4 km' },
  strength('published-27', '2026-10-31', 'row', 27, 12, 3),
  strength('published-28', '2026-10-31', 'extension-curl', 27, 12, 3),
  strength('published-29', '2026-10-31', 'fly', 27, 12, 3),
  strength('published-30', '2026-10-31', 'abs', 45, 12, 3),
  { id: 'published-31', date: '2026-10-31', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 25 }], note: '距离 2.1 km' },
  strength('published-32', '2026-11-02', 'row', 27, 12, 3),
  { id: 'published-33', date: '2026-11-02', exercise: 'abs', loads: [{ weight: 45, unit: 'kg', reps: 12, sets: 2 }, { weight: 50, unit: 'kg', reps: 12, sets: 1 }], note: '' },
  { id: 'published-34', date: '2026-11-02', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 2 }, { weight: 15, unit: 'kg', reps: 9, sets: 1 }], note: '吃力' },
  strength('published-35', '2026-11-02', 'extension', 50, 12, 3),
  strength('published-36', '2026-11-02', 'fly', 27, 12, 3),
  strength('published-37', '2026-11-02', 'neutral-lat', 30, 12, 2),
  { id: 'published-38', date: '2026-11-02', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.5 km' },
  strength('published-39', '2026-11-03', 'row', 27, 12, 3),
  { id: 'published-40', date: '2026-11-03', exercise: 'shoulder', loads: [{ weight: 17, unit: 'lb', reps: 12, sets: 3 }, { weight: 27, unit: 'lb', reps: 6, sets: 1 }, { weight: 27, unit: 'lb', reps: 4, sets: 1 }], note: '27 lb：6+4，吃力' },
  { id: 'published-41', date: '2026-11-03', exercise: 'extension', loads: [{ weight: 50, unit: 'kg', reps: 12, sets: 1 }, { weight: 50, unit: 'kg', reps: 20, sets: 2 }], note: '' },
  { id: 'published-42', date: '2026-11-03', exercise: 'double-d-lat', loads: [{ weight: 30, unit: 'kg', reps: 12, sets: 2 }, { weight: 30, unit: 'kg', reps: 24, sets: 1 }], note: '' },
  { id: 'published-43', date: '2026-11-03', exercise: 'fly', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 2 }, { weight: 37, unit: 'lb', reps: 12, sets: 1 }], note: '37 lb 吃力' },
  { id: 'published-44', date: '2026-11-03', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 40 }], note: '距离 3.4 km' },
  { id: 'published-45', date: '2026-11-04', exercise: 'row', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 2 }, { weight: 27, unit: 'lb', reps: 16, sets: 1 }], note: '' },
  { id: 'published-46', date: '2026-11-04', exercise: 'abs', loads: [{ weight: 50, unit: 'kg', reps: 12, sets: 2 }, { weight: 50, unit: 'kg', reps: 16, sets: 1 }], note: '' },
  { id: 'published-47', date: '2026-11-04', exercise: 'extension-curl', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 2 }, { weight: 27, unit: 'lb', reps: 16, sets: 1 }], note: '' },
  { id: 'published-48', date: '2026-11-04', exercise: 'shoulder', loads: [{ weight: 17, unit: 'lb', reps: 12, sets: 2 }, { weight: 27, unit: 'lb', reps: 8, sets: 1 }], note: '最大问题：推不动，肩推和胸推都推不起来' },
  { id: 'published-49', date: '2026-11-04', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 9, sets: 1 }, { weight: 15, unit: 'kg', reps: 6, sets: 1 }], note: '吃力；最大问题：推不动，肩推和胸推都推不起来' },
  strength('published-50', '2026-11-04', 'cable-lat', 30, 12, 2),
  { id: 'published-51', date: '2026-11-04', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.6 km' },
  strength('published-52', '2026-11-05', 'shoulder', 17, 12, 3),
  strength('published-53', '2026-11-05', 'chest', 15, 8, 3),
  strength('published-54', '2026-11-05', 'row', 27, 12, 2),
  strength('published-55', '2026-11-05', 'abs', 50, 12, 3),
  { id: 'published-56', date: '2026-11-05', exercise: 'back-extension', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 1 }, { weight: 20, unit: 'kg', reps: 12, sets: 1 }], note: '20 kg 吃力' },
  { id: 'published-57', date: '2026-11-05', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.4 km' },
  { id: 'published-58', date: '2026-11-07', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 2 }, { weight: 15, unit: 'kg', reps: 6, sets: 1 }], note: '' },
  strength('published-59', '2026-11-07', 'row', 27, 12, 3),
  { id: 'published-60', date: '2026-11-07', exercise: 'extension', loads: [{ weight: 40, unit: 'kg', reps: 12, sets: 2 }, { weight: 40, unit: 'kg', reps: 16, sets: 1 }], note: '' },
  strength('published-61', '2026-11-07', 'shoulder', 17, 12, 3),
  { id: 'published-62', date: '2026-11-07', exercise: 'cable-lat', loads: [{ weight: 30, unit: 'kg', reps: 12, sets: 2 }, { weight: 35, unit: 'kg', reps: 12, sets: 1 }], note: '' },
  strength('published-63', '2026-11-07', 'fly', 27, 12, 3),
  { id: 'published-64', date: '2026-11-07', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 35 }], note: '距离 2.8 km' },
  strength('published-65', '2026-11-08', 'row', 27, 12, 3),
  { id: 'published-66', date: '2026-11-08', exercise: 'upper-fly', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 1 }, { weight: 20, unit: 'kg', reps: 12, sets: 2 }], note: '' },
  strength('published-67', '2026-11-08', 'cable-lat', 30, 12, 3),
  { id: 'published-68', date: '2026-11-08', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 2 }, { weight: 15, unit: 'kg', reps: 6, sets: 1 }], note: '' },
  { id: 'published-69', date: '2026-11-08', exercise: 'extension', loads: [{ weight: 40, unit: 'kg', reps: 12, sets: 2 }, { weight: 40, unit: 'kg', reps: 16, sets: 1 }], note: '' },
  strength('published-70', '2026-11-08', 'shoulder', 17, 12, 3),
  { id: 'published-71', date: '2026-11-08', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.5 km' },
  { id: 'published-72', date: '2026-11-10', exercise: 'row', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 2 }, { weight: 37, unit: 'lb', reps: 8, sets: 1 }], note: '37 lb 吃力' },
  { id: 'published-73', date: '2026-11-10', exercise: 'chest', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 1 }, { weight: 20, unit: 'kg', reps: 10, sets: 1 }, { weight: 15, unit: 'kg', reps: 8, sets: 1 }], note: '' },
  strength('published-74', '2026-11-10', 'fly', 27, 12, 3),
  strength('published-75', '2026-11-10', 'shoulder', 17, 12, 3),
  strength('published-76', '2026-11-10', 'upper-fly', 15, 12),
  strength('published-77', '2026-11-10', 'lat', 30, 12, 3),
  { id: 'published-78', date: '2026-11-10', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 30 }], note: '距离 2.5 km' },
  strength('published-79', '2026-11-12', 'row', 27, 12, 3),
  strength('published-80', '2026-11-12', 'abs', 50, 12, 3),
  strength('published-81', '2026-11-12', 'extension-curl', 27, 12, 3),
  { id: 'published-82', date: '2026-11-12', exercise: 'cable-lat', loads: [{ weight: 30, unit: 'kg', reps: 12, sets: 1 }, { weight: 35, unit: 'kg', reps: 12, sets: 2 }], note: '' },
  strength('published-83', '2026-11-12', 'shoulder', 17, 12, 3),
  strength('published-84', '2026-11-15', 'row', 27, 12, 3),
  { id: 'published-85', date: '2026-11-15', exercise: 'upper-fly', loads: [{ weight: 25, unit: 'kg', reps: 12, sets: 1 }, { weight: 20, unit: 'kg', reps: 12, sets: 2 }], note: '' },
  { id: 'published-86', date: '2026-11-15', exercise: 'abs', loads: [{ weight: 50, unit: 'kg', reps: 12, sets: 2 }, { weight: 50, unit: 'kg', reps: 16, sets: 1 }], note: '' },
  strength('published-87', '2026-11-15', 'shoulder', 17, 12, 3),
  { id: 'published-88', date: '2026-11-15', exercise: 'cable-lat', loads: [{ weight: 30, unit: 'kg', reps: 12, sets: 2 }, { weight: 35, unit: 'kg', reps: 12, sets: 1 }], note: '' },
  { id: 'published-89', date: '2026-11-15', exercise: 'cardio', segments: [{ name: '爬坡', minutes: 40 }], note: '距离 3.3 km' },
  { id: 'published-90', date: '2026-11-16', exercise: 'lever-lat', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 1 }, { weight: 37, unit: 'lb', reps: 12, sets: 2 }], note: '' },
  strength('published-91', '2026-11-16', 'row', 27, 12, 3),
  { id: 'published-92', date: '2026-11-16', exercise: 'abs', loads: [{ weight: 50, unit: 'kg', reps: 12, sets: 1 }, { weight: 55, unit: 'kg', reps: 12, sets: 2 }], note: '' },
  { id: 'published-93', date: '2026-11-16', exercise: 'fly', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 2 }, { weight: 37, unit: 'lb', reps: 12, sets: 1 }], note: '' },
  strength('published-94', '2026-11-16', 'cable-lat', 35, 12, 3),
  strength('published-95', '2026-11-16', 'shoulder', 17, 12, 3),
  strength('published-96', '2026-11-16', 'leg-press', 30, 12),
  strength('published-97', '2026-11-16', 'chest', 15, 12, 3),
  { id: 'published-98', date: '2026-11-17', exercise: 'row', loads: [{ weight: 37, unit: 'lb', reps: 12, sets: 1 }, { weight: 27, unit: 'lb', reps: 12, sets: 2 }], note: '' },
  strength('published-99', '2026-11-17', 'chest', 15, 12, 3),
  strength('published-100', '2026-11-17', 'fly', 37, 12, 3),
  strength('published-101', '2026-11-17', 'reverse-fly', 20, 12, 3),
  strength('published-102', '2026-11-17', 'shoulder', 17, 12, 2),
  { id: 'published-103', date: '2026-11-17', exercise: 'cardio', segments: [{ name: '有氧', minutes: 30 }], note: '距离 2.5 km' },
  { id: 'published-104', date: '2026-11-18', exercise: 'row', loads: [{ weight: 27, unit: 'lb', reps: 12, sets: 1 }, { weight: 37, unit: 'lb', reps: 12, sets: 2 }], note: '' },
  strength('published-105', '2026-11-18', 'lever-lat', 37, 12, 3),
  { id: 'published-106', date: '2026-11-18', exercise: 'abs', loads: [{ weight: 55, unit: 'kg', reps: 12, sets: 2 }, { weight: 55, unit: 'kg', reps: 16, sets: 1 }], note: '' },
  strength('published-107', '2026-11-18', 'fly', 37, 12, 3),
  strength('published-108', '2026-11-18', 'chest', 15, 12, 3),
  { id: 'published-109', date: '2026-11-18', exercise: 'reverse-fly', loads: [{ weight: 15, unit: 'kg', reps: 12, sets: 2 }, { weight: 20, unit: 'kg', reps: 12, sets: 1 }], note: '' },
  strength('published-110', '2026-11-18', 'extension', 50, 15, 3),
];

export const exerciseName = id => exercises.find(e => e.id === id)?.name || id;
export const byDate = (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);
export const dateLabel = date => `${Number(date.slice(5, 7))} 月 ${Number(date.slice(8, 10))} 日`;
export const localDate = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
};
export const cardioMinutes = entries => entries.reduce((total, e) => total + (e.segments || []).reduce((sum, s) => sum + s.minutes, 0), 0);
export const summary = entries => ({
  days: new Set(entries.map(e => e.date)).size,
  strength: entries.filter(e => e.exercise !== 'cardio').length,
  minutes: cardioMinutes(entries),
});

export function validateJournal(value) {
  if (!value || value.version !== 1 || !Array.isArray(value.entries) || !Array.isArray(value.weights)) throw new Error('请选择本训练馆导出的 JSON 备份。');
  if (value.entries.length > 10000 || value.weights.length > 10000) throw new Error('备份中的记录过多。');
  const dateOK = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s;
  const numberOK = (n, max) => typeof n === 'number' && Number.isFinite(n) && n > 0 && n <= max;
  const intOK = (n, max) => numberOK(n, max) && Number.isInteger(n);
  const ids = new Set();
  for (const e of value.entries) {
    if (!e || typeof e.id !== 'string' || !e.id || e.id.length > 100 || ids.has(e.id) || !dateOK(e.date) || !exercises.some(x => x.id === e.exercise) || typeof e.note !== 'string' || e.note.length > 500) throw new Error('训练记录格式不正确。');
    ids.add(e.id);
    if (e.exercise === 'cardio') {
      if (!Array.isArray(e.segments) || !e.segments.length || e.segments.length > 20 || !e.segments.every(s => s && typeof s.name === 'string' && s.name.length <= 40 && numberOK(s.minutes, 1440))) throw new Error('有氧记录格式不正确。');
    } else if (!Array.isArray(e.loads) || !e.loads.length || e.loads.length > 50 || !e.loads.every(l => l && numberOK(l.weight, 1000) && ['kg', 'lb'].includes(l.unit) && intOK(l.reps, 1000) && (l.sets === null || intOK(l.sets, 100)))) throw new Error('重量、次数或组数格式不正确。');
  }
  const days = new Set();
  for (const w of value.weights) {
    if (!w || !dateOK(w.date) || days.has(w.date) || !numberOK(w.kg, 500) || w.kg < 10 || typeof w.note !== 'string' || w.note.length > 500) throw new Error('体重记录格式不正确，或有重复日期。');
    days.add(w.date);
  }
  // Older browser saves and version-1 backups used null for omitted sets.
  // Normalize after validation, preserving the caller's original backup object.
  return { ...value, entries: value.entries.map(e => e.loads ? { ...e, loads: e.loads.map(l => ({ ...l, sets: l.sets ?? 1 })) } : e) };
}
