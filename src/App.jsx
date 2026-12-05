import React, { useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  BookOpen,
  GraduationCap,
  Building2,
  DoorOpen,
  CalendarRange,
  School,
  ClipboardList,
  SlidersHorizontal,
  Cloud,
  HardDrive,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import {
  deleteFirestoreEntity,
  getSavedPersona,
  loadFirestoreBundle,
  loadLocalStore,
  resetLocalStore,
  saveFirestoreEntity,
  saveFirestoreInstitution,
  saveFirestoreTimetable,
  saveLocalStore,
  seedFirestoreData,
  setSavedPersona,
  updateFirestoreTeacherPreferences,
} from './services/dataService.js';
import { createInitialSeedData } from './data/seedData.js';
import DashboardView from './components/DashboardView.jsx';
import MasterCrudView, { InstitutionSettingsView } from './components/MasterCrudView.jsx';
import AssignmentsView from './components/AssignmentsView.jsx';
import TeacherPreferencesView from './components/TeacherPreferencesView.jsx';
import TimetableGridView from './components/TimetableGridView.jsx';

export default function App() {
  const [data, setData] = useState(() => loadLocalStore());
  const [persona, setPersona] = useState(() => getSavedPersona());
  const [activeTab, setActiveTab] = useState(() =>
    getSavedPersona().role === 'teacher' ? 'timetable' : 'dashboard'
  );
  const [activeSemesterId, setActiveSemesterId] = useState('2569-2');
  const [storageMode, setStorageMode] = useState('local'); // 'local' | 'firebase'
  const [syncNotice, setSyncNotice] = useState('');

  const isAdmin = persona.role !== 'teacher';
  const isFirebaseMode = storageMode === 'firebase';

  // Keep activeSemesterId valid
  useEffect(() => {
    const sems = data.semesters || [];
    if (sems.length === 0) return;
    if (!sems.some((s) => s.id === activeSemesterId)) {
      const act = sems.find((s) => s.isActive) || sems[0];
      setActiveSemesterId(act.id);
    }
  }, [data.semesters, activeSemesterId]);

  const activeSemester = useMemo(
    () =>
      (data.semesters || []).find((s) => s.id === activeSemesterId) ||
      data.semesters?.[0] || { id: '2569-2', term: '2', academicYear: '2569' },
    [data.semesters, activeSemesterId]
  );

  // Attempt connecting to Cloud Firestore automatically on startup; fallback cleanly to LocalStorage if not yet enabled
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const bundle = await loadFirestoreBundle();
        if (cancelled) return;
        if (bundle.isEmpty) {
          const seeded = await seedFirestoreData(createInitialSeedData());
          if (!cancelled) {
            setData(seeded);
            setStorageMode('firebase');
          }
        } else {
          setData(bundle);
          setStorageMode('firebase');
        }
      } catch {
        if (!cancelled) {
          setStorageMode('local');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectPersona = (value) => {
    if (value === 'admin') {
      const next = { role: 'admin', teacherId: '' };
      setPersona(next);
      setSavedPersona(next);
    } else {
      const next = { role: 'teacher', teacherId: value };
      setPersona(next);
      setSavedPersona(next);
      if (!['timetable', 'preferences'].includes(activeTab)) {
        setActiveTab('timetable');
      }
    }
  };

  const updateDataState = (updater) => {
    setData((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveLocalStore(next);
      return next;
    });
  };

  const syncWithCloud = async (fn) => {
    if (!isFirebaseMode) return;
    try {
      await fn();
      setSyncNotice('');
    } catch (err) {
      setSyncNotice(`บันทึกบนเครื่องแล้ว แต่ซิงก์ Firestore ไม่สำเร็จ: ${err.message}`);
    }
  };

  const handleSaveItem = async (entityKey, item) => {
    if (entityKey === 'semesters' && item.isActive) {
      updateDataState((prev) => ({
        ...prev,
        semesters: prev.semesters.map((s) =>
          s.id === item.id ? item : { ...s, isActive: false }
        ),
      }));
    }

    updateDataState((prev) => {
      const list = prev[entityKey] || [];
      const exists = list.some((x) => x.id === item.id);
      const nextList = exists
        ? list.map((x) => (x.id === item.id ? item : x))
        : [...list, item];
      return { ...prev, [entityKey]: nextList };
    });

    await syncWithCloud(() => saveFirestoreEntity(entityKey, item));
  };

  const handleDeleteItem = async (entityKey, id) => {
    updateDataState((prev) => ({
      ...prev,
      [entityKey]: (prev[entityKey] || []).filter((x) => x.id !== id),
    }));
    await syncWithCloud(() => deleteFirestoreEntity(entityKey, id));
  };

  const handleSaveInstitution = async (settings) => {
    updateDataState((prev) => ({ ...prev, institutionSettings: settings }));
    await syncWithCloud(() => saveFirestoreInstitution(settings));
  };

  const handleSavePreferences = async (teacherId, prefs) => {
    updateDataState((prev) => ({
      ...prev,
      teachers: prev.teachers.map((t) =>
        t.id === teacherId ? { ...t, ...prefs } : t
      ),
    }));
    await syncWithCloud(() => updateFirestoreTeacherPreferences(teacherId, prefs));
  };

  const handleSaveTimetable = async (semesterId, ttData) => {
    updateDataState((prev) => ({
      ...prev,
      timetables: {
        ...(prev.timetables || {}),
        [semesterId]: ttData,
      },
    }));
    await syncWithCloud(() => saveFirestoreTimetable(semesterId, ttData));
  };

  const handleSeedData = async () => {
    if (!window.confirm('ยืนยันรีเซ็ต/นำเข้าข้อมูลตั้งต้นจากไฟล์ Excel? (ตารางสอนที่บันทึกไว้จะถูกล้าง)')) {
      return;
    }
    const fresh = resetLocalStore();
    setData(fresh);
    await syncWithCloud(() => seedFirestoreData(fresh));
  };

  const selectedTeacher = useMemo(
    () => (data.teachers || []).find((t) => t.id === persona.teacherId),
    [data.teachers, persona.teacherId]
  );

  const navItems = isAdmin
    ? [
        { id: 'dashboard', label: 'ภาพรวมระบบ', icon: LayoutDashboard },
        { id: 'timetable', label: 'จัดตารางสอน / พิมพ์', icon: CalendarDays },
        { id: 'assignments', label: 'มอบหมายรายวิชา', icon: ClipboardList },
        { id: 'preferences', label: 'เวลาไม่สะดวก / Home Room', icon: SlidersHorizontal },
        { divider: true, label: 'ข้อมูลพื้นฐาน (CRUD 7 ส่วน)' },
        { id: 'teachers', label: '1. ข้อมูลครู', icon: Users },
        { id: 'subjects', label: '2. ข้อมูลรายวิชา', icon: BookOpen },
        { id: 'studentGroups', label: '3. ข้อมูลกลุ่มเรียน', icon: GraduationCap },
        { id: 'departments', label: '4. ข้อมูลแผนกวิชา', icon: Building2 },
        { id: 'classrooms', label: '5. ข้อมูลห้องเรียน', icon: DoorOpen },
        { id: 'semesters', label: '6. ข้อมูลภาคเรียน', icon: CalendarRange },
        { id: 'institution', label: '7. ชื่อสถานศึกษา & แบบฟอร์ม', icon: School },
      ]
    : [
        { id: 'timetable', label: 'ตารางสอนของคุณครู / พิมพ์', icon: CalendarDays },
        { id: 'preferences', label: 'แจ้งเวลาไม่สะดวก & Home Room', icon: SlidersHorizontal },
      ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Sidebar (hidden on print) */}
      <aside className="no-print w-full lg:w-72 bg-slate-900 text-slate-100 flex flex-col shrink-0">
        <div className="p-5 border-b border-slate-800 space-y-4">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="w-6 h-6 text-indigo-400" />
            <div>
              <div className="font-bold text-sm leading-tight">ระบบจัดตารางสอน</div>
              <div className="text-[11px] text-slate-400">แผนกวิชา IT วิทยาลัยเทคนิคระยอง</div>
            </div>
          </div>

          {/* Direct User / Teacher Selector (No Login Required) */}
          <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 space-y-2">
            <label className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-300">
              {isAdmin ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
              )}
              เลือกผู้ใช้งาน / คุณครู (ไม่ต้องล็อกอิน)
            </label>
            <select
              value={isAdmin ? 'admin' : persona.teacherId}
              onChange={(e) => handleSelectPersona(e.target.value)}
              className="w-full rounded-lg bg-slate-900 border border-slate-600 px-2.5 py-2 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="admin">ผู้จัดตารางสอน (Admin — ทั้งแผนก)</option>
              <optgroup label="เลือกคุณครูโดยตรง">
                {(data.teachers || []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.fullName} ({t.shortName})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase tracking-wider text-slate-400 mb-1">
              ภาคเรียนที่ใช้งาน
            </label>
            <select
              value={activeSemesterId}
              onChange={(e) => setActiveSemesterId(e.target.value)}
              className="w-full rounded-lg bg-slate-800 border border-slate-700 px-2.5 py-1.5 text-xs text-white"
            >
              {(data.semesters || []).map((s) => (
                <option key={s.id} value={s.id}>
                  ภาคเรียน {s.term}/{s.academicYear}
                </option>
              ))}
            </select>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item, idx) => {
            if (item.divider) {
              return (
                <div
                  key={`div-${idx}`}
                  className="pt-3 pb-1 px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400"
                >
                  {item.label}
                </div>
              );
            }
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold transition text-left ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="flex items-center gap-2 text-[11px]">
            {isFirebaseMode ? (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                <Cloud className="w-3.5 h-3.5" /> ซิงก์ Cloud Firestore
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-amber-300 font-semibold">
                <HardDrive className="w-3.5 h-3.5" /> เก็บข้อมูลในเครื่อง (Local)
              </span>
            )}
          </div>
          <div className="text-xs text-slate-300 truncate">
            {isAdmin ? 'โหมด: ผู้จัดตาราง (Admin)' : `คุณครู: ${selectedTeacher?.fullName || '-'}`}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
        {syncNotice && (
          <div className="no-print mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
            {syncNotice}
          </div>
        )}

        {activeTab === 'dashboard' && isAdmin && (
          <DashboardView
            isAdmin={isAdmin}
            activeSemester={activeSemester}
            data={data}
            onSeedData={handleSeedData}
            onNavigate={setActiveTab}
          />
        )}

        {activeTab === 'timetable' && (
          <TimetableGridView
            isAdmin={isAdmin}
            lockedTeacherId={isAdmin ? null : persona.teacherId}
            activeSemester={activeSemester}
            institutionSettings={data.institutionSettings}
            departments={data.departments || []}
            teachers={data.teachers || []}
            subjects={data.subjects || []}
            studentGroups={data.studentGroups || []}
            classrooms={data.classrooms || []}
            assignments={data.teachingAssignments || []}
            timetable={data.timetables?.[activeSemester?.id]}
            onSaveTimetable={handleSaveTimetable}
          />
        )}

        {activeTab === 'assignments' && isAdmin && (
          <AssignmentsView
            activeSemesterId={activeSemester?.id}
            teachers={data.teachers || []}
            subjects={data.subjects || []}
            studentGroups={data.studentGroups || []}
            classrooms={data.classrooms || []}
            assignments={data.teachingAssignments || []}
            onSaveAssignment={handleSaveItem}
            onDeleteAssignment={handleDeleteItem}
          />
        )}

        {activeTab === 'preferences' && (
          <TeacherPreferencesView
            teachers={data.teachers || []}
            studentGroups={data.studentGroups || []}
            classrooms={data.classrooms || []}
            lockedTeacherId={isAdmin ? null : persona.teacherId}
            onSavePreferences={handleSavePreferences}
          />
        )}

        {isAdmin &&
          ['teachers', 'subjects', 'studentGroups', 'departments', 'classrooms', 'semesters'].includes(
            activeTab
          ) && (
            <MasterCrudView
              entityKey={activeTab}
              items={data[activeTab] || []}
              departments={data.departments || []}
              teachers={data.teachers || []}
              onSaveItem={handleSaveItem}
              onDeleteItem={handleDeleteItem}
            />
          )}

        {activeTab === 'institution' && isAdmin && (
          <InstitutionSettingsView
            settings={data.institutionSettings}
            onSave={handleSaveInstitution}
          />
        )}
      </main>
    </div>
  );
}
