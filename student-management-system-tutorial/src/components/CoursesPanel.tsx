"use client";

import { motion } from "framer-motion";
import { ChevronDown, Plus, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  Chip,
  Empty,
  Loading,
  Notice,
  SectionHead,
  api,
  type Course,
  type EnrollRow,
} from "./ui";

export default function CoursesPanel() {
  const [rows, setRows] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api<{ courses: Course[] }>("/api/courses");
      setRows(data.courses);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="grid grid-cols-12 gap-x-8 gap-y-8">
      <div className="col-span-12 lg:col-span-3">
        <div className="lg:sticky lg:top-24">
          <SectionHead index="01" title="Catalogue" />
          <p className="text-[14px] leading-relaxed text-muted">
            Twelve published sections for Fall 2026. Seat counts are computed from
            the enrolment table on every request — the bar never lies about what is
            left.
          </p>
          <dl className="mt-5 space-y-2 border-t border-rule pt-4">
            <div className="flex justify-between">
              <dt className="caps text-muted">Sections</dt>
              <dd className="font-mono text-sm tnum">{rows.length}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="caps text-muted">Total seats</dt>
              <dd className="font-mono text-sm tnum">
                {rows.reduce((n, c) => n + c.capacity, 0)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="caps text-muted">Credit hours</dt>
              <dd className="font-mono text-sm tnum">
                {rows.reduce((n, c) => n + c.credits, 0)}
              </dd>
            </div>
          </dl>
          <button className="btn btn-ink mt-5 w-full" onClick={() => setShowForm((s) => !s)}>
            {showForm ? <X size={13} /> : <Plus size={13} />} Publish section
          </button>
        </div>
      </div>

      <div className="col-span-12 lg:col-span-9">
        <SectionHead index="02" title="Fall 2026 sections" note="select a row to open its roster" />

        {error && (
          <div className="mb-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}
        {flash && (
          <div className="mb-4">
            <Notice tone="ok">{flash}</Notice>
          </div>
        )}

        {showForm && (
          <NewSectionForm
            onDone={() => {
              setShowForm(false);
              setFlash("Section published to the catalogue.");
              load();
            }}
          />
        )}

        {loading && !rows.length ? (
          <Loading rows={7} />
        ) : rows.length === 0 ? (
          <Empty message="No sections have been published yet." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th className="caps py-2 pr-3 text-muted">Code</th>
                  <th className="caps py-2 pr-3 text-muted">Title</th>
                  <th className="caps hidden py-2 pr-3 text-muted md:table-cell">Instructor</th>
                  <th className="caps py-2 pr-3 text-right text-muted">Cr.</th>
                  <th className="caps hidden py-2 pr-3 text-muted lg:table-cell">Meets</th>
                  <th className="caps py-2 pl-3 text-muted">Seats</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c, i) => {
                  const enrolled = c.enrolled ?? 0;
                  const pct = Math.min(100, Math.round((enrolled / c.capacity) * 100));
                  const open = openId === c.id;
                  return (
                    <>
                      <motion.tr
                        key={c.id}
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(i * 0.02, 0.3), duration: 0.26 }}
                        onClick={() => setOpenId(open ? null : c.id)}
                        className={`ledger-row cursor-pointer align-middle ${open ? "bg-band/60" : ""}`}
                        aria-expanded={open}
                      >
                        <td className="py-3 pr-3">
                          <span className="flex items-center gap-1.5 font-mono text-[13px] font-semibold text-indigo">
                            <ChevronDown
                              size={13}
                              className={`transition-transform ${open ? "rotate-0" : "-rotate-90"}`}
                            />
                            {c.code}
                          </span>
                        </td>
                        <td className="py-3 pr-3">
                          <span className="font-display text-[15.5px] font-semibold text-ink">
                            {c.title}
                          </span>
                          <span className="block text-[12px] text-muted">
                            {c.department} · {c.room}
                          </span>
                        </td>
                        <td className="hidden py-3 pr-3 text-[13.5px] text-muted md:table-cell">
                          {c.instructor}
                        </td>
                        <td className="py-3 pr-3 text-right font-mono text-sm tnum text-ink">
                          {c.credits}
                        </td>
                        <td className="hidden py-3 pr-3 font-mono text-[12.5px] tnum text-muted lg:table-cell">
                          {c.schedule}
                        </td>
                        <td className="py-3 pl-3">
                          <div className="flex items-center gap-3">
                            <div className="relative h-2.5 w-24 border border-rule bg-[#efe9db] sm:w-32">
                              <div
                                className={`absolute inset-y-0 left-0 ${pct >= 100 ? "bg-stamp" : "bg-indigo"}`}
                                style={{ width: `${pct}%` }}
                              />
                              <div
                                className="absolute inset-0"
                                style={{
                                  backgroundImage:
                                    "repeating-linear-gradient(90deg, transparent 0 5px, rgba(26,25,23,0.3) 5px 6px)",
                                }}
                              />
                            </div>
                            <span className="font-mono text-xs tnum text-muted">
                              {enrolled}/{c.capacity}
                            </span>
                          </div>
                        </td>
                      </motion.tr>
                      {open && (
                        <tr key={`${c.id}-roster`} className="border-b border-rule bg-band/30">
                          <td colSpan={6} className="px-3 py-4">
                            <RosterPreview courseId={c.id} />
                          </td>
                        </tr>
                      )}
                    </>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function RosterPreview({ courseId }: { courseId: number }) {
  const [rows, setRows] = useState<EnrollRow[] | null>(null);

  useEffect(() => {
    api<{ enrollments: EnrollRow[] }>(`/api/enrollments?courseId=${courseId}`)
      .then((d) => setRows(d.enrollments))
      .catch(() => setRows([]));
  }, [courseId]);

  if (!rows) return <p className="caps text-muted">Pulling roster…</p>;
  if (rows.length === 0)
    return <p className="caps text-muted">No students are enrolled in this section.</p>;

  return (
    <div>
      <p className="caps mb-2 text-stamp">Roster · {rows.length} enrolled</p>
      <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
        {rows.map((r) => (
          <li
            key={r.id}
            className="flex items-baseline justify-between gap-3 border-b border-dashed border-rule py-1"
          >
            <span className="truncate text-[13.5px] text-ink">
              {r.lastName}, {r.firstName}
            </span>
            <span className="flex shrink-0 items-center gap-2">
              <span className="font-mono text-[11px] tnum text-muted">{r.studentNo}</span>
              <span className="font-mono text-[12px] font-semibold tnum text-stamp">
                {r.grade ?? "—"}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function NewSectionForm({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const payload = Object.fromEntries(new FormData(e.currentTarget).entries());
    setBusy(true);
    setError(null);
    try {
      await api("/api/courses", { method: "POST", body: JSON.stringify(payload) });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mb-8 border border-rule bg-band/40 p-4 md:p-5">
      <p className="caps mb-4 text-stamp">Form C-2 · Publish a section</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block">
          <span className="caps mb-1 block text-muted">Course code *</span>
          <input name="code" required className="field font-mono" placeholder="CS-120" />
        </label>
        <label className="block sm:col-span-2">
          <span className="caps mb-1 block text-muted">Title *</span>
          <input name="title" required className="field" placeholder="Operating Systems" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Department</span>
          <input name="department" className="field" placeholder="Computer Science" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Credits</span>
          <input name="credits" type="number" min={1} max={6} defaultValue={3} className="field" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Capacity</span>
          <input name="capacity" type="number" min={1} defaultValue={30} className="field" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Instructor</span>
          <input name="instructor" className="field" placeholder="Dr. A. Okafor" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Room</span>
          <input name="room" className="field" placeholder="Hall B 214" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Meets</span>
          <input name="schedule" className="field" placeholder="MWF 09:10" />
        </label>
      </div>
      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button className="btn btn-ink" disabled={busy} type="submit">
          {busy ? "Publishing…" : "Publish"}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
