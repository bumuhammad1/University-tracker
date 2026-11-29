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
import { isCourseAvailable, normalizeCodeKey } from '../utils/academicEngine';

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
    state.plan.filter((p) => p.status === 'completed').map((p) => normalizeCodeKey(p.code))
  );
  const completedCh = state.plan
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + (Number(p.ch) || 0), 0);
  const internshipCh = Number(state.config.internshipCh) || 75;

  const counts = {
    all: state.plan.length,
    available: state.plan.filter(
      (c) =>
        (c.status === 'remaining' || c.status === 'retake') &&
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
      if (!((c.status === 'remaining' || c.status === 'retake') && avail)) return false;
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

  const statusTone = (c: PlanCourse, avail: boolean) => {
    if (c.status === 'completed')
      return 'bg-[#248A3D]/10 dark:bg-[#30D158]/15 text-[#248A3D] dark:text-[#30D158]';
    if (c.status === 'current')
      return 'bg-[#0071E3]/10 dark:bg-[#2997FF]/15 text-[#0071E3] dark:text-[#2997FF]';
    if (c.status === 'withdrawn')
      return 'bg-[#D70015]/10 dark:bg-[#FF453A]/15 text-[#D70015] dark:text-[#FF453A]';
    if (c.status === 'retake')
      return 'bg-[#FF9F0A]/15 text-[#B25000] dark:text-[#FF9F0A]';
    if (!avail)
      return 'bg-black/[0.05] dark:bg-white/[0.06] text-[#86868B]';
    return 'bg-[#F5F5F7] dark:bg-[#1D1D1F] text-[#1D1D1F] dark:text-[#F5F5F7]';
  };

  const activeUploadedProfile = state.curriculumProfiles.find(
    (p) => p.id === state.activeCurriculumId && p.sourceFile && p.sourceFile.trim().length > 0
  );

  return (
    <div className="space-y-5">
      {/* Contextual Plan Toolbar: Everything related to Degree Plan in one clean place */}
      <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-5 space-y-4">
        {activeUploadedProfile && (
          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#248A3D]/8 dark:bg-[#30D158]/10 border border-[#248A3D]/20 dark:border-[#30D158]/25">
            <div className="flex items-center gap-2 min-w-0">
              <FileCheck2 className="w-4 h-4 text-[#248A3D] dark:text-[#30D158] shrink-0" />
              <span className="text-xs font-bold text-[#248A3D] dark:text-[#30D158] shrink-0">
                {state.lang === 'ar'
                  ? 'الملف المرفوع:'
                  : state.lang === 'fr'
                    ? 'Fichier importé :'
                    : 'Uploaded file:'}
              </span>
              <span
                className="text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] truncate"
                dir="auto"
                title={activeUploadedProfile.sourceFile}
              >
                {activeUploadedProfile.sourceFile}
              </span>
            </div>
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="text-[11px] font-bold text-[#0071E3] dark:text-[#2997FF] hover:underline shrink-0"
            >
              {dict.curriculumLibrary}
            </button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenNewCourse}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newCourse}</span>
            </button>
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#0071E3] dark:text-[#2997FF]" />
              <span>{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenBulkImport}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>{dict.bulkImport}</span>
            </button>
            <button
              type="button"
              onClick={onSharePlan}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{dict.sharePlan}</span>
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] hover:bg-black/[0.06] dark:hover:bg-white/[0.08] border border-black/[0.08] dark:border-white/[0.1] text-xs font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>
            {state.plan.length > 0 && (
              <button
                type="button"
                onClick={onClearPlan}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#D70015]/10 hover:bg-[#D70015]/15 text-[#D70015] dark:text-[#FF453A] text-xs font-bold transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{dict.clearCurrentPlan}</span>
              </button>
            )}
          </div>

          <div className="inline-flex p-1 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.06] dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => onChangeViewMode('cards')}
              className={`p-1.5 rounded-lg transition-colors ${
                state.planViewMode === 'cards'
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#86868B]'
              }`}
              aria-label="Cards view"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode('table')}
              className={`p-1.5 rounded-lg transition-colors ${
                state.planViewMode === 'table'
                  ? 'bg-white dark:bg-[#2C2C2E] text-[#1D1D1F] dark:text-[#F5F5F7] shadow-xs'
                  : 'text-[#86868B]'
              }`}
              aria-label="Table view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#86868B] absolute top-1/2 -translate-y-1/2 start-3.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="w-full ps-10 pe-3.5 py-2.5 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs text-[#1D1D1F] dark:text-[#F5F5F7] placeholder:text-[#86868B] focus:outline-none focus:border-[#0071E3] dark:focus:border-[#2997FF]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const active = state.planFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeFilter(tab.id)}
                  className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5 ${
                    active
                      ? 'bg-[#1D1D1F] dark:bg-[#F5F5F7] text-white dark:text-[#1D1D1F]'
                      : 'bg-[#F5F5F7] dark:bg-[#1D1D1F] text-[#6E6E73] dark:text-[#A1A1A6] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className="font-mono text-[11px] opacity-70">{tab.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Empty Plan State */}
      {state.plan.length === 0 ? (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-10 text-center space-y-4">
          <h3 className="text-base font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
            {dict.emptyPlanTitle}
          </h3>
          <p className="text-xs text-[#6E6E73] dark:text-[#86868B] max-w-md mx-auto">
            {dict.emptyPlanDesc}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenCurriculum}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0071E3] hover:bg-[#0077ED] text-white text-xs font-bold"
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>{dict.curriculumLibrary}</span>
            </button>
            <button
              type="button"
              onClick={onOpenNewCourse}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5F5F7] dark:bg-[#1D1D1F] border border-black/[0.08] dark:border-white/[0.1] text-xs font-bold text-[#1D1D1F] dark:text-[#F5F5F7]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newCourse}</span>
            </button>
          </div>
        </section>
      ) : filtered.length === 0 ? (
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-8 text-center space-y-3">
          <p className="text-sm font-semibold text-[#6E6E73] dark:text-[#86868B]">
            {dict.noMatchingCourses}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              onChangeFilter('all');
            }}
            className="px-4 py-2 rounded-xl bg-[#0071E3] text-white text-xs font-bold"
          >
            {dict.showAllCourses}
          </button>
        </section>
      ) : state.planViewMode === 'table' ? (
        /* Table View */
        <section className="bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead>
                <tr className="border-b border-black/[0.07] dark:border-white/[0.08] bg-[#F5F5F7]/70 dark:bg-[#1D1D1F] text-[#6E6E73] dark:text-[#86868B]">
                  <th className="px-4 py-3 font-bold text-start">{dict.codeCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.courseCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.creditsCol}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.prereqLabel}</th>
                  <th className="px-4 py-3 font-bold text-start">{dict.statusCol}</th>
                  <th className="px-4 py-3 font-bold text-end">{dict.actionsCol}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06] dark:divide-white/[0.08]">
                {filtered.map((course) => {
                  const avail = isCourseAvailable(course, completedKeys, completedCh, internshipCh);
                  return (
                    <tr
                      key={course.code}
                      className="hover:bg-[#F5F5F7]/50 dark:hover:bg-white/[0.02] transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#0071E3] dark:text-[#2997FF] whitespace-nowrap">
                        {course.code}
                        {course.isGateway && (
                          <KeyRound className="w-3.5 h-3.5 inline ms-1.5 text-[#B25000] dark:text-[#FF9F0A]" />
                        )}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]">
                        {course.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#6E6E73] dark:text-[#A1A1A6]">
                        {course.ch}
                      </td>
                      <td className="px-4 py-3 font-mono text-[#6E6E73] dark:text-[#86868B]">
                        {course.prereqs?.length ? course.prereqs.join(', ') : dict.prereqNone}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={course.status}
                          onChange={(e) =>
                            onChangeCourseStatus(course.code, e.target.value as CourseStatus)
                          }
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border border-black/[0.06] dark:border-white/[0.08] focus:outline-none ${statusTone(course, avail)}`}
                        >
                          <option value="remaining">{dict.statusRemaining}</option>
                          <option value="current">{dict.statusCurrent}</option>
                          <option value="completed">{dict.statusCompleted}</option>
                          <option value="retake">{dict.statusRetake}</option>
                          <option value="withdrawn">{dict.statusWithdrawn}</option>
                        </select>
                      </td>
                      <td className="px-4 py-3 text-end whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditCourse(course)}
                          className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#A1A1A6] hover:bg-black/[0.05] dark:hover:bg-white/[0.08] me-1"
                          title={dict.editLabel}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCourse(course.code)}
                          className="p-1.5 rounded-lg text-[#D70015] dark:text-[#FF453A] hover:bg-[#D70015]/10"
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
        /* Grouped Cards View */
        <div className="space-y-6">
          {categories.map((cat) => {
            const list = filtered.filter((c) => c.cat === cat.id);
            if (list.length === 0) return null;
            const catCh = list.reduce((s, c) => s + (Number(c.ch) || 0), 0);

            return (
              <section key={cat.id} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-extrabold text-[#1D1D1F] dark:text-[#F5F5F7]">
                    {cat.label}
                  </h3>
                  <span className="text-xs font-mono font-semibold text-[#6E6E73] dark:text-[#86868B]">
                    {list.length} · {catCh} {dict.chUnit}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
                        className={`bg-white dark:bg-[#161617] border border-black/[0.08] dark:border-white/[0.1] rounded-2xl p-4 flex flex-col justify-between gap-3 transition-opacity ${
                          locked ? 'opacity-70' : ''
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold font-mono text-[#0071E3] dark:text-[#2997FF]">
                                {course.code}
                              </span>
                              <span className="text-[11px] font-mono text-[#86868B]">
                                · {course.ch} {dict.chShort}
                              </span>
                              {course.isGateway && (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B25000] dark:text-[#FF9F0A]">
                                  <KeyRound className="w-3 h-3" />
                                  {course.unlocksCount}
                                </span>
                              )}
                              {locked && (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#86868B]">
                                  <Lock className="w-3 h-3" />
                                  {dict.statusLocked}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onEditCourse(course)}
                                className="p-1.5 rounded-lg text-[#6E6E73] dark:text-[#86868B] hover:bg-black/[0.05] dark:hover:bg-white/[0.08]"
                                aria-label="Edit course"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteCourse(course.code)}
                                className="p-1.5 rounded-lg text-[#D70015] dark:text-[#FF453A] hover:bg-[#D70015]/10"
                                aria-label="Delete course"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <h4 className="text-sm font-bold text-[#1D1D1F] dark:text-[#F5F5F7] leading-snug">
                            {course.name}
                          </h4>

                          {course.prereqs && course.prereqs.length > 0 && (
                            <p className="text-[11px] text-[#6E6E73] dark:text-[#86868B] font-mono">
                              {dict.prereqLabel}: {course.prereqs.join(', ')}
                            </p>
                          )}
                        </div>

                        <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.08] flex items-center justify-between gap-2">
                          <select
                            value={course.status}
                            onChange={(e) =>
                              onChangeCourseStatus(course.code, e.target.value as CourseStatus)
                            }
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border border-black/[0.06] dark:border-white/[0.08] focus:outline-none ${statusTone(course, avail)}`}
                          >
                            <option value="remaining">{dict.statusRemaining}</option>
                            <option value="current">{dict.statusCurrent}</option>
                            <option value="completed">{dict.statusCompleted}</option>
                            <option value="retake">{dict.statusRetake}</option>
                            <option value="withdrawn">{dict.statusWithdrawn}</option>
                          </select>

                          {course.finalLetter && (
                            <span className="text-xs font-extrabold font-mono text-[#248A3D] dark:text-[#30D158]">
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
