import { useState } from 'react';
import {
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderOpen,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Plus,
  Search,
  Share2,
  Trash2,
} from 'lucide-react';
import type { LocaleDict } from '../locales';
import type {
  AppState,
  CourseCategory,
  CourseStatus,
  PlanCourse,
  PlanFilter,
  PlanViewMode,
} from '../types/academic';
import {
  getGpaColorClass,
  getGradeInfo,
  isCourseAvailable,
  isNonEarningLetter,
  isNonGpaLetter,
  normalizeCodeKey,
  resolvePlanCoursePoints,
} from '../utils/academicEngine';

interface DegreePlanViewProps {
  state: AppState;
  dict: LocaleDict;
  onChangeFilter: (filter: PlanFilter) => void;
  onChangeViewMode: (mode: PlanViewMode) => void;
  onOpenNewCourse: () => void;
  onOpenBulkImport: () => void;
  onOpenCurriculum: () => void;
  onSharePlan: () => void;
  onExportCsv: () => void;
  onClearPlan: () => void;
  onEditCourse: (course: PlanCourse) => void;
  onDeleteCourse: (code: string) => void;
  onChangeCourseStatus: (code: string, status: CourseStatus) => void;
}

export function DegreePlanView({
  state,
  dict,
  onChangeFilter,
  onChangeViewMode,
  onOpenNewCourse,
  onOpenBulkImport,
  onOpenCurriculum,
  onSharePlan,
  onExportCsv,
  onClearPlan,
  onEditCourse,
  onDeleteCourse,
  onChangeCourseStatus,
}: DegreePlanViewProps) {
  const [search, setSearch] = useState('');

  const completedKeys = new Set(
    state.plan
      .filter((p) => p.status === 'completed' && !isNonEarningLetter(p.finalLetter))
      .map((p) => normalizeCodeKey(p.code))
  );
  const prevCh = Math.max(0, Number(state.prevCh) || 0);
  const completedCh =
    prevCh +
    state.plan
      .filter((p) => p.status === 'completed' && !isNonEarningLetter(p.finalLetter))
      .reduce((sum, p) => sum + (Number(p.ch) || 0), 0);
  const internshipCh = Number(state.config.internshipCh) || 75;

  const isRegisterableStatus = (status: CourseStatus) =>
    status === 'remaining' ||
    status === 'retake' ||
    status === 'no_pass' ||
    status === 'withdrawn';

  const counts = {
    all: state.plan.length,
    available: state.plan.filter(
      (c) =>
        isRegisterableStatus(c.status) &&
        isCourseAvailable(c, completedKeys, completedCh, internshipCh)
    ).length,
    current: state.plan.filter((c) => c.status === 'current').length,
    completed: state.plan.filter((c) => c.status === 'completed').length,
    gateway: state.plan.filter((c) => c.isGateway).length,
  };

  const q = search.trim().toLowerCase();
  const filtered = state.plan.filter((c) => {
    const avail = isCourseAvailable(c, completedKeys, completedCh, internshipCh);
    if (state.planFilter === 'available') {
      if (!(isRegisterableStatus(c.status) && avail)) return false;
    } else if (state.planFilter === 'current' && c.status !== 'current') {
      return false;
    } else if (state.planFilter === 'completed' && c.status !== 'completed') {
      return false;
    } else if (state.planFilter === 'gateway' && !c.isGateway) {
      return false;
    }

    if (!q) return true;
    return (
      c.code.toLowerCase().includes(q) ||
      c.name.toLowerCase().includes(q) ||
      (c.term || '').toLowerCase().includes(q)
    );
  });

  const categories: { id: CourseCategory; label: string }[] = [
    { id: 'university', label: dict.catUniversity },
    { id: 'college', label: dict.catCollege },
    { id: 'major', label: dict.catMajor },
    { id: 'elective', label: dict.catElective },
  ];

  const filterTabs: { id: PlanFilter; label: string; count: number }[] = [
    { id: 'all', label: dict.filterAll, count: counts.all },
    { id: 'available', label: dict.filterAvailable, count: counts.available },
    { id: 'current', label: dict.filterCurrent, count: counts.current },
    { id: 'completed', label: dict.filterCompleted, count: counts.completed },
    { id: 'gateway', label: dict.filterGateway, count: counts.gateway },
  ];

  const getFinalLetterTone = (c: PlanCourse) => {
    if (isNonEarningLetter(c.finalLetter) || c.status === 'withdrawn' || c.status === 'no_pass') {
      return 'text-red-700 dark:text-red-400';
    }
    if (isNonGpaLetter(c.finalLetter)) {
      return 'text-emerald-700 dark:text-emerald-400';
    }
    const pts = resolvePlanCoursePoints(c, state.config.scale);
    if (typeof pts === 'number') {
      return getGpaColorClass(pts, state.config.scale, true);
    }
    if (typeof c.finalScore === 'number') {
      return getGradeInfo(c.finalScore, state.config.scale).colorClass;
    }
    return 'text-emerald-700 dark:text-emerald-400';
  };

  const statusTone = (c: PlanCourse, avail: boolean) => {
    if (c.status === 'completed')
      return 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/50';
    if (c.status === 'current')
      return 'bg-blue-50 dark:bg-blue-950/40 text-[#1E40AF] dark:text-[#60A5FA] border-blue-200 dark:border-blue-900/50';
    if (c.status === 'withdrawn' || c.status === 'no_pass')
      return 'bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/50';
    if (c.status === 'retake')
      return 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-400 border-amber-200 dark:border-amber-900/50';
    if (!avail)
      return 'bg-slate-100 dark:bg-slate-900 text-slate-400 border-slate-200 dark:border-slate-800';
    return 'bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700';
  };

  const activeUploadedProfile = state.curriculumProfiles.find(
    (p) => p.id === state.activeCurriculumId && p.sourceFile && p.sourceFile.trim().length > 0
  );

  return (
    <div className="space-y-5">
      {/* Formal Contextual Plan Toolbar */}
      <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        {activeUploadedProfile && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-2.5 bg-emerald-50/80 dark:bg-emerald-950/30 border-b border-emerald-200/80 dark:border-emerald-900/40">
            <div className="flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span className="text-xs font-bold text-emerald-800 dark:text-emerald-400 shrink-0">
                {state.lang === 'ar'
                  ? 'الملف المرفوع:'
                  : state.lang === 'fr'
                    ? 'Fichier importé :'
                    : 'Uploaded file:'}
              </span>
              <span
                className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate"
                dir="auto"
                title={activeUploadedProfile.sourceFile}
              >
                {activeUploadedProfile.sourceFile}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="text-[11px] font-semibold text-[#1E40AF] dark:text-[#60A5FA] hover:underline shrink-0"
            >
              {dict.curriculumLibrary}
            </button>
          </div>
        )}

        <div className="p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenNewCourse}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{dict.newCourse}</span>
              </button>
              <button
                type="button"
                onClick={onOpenCurriculum}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5 text-[#1B365D] dark:text-[#60A5FA]" />
                <span>{dict.curriculumLibrary}</span>
              </button>
              <button
                type="button"
                onClick={onOpenBulkImport}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>{dict.bulkImport}</span>
              </button>
              <button
                type="button"
                onClick={onSharePlan}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{dict.sharePlan}</span>
              </button>
              <button
                type="button"
                onClick={onExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 transition-colors whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
              {state.plan.length > 0 && (
                <button
                  type="button"
                  onClick={onClearPlan}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-950/70 border border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400 text-xs font-semibold transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{dict.clearCurrentPlan}</span>
                </button>
              )}
            </div>

            <div className="inline-flex p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onChangeViewMode('cards')}
                className={`p-1.5 rounded-sm transition-colors ${
                  state.planViewMode === 'cards'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500'
                }`}
                aria-label="Cards view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onChangeViewMode('table')}
                className={`p-1.5 rounded-sm transition-colors ${
                  state.planViewMode === 'table'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500'
                }`}
                aria-label="Table view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Search & Filter Row */}
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex flex-col md:flex-row md:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={dict.searchPlaceholder}
                className="w-full ps-9 pe-3 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-[#1B365D] dark:focus:border-[#3B82F6]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1">
              {filterTabs.map((tab) => {
                const active = state.planFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onChangeFilter(tab.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors flex items-center gap-1.5 border whitespace-nowrap ${
                      active
                        ? 'bg-[#1B365D] dark:bg-[#2563EB] text-white border-[#1B365D] dark:border-[#2563EB]'
                        : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="font-mono text-[11px] opacity-75 tabular-nums">{tab.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Empty Plan State */}
      {state.plan.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center space-y-4">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {dict.emptyPlanTitle}
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {dict.emptyPlanDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#1B365D] hover:bg-[#132847] dark:bg-[#2563EB] dark:hover:bg-[#3B82F6] text-white text-xs font-semibold"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewCourse}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newCourse}</span>
            </button>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">
            {dict.noMatchingCourses}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onChangeFilter('all');
            }}
            className="px-4 py-2 rounded-md bg-[#1B365D] dark:bg-[#2563EB] text-white text-xs font-semibold"
          >
            {dict.showAllCourses}
          </button>
        </section>
      ) : state.planViewMode === 'table' ? (
        /* Table View */
        <section className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-400">
                  <th className="px-4 py-3 font-bold text-start">{dict.codeCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.courseCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.creditsCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.prereqLabel}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.statusCol}</th>
                  <th className="px-4 py-3 font-bold text-end">{dict.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((course) => {
                  const avail = isCourseAvailable(course, completedKeys, completedCh, internshipCh);
                  return (
                    <tr
                      key={course.code}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-900/50 transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#1E40AF] dark:text-[#60A5FA] whitespace-nowrap">
                        {course.code}
                        {course.isGateway && (
                          <KeyRound className="w-3.5 h-3.5 inline ms-1.5 text-amber-700 dark:text-amber-400" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-900 dark:text-slate-100">
                        {course.name}
                      </td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                        {course.ch}
                      </td>
                      <td className="px-4 py-3 font-mono text-slate-500 dark:text-slate-400">
                        {course.prereqs?.length ? course.prereqs.join(', ') : dict.prereqNone}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={course.status}
                          onChange={(e) =>
                            onChangeCourseStatus(course.code, e.target.value as CourseStatus)
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border focus:outline-none ${statusTone(course, avail)}`}
                        >
                          <option value="remaining">{dict.statusRemaining}</option>
                          <option value="current">{dict.statusCurrent}</option>
                          <option value="completed">{dict.statusCompleted}</option>
                          <option value="retake">{dict.statusRetake}</option>
                          <option value="no_pass">{dict.statusNoPass}</option>
                          <option value="withdrawn">{dict.statusWithdrawn}</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditCourse(course)}
                          className="p-1.5 rounded-md text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 me-1"
                          title={dict.editLabel}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCourse(course.code)}
                          className="p-1.5 rounded-md text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                          title={dict.deleteLabel}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        /* Grouped Formal Cards View */
        <div className="space-y-6">
          {categories.map((cat) => {
            const list = filtered.filter((c) => c.cat === cat.id);
            if (list.length === 0) return null;
            const catCh = list.reduce((s, c) => s + (Number(c.ch) || 0), 0);

            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {cat.label}
                  </h3>
                  <span className="text-xs font-mono font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                    {list.length} · {catCh} {dict.chUnit}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
                  {list.map((course) => {
                    const avail = isCourseAvailable(
                      course,
                      completedKeys,
                      completedCh,
                      internshipCh
                    );
                    const locked = !avail && course.status === 'remaining';

                    return (
                      <article
                        key={course.code}
                        className={`bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3 transition-colors hover:border-slate-300 dark:hover:border-slate-700 ${
                          locked ? 'opacity-70' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold font-mono text-[#1E40AF] dark:text-[#60A5FA]">
                                {course.code}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                · {course.ch} {dict.chShort}
                              </span>
                              {course.isGateway && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-400">
                                  <KeyRound className="w-3 h-3" />
                                  {course.unlocksCount}
                                </span>
                              )}
                              {locked && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-400">
                                  <Lock className="w-3 h-3" />
                                  {dict.statusLocked}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => onEditCourse(course)}
                                className="p-1.5 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                aria-label="Edit course"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCourse(course.code)}
                                className="p-1.5 rounded-md text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
                                aria-label="Delete course"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 leading-snug">
                            {course.name}
                          </h4>

                          {course.prereqs && course.prereqs.length > 0 && (
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                              {dict.prereqLabel}: {course.prereqs.join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                          <select
                            value={course.status}
                            onChange={(e) =>
                              onChangeCourseStatus(course.code, e.target.value as CourseStatus)
                            }
                            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold border focus:outline-none ${statusTone(course, avail)}`}
                          >
                            <option value="remaining">{dict.statusRemaining}</option>
                            <option value="current">{dict.statusCurrent}</option>
                            <option value="completed">{dict.statusCompleted}</option>
                            <option value="retake">{dict.statusRetake}</option>
                            <option value="no_pass">{dict.statusNoPass}</option>
                            <option value="withdrawn">{dict.statusWithdrawn}</option>
                          </select>

                          {course.finalLetter && (
                            <span
                              className={`text-xs font-extrabold font-mono ${getFinalLetterTone(course)}`}
                            >
                              {course.finalLetter}
                            </span>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
