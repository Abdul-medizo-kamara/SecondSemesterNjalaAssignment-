"use client";

import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, BookOpen } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { RegistrarStamp } from "./Stamp";
import CoursesPanel from "./CoursesPanel";
import GradebookPanel from "./GradebookPanel";
import StudentsPanel from "./StudentsPanel";
import { Chip, Loading, SectionHead, api, fmtDate, type Stats } from "./ui";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "students", label: "Student records" },
  { id: "courses", label: "Course catalogue" },
  { id: "gradebook", label: "Gradebook" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export default function Portal() {
  const [tab, setTab] = useState<TabId>("overview");

  return (
    <div className="min-h-screen">
      <Masthead />

      <nav
        className="sticky top-0 z-40 mx-auto -mt-px w-full max-w-[1440px] bg-paper/95 backdrop-blur-sm"
        aria-label="Portal sections"
      >
        <div className="flex items-end gap-[3px] border-b border-rule px-4 pt-3 md:px-8">
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                aria-current={active ? "page" : undefined}
                className={`tab-cut relative -mb-px px-4 pt-2.5 pb-2 transition-colors md:px-6 ${
                  active
                    ? "z-10 bg-card text-indigo"
                    : "bg-band/80 text-muted hover:bg-band hover:text-ink"
                }`}
              >
                <span className="caps">{t.label}</span>
                {active && (
                  <span className="absolute inset-x-3 top-1 h-px bg-stamp/70" aria-hidden />
                )}
              </button>
            );
          })}
          <Link
            href="/guide"
            className="caps ml-auto hidden items-center gap-1.5 pb-2 text-muted transition-colors hover:text-stamp sm:inline-flex"
          >
            Build guide <ArrowUpRight size={13} strokeWidth={2.2} />
          </Link>
        </div>
      </nav>

      <main className="mx-auto w-full max-w-[1440px] px-4 pb-20 md:px-8">
        <div className="border-x border-b border-rule bg-card px-4 py-7 shadow-[0_18px_40px_-32px_rgba(26,25,23,0.55)] md:px-9 md:py-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {tab === "overview" && <Overview />}
              {tab === "students" && <StudentsPanel />}
              {tab === "courses" && <CoursesPanel />}
              {tab === "gradebook" && <GradebookPanel />}
            </motion.div>
          </AnimatePresence>
        </div>

        <Colophon />
      </main>
    </div>
  );
}

/* ------------------------------------------------------------- masthead -- */

function Masthead() {
  const [issued, setIssued] = useState("");
  useEffect(() => {
    setIssued(
      new Date()
        .toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
        .toUpperCase(),
    );
  }, []);

  return (
    <header className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-indigo px-3 py-1.5 text-[#e9e3d4]">
        <span className="caps">Meridian State University · Est. 1897</span>
        <span className="caps flex items-center gap-2">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-stamp" aria-hidden />
          Term Fall 2026 · Session 2026/27
        </span>
        <span className="caps hidden md:inline">Registrar on duty — R. Okonkwo</span>
      </div>

      <div className="grid grid-cols-12 items-start gap-6 border-b-[3px] border-ink pb-6 pt-7">
        <div className="col-span-12 lg:col-span-8">
          <p className="caps mb-4 text-stamp">Academic management portal</p>
          <h1 className="font-display text-[clamp(2.5rem,6.4vw,5.2rem)] font-black leading-[0.9] tracking-[-0.035em] text-ink">
            Office of the
            <br />
            <span className="text-indigo">Registrar</span>
          </h1>
          <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-muted">
            One continuous ledger for student records, the course catalogue, seat
            availability and the gradebook — every figure on this sheet is read live
            from the database through a REST API.
          </p>
        </div>

        <div className="col-span-12 flex items-start justify-between gap-6 lg:col-span-4 lg:justify-end">
          <dl className="hidden shrink-0 text-right sm:block">
            <dt className="caps text-muted">Sheet no.</dt>
            <dd className="font-mono text-sm tnum text-ink">MSU/REG/2026-114</dd>
            <dt className="caps mt-3 text-muted">Issued</dt>
            <dd className="font-mono text-sm tnum text-ink">{issued || "—"}</dd>
            <dt className="caps mt-3 text-muted">Revision</dt>
            <dd className="font-mono text-sm tnum text-ink">04 · INTERNAL</dd>
          </dl>
          <RegistrarStamp size={148} />
        </div>
      </div>
    </header>
  );
}

/* -------------------------------------------------------------- overview -- */

function Overview() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api<Stats>("/api/stats")
      .then(setStats)
      .catch((e: Error) => setError(e.message));
  }, []);

  const totals: Array<[string, string, string]> = stats
    ? [
        ["Active students", String(stats.activeStudents), `${stats.totalStudents} on file · ${stats.programs} programmes`],
        ["Sections running", String(stats.sections), `${stats.seats} seats published`],
        ["Credit hours in session", String(stats.creditHours), `${stats.enrollments} enrolments`],
        ["Mean cumulative GPA", stats.avgGpa.toFixed(2), "scale 4.00"],
        ["Mean attendance", `${stats.attendance}%`, "recorded this term"],
      ]
    : [];

  return (
    <div className="grid grid-cols-12 gap-x-10 gap-y-10">
      {/* left: the ledger proper */}
      <div className="col-span-12 lg:col-span-7">
        <SectionHead index="01" title="Term totals" note="read live · Fall 2026" />

        {error && <p className="caps text-stamp">{error}</p>}
        {!stats && !error && <Loading rows={6} />}

        {stats && (
          <div className="mb-10">
            <div className="flex items-end justify-between gap-6 border-b border-rule py-4">
              <div>
                <p className="caps text-muted">Seats filled</p>
                <p className="mt-1 max-w-xs text-[13px] leading-snug text-muted">
                  {stats.seatsFilled} of {stats.seats} published seats across{" "}
                  {stats.sections} sections.
                </p>
              </div>
              <p className="font-mono text-[clamp(3rem,7vw,4.6rem)] font-medium leading-[0.85] tnum text-indigo">
                {stats.seatsPercent}
                <span className="text-[0.4em] align-super">%</span>
              </p>
            </div>

            <dl>
              {totals.map(([label, value, note], i) => (
                <motion.div
                  key={label}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 * i, duration: 0.3 }}
                  className="flex items-baseline justify-between gap-4 border-b border-rule py-3"
                >
                  <div>
                    <dt className="caps text-ink">{label}</dt>
                    <dd className="mt-0.5 text-[12.5px] text-muted">{note}</dd>
                  </div>
                  <dd className="font-mono text-[1.75rem] leading-none tnum text-ink">
                    {value}
                  </dd>
                </motion.div>
              ))}
            </dl>
          </div>
        )}

        <SectionHead index="02" title="Recent activity" note="last 9 entries" />
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="caps py-2 pr-3 text-muted">Date</th>
                <th className="caps py-2 pr-3 text-muted">Student</th>
                <th className="caps py-2 pr-3 text-muted">Section</th>
                <th className="caps py-2 text-right text-muted">Mark</th>
              </tr>
            </thead>
            <tbody>
              {!stats &&
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="border-b border-rule">
                    <td colSpan={4} className="py-3">
                      <div className="h-3 w-full animate-pulse bg-band" />
                    </td>
                  </tr>
                ))}
              {stats?.recent.map((r, i) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.03 * i, duration: 0.28 }}
                  className="ledger-row align-baseline"
                >
                  <td className="py-2.5 pr-3 font-mono text-xs tnum text-muted">
                    {fmtDate(r.recordedOn)}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="font-display text-[15px] font-semibold text-ink">
                      {r.name}
                    </span>
                    <span className="ml-2 font-mono text-[11px] tnum text-muted">
                      {r.studentNo}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="font-mono text-xs font-medium text-indigo">{r.code}</span>
                    <span className="ml-2 hidden text-[13px] text-muted sm:inline">
                      {r.title}
                    </span>
                  </td>
                  <td className="py-2.5 text-right">
                    {r.grade ? (
                      <span className="font-mono text-sm font-semibold tnum text-stamp">
                        {r.grade}
                      </span>
                    ) : (
                      <span className="caps text-muted">Enrolled</span>
                    )}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* right rail: evidence and pressure points */}
      <aside className="col-span-12 lg:col-span-5">
        <figure className="mb-8">
          <div className="relative overflow-hidden border border-rule">
            <img
              src="images/ledger.jpg"
              alt="The registrar's ledger open on a desk beside a fountain pen and rubber stamp"
              className="h-64 w-full object-cover md:h-72"
              style={{ filter: "saturate(0.82) contrast(1.03)" }}
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(190deg, rgba(31,51,80,0.16) 0%, rgba(241,236,223,0) 42%, rgba(241,236,223,0.88) 100%)",
              }}
            />
            <figcaption className="absolute inset-x-0 bottom-0 p-4">
              <p className="font-display text-[17px] font-semibold italic leading-tight text-ink">
                “Every record begins as a single line in the ledger.”
              </p>
            </figcaption>
          </div>
          <p className="caps mt-2 text-muted">
            Fig. 1 — Fall 2026 ledger, entries currently open
          </p>
        </figure>

        <div className="mb-8 border border-rule bg-band/45 p-4">
          <p className="caps mb-2 text-stamp">Registrar&apos;s note</p>
          <p className="font-display text-[16.5px] leading-relaxed italic text-ink">
            Sections at or above 90% capacity close to new enrolment without
            override. Students on probation require an advisor&apos;s countersignature
            before the add deadline on 4 October.
          </p>
          <p className="caps mt-3 text-muted">— R. Okonkwo, University Registrar</p>
        </div>

        <SectionHead index="03" title="Sections at pressure" note="seats taken" />
        <ul>
          {stats?.capacity.map((c) => {
            const pct = Math.min(100, Math.round((c.enrolled / c.capacity) * 100));
            return (
              <li key={c.id} className="border-b border-rule py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-mono text-xs font-semibold text-indigo">{c.code}</span>
                  <span className="flex-1 truncate px-2 text-[13.5px] text-ink">
                    {c.title}
                  </span>
                  <span className="font-mono text-xs tnum text-muted">
                    {c.enrolled}/{c.capacity}
                  </span>
                </div>
                <div className="relative mt-2 h-2.5 w-full border border-rule bg-[#efe9db]">
                  <div
                    className={`absolute inset-y-0 left-0 ${pct >= 100 ? "bg-stamp" : "bg-indigo"}`}
                    style={{ width: `${pct}%` }}
                  />
                  <div
                    className="absolute inset-0"
                    style={{
                      backgroundImage:
                        "repeating-linear-gradient(90deg, transparent 0 6px, rgba(26,25,23,0.32) 6px 7px)",
                    }}
                  />
                </div>
              </li>
            );
          })}
          {!stats && <Loading rows={4} />}
        </ul>

        <Link
          href="/guide"
          className="btn btn-ghost mt-6 w-full"
        >
          <BookOpen size={14} strokeWidth={2} /> Read the build guide
        </Link>
      </aside>
    </div>
  );
}

/* -------------------------------------------------------------- colophon -- */

function Colophon() {
  return (
    <footer className="mx-auto mt-8 flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-4 border-t border-rule px-1 pt-5">
      <p className="caps text-muted">
        Meridian State University · Office of the Registrar · Record sheet MSU/REG/2026-114
      </p>
      <p className="caps text-muted">
        HTML · CSS · JavaScript against a SQL Server-style REST API
      </p>
      <div className="flex gap-3">
        <Chip value="Active" />
        <Chip value="Probation" />
        <Chip value="On Leave" />
      </div>
    </footer>
  );
}
