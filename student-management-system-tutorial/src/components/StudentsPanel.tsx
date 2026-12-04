"use client";

import { motion } from "framer-motion";
import { Plus, Search, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { ClearedMark } from "./Stamp";
import {
  Chip,
  Empty,
  Loading,
  Notice,
  PROGRAMS,
  SectionHead,
  api,
  fmtDate,
  type Student,
} from "./ui";

const STATUSES = ["All", "Active", "Probation", "On Leave"];
const YEARS = ["All", "1", "2", "3", "4"];

export default function StudentsPanel() {
  const [rows, setRows] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [program, setProgram] = useState("All");
  const [status, setStatus] = useState("All");
  const [year, setYear] = useState("All");
  const [sort, setSort] = useState<"surname" | "gpa">("surname");
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams();
      if (search) q.set("search", search);
      if (program !== "All") q.set("program", program);
      if (status !== "All") q.set("status", status);
      if (year !== "All") q.set("year", year);
      const data = await api<{ students: Student[] }>(`/api/students?${q}`);
      setRows(data.students);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [search, program, status, year]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const sorted = [...rows].sort((a, b) =>
    sort === "gpa" ? b.gpa - a.gpa : a.lastName.localeCompare(b.lastName),
  );

  async function stamp(student: Student) {
    try {
      await api(`/api/students/${student.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          stampedOn: new Date().toISOString().slice(0, 10),
          status: "Active",
        }),
      });
      setFlash(`${student.firstName} ${student.lastName} cleared and stamped.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function remove(student: Student) {
    if (!window.confirm(`Strike the record for ${student.firstName} ${student.lastName}?`)) return;
    try {
      await api(`/api/students/${student.id}`, { method: "DELETE" });
      setFlash(`Record ${student.studentNo} struck from the register.`);
      await load();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div className="grid grid-cols-12 gap-x-8 gap-y-8">
      {/* card-catalogue filter rail */}
      <div className="col-span-12 lg:col-span-3">
        <div className="lg:sticky lg:top-24">
          <SectionHead index="01" title="Filters" />
          <div className="space-y-6">
            <label className="block">
              <span className="caps mb-1.5 block text-muted">Search the register</span>
              <span className="relative block">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-muted"
                />
                <input
                  className="field pl-8"
                  placeholder="Surname, ID or e-mail"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </span>
            </label>

            <ProgramFilter value={program} onChange={setProgram} />
            <ChoiceGroup label="Standing" options={STATUSES} value={status} onChange={setStatus} />
            <ChoiceGroup label="Year of study" options={YEARS} value={year} onChange={setYear} />

            <div className="flex flex-wrap gap-2 border-t border-rule pt-4">
              <button className="btn btn-ink flex-1" onClick={() => setShowForm((s) => !s)}>
                {showForm ? <X size={13} /> : <Plus size={13} />} New record
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setSearch("");
                  setProgram("All");
                  setStatus("All");
                  setYear("All");
                }}
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* the ledger */}
      <div className="col-span-12 lg:col-span-9">
        <SectionHead
          index="02"
          title="Student register"
          note={`${rows.length} record${rows.length === 1 ? "" : "s"}`}
          action={
            <button
              className="caps text-muted transition-colors hover:text-indigo"
              onClick={() => setSort(sort === "surname" ? "gpa" : "surname")}
            >
              sort: {sort === "surname" ? "surname" : "cum. GPA"} ▾
            </button>
          }
        />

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

        {showForm && <NewRecordForm onDone={() => { setShowForm(false); load(); }} />}

        {loading && !rows.length ? (
          <Loading rows={7} />
        ) : sorted.length === 0 ? (
          <Empty message="No records match the current filter set." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left">
              <thead>
                <tr className="border-b-2 border-ink">
                  <th className="caps py-2 pr-3 text-muted">Student no.</th>
                  <th className="caps py-2 pr-3 text-muted">Name</th>
                  <th className="caps hidden py-2 pr-3 text-muted md:table-cell">Programme</th>
                  <th className="caps py-2 pr-3 text-right text-muted">Yr</th>
                  <th className="caps py-2 pr-3 text-muted">Standing</th>
                  <th className="caps py-2 pr-3 text-right text-muted">GPA</th>
                  <th className="caps hidden py-2 pr-3 text-right text-muted sm:table-cell">Cr.</th>
                  <th className="caps py-2 text-right text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((s, i) => (
                  <motion.tr
                    key={s.id}
                    initial={{ opacity: 0, y: 5 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: Math.min(i * 0.02, 0.3), duration: 0.26 }}
                    className="ledger-row group align-middle"
                  >
                    <td className="py-2.5 pr-3 font-mono text-[12.5px] tnum text-muted">
                      {s.studentNo}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span className="font-display text-[16px] font-semibold leading-tight text-ink">
                        {s.lastName}, {s.firstName}
                      </span>
                      <span className="block text-[12px] text-muted">{s.email}</span>
                    </td>
                    <td className="hidden py-2.5 pr-3 text-[13.5px] text-muted md:table-cell">
                      {s.program}
                      <span className="block text-[12px]">{s.advisor}</span>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono text-sm tnum text-ink">
                      {s.year}
                    </td>
                    <td className="py-2.5 pr-3">
                      <Chip value={s.status} />
                    </td>
                    <td
                      className={`py-2.5 pr-3 text-right font-mono text-sm font-semibold tnum ${
                        s.gpa < 2.5 ? "text-stamp" : "text-indigo"
                      }`}
                    >
                      {s.gpa.toFixed(2)}
                    </td>
                    <td className="hidden py-2.5 pr-3 text-right font-mono text-sm tnum text-muted sm:table-cell">
                      {s.credits}
                    </td>
                    <td className="py-2.5 text-right">
                      <span className="flex items-center justify-end gap-2">
                        {s.stampedOn ? (
                          <ClearedMark date={fmtDate(s.stampedOn)} />
                        ) : (
                          <button
                            className="btn btn-stamp px-2 py-1 text-[10px]"
                            onClick={() => stamp(s)}
                            title="Stamp this record as cleared"
                          >
                            Stamp
                          </button>
                        )}
                        <button
                          className="rounded-[2px] p-1.5 text-muted opacity-0 transition-all hover:bg-stamp/10 hover:text-stamp focus-visible:opacity-100 group-hover:opacity-100"
                          onClick={() => remove(s)}
                          aria-label={`Strike record ${s.studentNo}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------- filters -- */

function ChoiceGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="caps mb-2 text-muted">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`caps rounded-[2px] border px-2 py-1 transition-colors ${
              value === o
                ? "border-indigo bg-indigo text-[#f4f0e5]"
                : "border-rule text-muted hover:border-[#a99e85] hover:text-ink"
            }`}
          >
            {o}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function ProgramFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const options = ["All", ...PROGRAMS];
  return (
    <fieldset>
      <legend className="caps mb-2 text-muted">Programme</legend>
      <div className="space-y-px">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={`flex w-full items-center justify-between gap-2 border-l-2 px-2 py-1 text-left text-[13px] transition-colors ${
              value === o
                ? "border-stamp bg-band/70 text-ink"
                : "border-transparent text-muted hover:border-rule hover:text-ink"
            }`}
          >
            <span className="truncate">{o}</span>
            {value === o && <span className="caps text-stamp">•</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/* --------------------------------------------------------- new record -- */

function NewRecordForm({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const payload = Object.fromEntries(form.entries());
    setBusy(true);
    setError(null);
    try {
      await api("/api/students", { method: "POST", body: JSON.stringify(payload) });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={submit}
      className="mb-8 border border-rule bg-band/40 p-4 md:p-5"
      aria-label="Open a new student record"
    >
      <p className="caps mb-4 text-stamp">Form A-1 · Open a new record</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="block">
          <span className="caps mb-1 block text-muted">First name *</span>
          <input name="firstName" required className="field" placeholder="Amara" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Surname *</span>
          <input name="lastName" required className="field" placeholder="Nwachukwu" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">E-mail</span>
          <input name="email" type="email" className="field" placeholder="a.nwachukwu@meridian.edu" />
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Programme</span>
          <select name="program" className="field" defaultValue={PROGRAMS[0]}>
            {PROGRAMS.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Year of study</span>
          <select name="year" className="field" defaultValue="1">
            {[1, 2, 3, 4].map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="caps mb-1 block text-muted">Advisor</span>
          <input name="advisor" className="field" placeholder="Dr. A. Okafor" />
        </label>
      </div>
      {error && (
        <div className="mt-3">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      <div className="mt-4 flex gap-2">
        <button className="btn btn-ink" disabled={busy} type="submit">
          {busy ? "Filing…" : "File record"}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
