import React, { useEffect, useState } from 'react';
import { Save, CheckCircle2, Ban, Home, Lock } from 'lucide-react';
import { DAYS, PERIODS } from '../data/seedData.js';
import { isActivitySlot } from '../engine/scheduler.js';

export default function TeacherPreferencesView({
  teachers,
  studentGroups,
  classrooms,
  lockedTeacherId,
  onSavePreferences,
}) {
  const [selectedTeacherId, setSelectedTeacherId] = useState(
    lockedTeacherId || teachers[0]?.id || ''
  );

  const teacher = teachers.find((t) => t.id === selectedTeacherId) || teachers[0];

  const [unavailableSlots, setUnavailableSlots] = useState([]);
  const [homeroomEnabled, setHomeroomEnabled] = useState(false);
  const [hrDay, setHrDay] = useState('Mon');
  const [hrPeriod, setHrPeriod] = useState(1);
  const [hrGroupId, setHrGroupId] = useState(studentGroups[0]?.id || '');
  const [hrClassroomId, setHrClassroomId] = useState(classrooms[0]?.id || '');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!teacher) return;
    setUnavailableSlots(teacher.unavailableSlots || []);
    if (teacher.homeroomSlot && teacher.homeroomSlot.day && teacher.homeroomSlot.period) {
      setHomeroomEnabled(true);
      setHrDay(teacher.homeroomSlot.day);
      setHrPeriod(Number(teacher.homeroomSlot.period));
      setHrGroupId(teacher.homeroomSlot.groupId || studentGroups[0]?.id || '');
      setHrClassroomId(teacher.homeroomSlot.classroomId || classrooms[0]?.id || '');
    } else {
      setHomeroomEnabled(false);
    }
  }, [teacher, studentGroups, classrooms]);

  if (!teacher) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-slate-500">
        ยังไม่มีข้อมูลครูผู้สอน
      </div>
    );
  }

  const isSlotUnavailable = (day, period) =>
    unavailableSlots.some((s) => s.day === day && Number(s.period) === period);

  const toggleSlot = (day, period) => {
    if (isActivitySlot(day, period)) return;
    setUnavailableSlots((prev) => {
      const exists = prev.some((s) => s.day === day && Number(s.period) === period);
      if (exists) {
        return prev.filter((s) => !(s.day === day && Number(s.period) === period));
      }
      return [...prev, { day, period }];
    });
  };

  const toggleWholeDay = (day) => {
    const validPeriods = PERIODS.filter((p) => !isActivitySlot(day, p.period)).map((p) => p.period);
    const allSelected = validPeriods.every((p) => isSlotUnavailable(day, p));
    setUnavailableSlots((prev) => {
      const others = prev.filter((s) => s.day !== day);
      if (allSelected) return others;
      return [...others, ...validPeriods.map((p) => ({ day, period: p }))];
    });
  };

  const handleSave = async () => {
    const homeroomSlot = homeroomEnabled
      ? {
          day: hrDay,
          period: Number(hrPeriod),
          groupId: hrGroupId || null,
          classroomId: hrClassroomId || null,
        }
      : null;

    await onSavePreferences(teacher.id, {
      unavailableSlots,
      homeroomSlot,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              เงื่อนไขรองเฉพาะบุคคล (Soft Constraints)
            </h2>
            <p className="text-sm text-slate-500">
              กำหนดวัน/คาบที่ครูไม่สะดวกสอน และคาบ Home Room (1 คาบ/สัปดาห์) — ระบบจะพยายามจัดให้ตามต้องการ
            </p>
          </div>

          {!lockedTeacherId && (
            <div className="min-w-[260px]">
              <label className="block text-xs font-semibold text-slate-600 mb-1">เลือกครูผู้สอน</label>
              <select
                value={teacher.id}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white font-medium"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.code} — {t.fullName}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Soft Constraint 1: Unavailable Slots */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Ban className="w-4 h-4 text-rose-500" />
              1. วันและคาบที่ไม่สะดวกสอน (คลิกเพื่อสลับสถานะ)
            </h3>
            <span className="text-xs text-slate-500">
              เลือกไว้แล้ว {unavailableSlots.length} คาบ
            </span>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-xs text-center border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="p-2.5 border-b border-r border-slate-200 text-left min-w-[110px]">
                    วัน / คาบ
                  </th>
                  {PERIODS.map((p) => (
                    <th key={p.period} className="p-2 border-b border-r border-slate-200 min-w-[74px]">
                      <div className="font-bold">คาบ {p.period}</div>
                      <div className="text-[10px] text-slate-500 font-normal">{p.time}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {DAYS.map((d) => (
                  <tr key={d.id} className="border-b border-slate-200 last:border-b-0">
                    <td className="p-2 border-r border-slate-200 text-left bg-slate-50">
                      <button
                        type="button"
                        onClick={() => toggleWholeDay(d.id)}
                        className="font-bold text-slate-800 hover:text-indigo-600 text-left w-full"
                        title="คลิกเพื่อเลือก/ยกเลิกทั้งวัน"
                      >
                        {d.label}
                        <span className="block text-[10px] font-normal text-slate-400">
                          คลิกเลือกทั้งวัน
                        </span>
                      </button>
                    </td>
                    {PERIODS.map((p) => {
                      const act = isActivitySlot(d.id, p.period);
                      const unavail = isSlotUnavailable(d.id, p.period);
                      const isHr =
                        homeroomEnabled && hrDay === d.id && Number(hrPeriod) === p.period;

                      if (act) {
                        return (
                          <td
                            key={p.period}
                            className="p-2 border-r border-slate-200 bg-amber-50 text-amber-700"
                          >
                            <Lock className="w-3.5 h-3.5 mx-auto mb-0.5" />
                            <span className="text-[10px] font-semibold">กิจกรรม</span>
                          </td>
                        );
                      }

                      return (
                        <td key={p.period} className="p-1 border-r border-slate-200">
                          <button
                            type="button"
                            onClick={() => toggleSlot(d.id, p.period)}
                            className={`w-full py-2.5 px-1 rounded-lg font-semibold transition ${
                              unavail
                                ? 'bg-rose-100 text-rose-800 border border-rose-300'
                                : isHr
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                                : 'bg-white hover:bg-slate-100 text-slate-400'
                            }`}
                          >
                            {unavail ? 'งดสอน' : isHr ? 'HR' : 'ว่าง'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Soft Constraint 2: Home Room */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-4 mb-6">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Home className="w-4 h-4 text-emerald-600" />
              2. กำหนดคาบ Home Room (1 คาบ/สัปดาห์)
            </h3>
            <label className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={homeroomEnabled}
                onChange={(e) => setHomeroomEnabled(e.target.checked)}
                className="rounded border-slate-300"
              />
              เปิดใช้คาบ Home Room
            </label>
          </div>

          {homeroomEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">วัน</label>
                <select
                  value={hrDay}
                  onChange={(e) => setHrDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {DAYS.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">คาบที่</label>
                <select
                  value={hrPeriod}
                  onChange={(e) => setHrPeriod(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {PERIODS.filter((p) => !isActivitySlot(hrDay, p.period)).map((p) => (
                    <option key={p.period} value={p.period}>
                      คาบ {p.period} ({p.time})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">กลุ่มเรียน</label>
                <select
                  value={hrGroupId}
                  onChange={(e) => setHrGroupId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">- ไม่ระบุ -</option>
                  {studentGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.shortName} ({g.level})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">ห้องเรียน</label>
                <select
                  value={hrClassroomId}
                  onChange={(e) => setHrClassroomId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">- ไม่ระบุ -</option>
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            บันทึกเงื่อนไขของ {teacher.shortName || teacher.fullName}
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
              บันทึกเรียบร้อยแล้ว
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
