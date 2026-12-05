import React, { useMemo } from 'react';
import {
  Users,
  BookOpen,
  GraduationCap,
  DoorOpen,
  CalendarDays,
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Wand2,
} from 'lucide-react';
import { computeTeacherWorkloads } from '../engine/scheduler.js';
import { SPECIAL_CONDITION_RULES } from '../data/seedData.js';

export default function DashboardView({
  isAdmin,
  activeSemester,
  data,
  onSeedData,
  onNavigate,
}) {
  const semesterAssignments = useMemo(
    () => (data.teachingAssignments || []).filter((a) => a.semesterId === activeSemester?.id),
    [data.teachingAssignments, activeSemester]
  );

  const currentTimetable = data.timetables?.[activeSemester?.id];
  const workloads = useMemo(
    () =>
      computeTeacherWorkloads({
        teachers: data.teachers || [],
        assignments: semesterAssignments,
        entries: currentTimetable?.entries || [],
      }),
    [data.teachers, semesterAssignments, currentTimetable]
  );

  const loadWarnings = workloads.filter((w) => w.status !== 'OK');

  const stats = [
    { label: 'ครูผู้สอน', value: data.teachers.length, icon: Users, color: 'bg-indigo-50 text-indigo-600' },
    { label: 'รายวิชา', value: data.subjects.length, icon: BookOpen, color: 'bg-emerald-50 text-emerald-600' },
    { label: 'กลุ่มเรียน', value: data.studentGroups.length, icon: GraduationCap, color: 'bg-amber-50 text-amber-600' },
    { label: 'ห้องเรียน', value: data.classrooms.length, icon: DoorOpen, color: 'bg-purple-50 text-purple-600' },
    { label: 'รายการมอบหมายสอน', value: semesterAssignments.length, icon: CalendarDays, color: 'bg-sky-50 text-sky-600' },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            {data.institutionSettings?.schoolName} — ภาคเรียน {activeSemester?.term}/{activeSemester?.academicYear}
          </h2>
          <p className="text-sm text-slate-500">
            แผนกวิชา{data.departments?.[0]?.name || data.institutionSettings?.departmentName}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {isAdmin && (
            <button
              type="button"
              onClick={onSeedData}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              <DatabaseBackup className="w-4 h-4" />
              รีเซ็ต/นำเข้าข้อมูลจาก Excel
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('timetable')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Wand2 className="w-4 h-4" />
            ไปยังตารางสอน
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((st) => {
          const Icon = st.icon;
          return (
            <div key={st.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${st.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-2xl font-bold text-slate-900">{st.value}</div>
              <div className="text-xs text-slate-500 font-medium">{st.label}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-base font-bold text-slate-900 mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            สถานะเกณฑ์ภาระสอนครู (18–50 คาบ/สัปดาห์)
          </h3>
          {loadWarnings.length === 0 ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5" />
              ครูทุกท่านมีคาบสอนอยู่ในเกณฑ์ 18–50 คาบ/สัปดาห์
            </div>
          ) : (
            <div className="space-y-2">
              {loadWarnings.map((w) => (
                <div
                  key={w.teacherId}
                  className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="font-bold text-amber-950">{w.teacherName}</div>
                    <div className="text-amber-800">{w.warning}</div>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 shrink-0">
                    {w.assignedPeriods} คาบ
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900">ข้อกำหนดและเงื่อนไขการจัดตาราง</h3>
          <ul className="space-y-2 text-xs text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Hard:</strong> เรียนจันทร์–ศุกร์ คาบละ 1 ชม. จำนวน 11 คาบ (08:30–19:30 น.)</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Hard:</strong> ผู้เรียนทุกกลุ่มได้พัก 1 คาบต่อวัน (คาบ 4 หรือคาบ 5)</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span><strong>Hard:</strong> วันพุธ คาบ 8–9 (15:30–17:30 น.) สงวนเป็นคาบกิจกรรม</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
              <span><strong>Soft:</strong> เวลาที่ครูไม่สะดวกสอน และคาบ Home Room 1 คาบ/สัปดาห์</span>
            </li>
          </ul>

          <div className="pt-2 border-t border-slate-100">
            <div className="text-xs font-bold text-slate-700 mb-2">อ้างอิงเกณฑ์พิเศษจากไฟล์ Excel:</div>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {SPECIAL_CONDITION_RULES.map((r) => (
                <div key={r.label} className="p-2 rounded-lg bg-slate-50 border border-slate-200 flex justify-between">
                  <span className="text-slate-600">{r.label}</span>
                  <span className="font-bold text-slate-900">{r.hours} ชม.</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
