"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CHECKLIST, STEPS, type CodeBlock } from "@/components/guide-steps";

export default function GuidePage() {
  const [active, setActive] = useState("01");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible?.target.id) setActive(visible.target.id.replace("step-", ""));
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 },
    );
    STEPS.forEach((s) => {
      const el = document.getElementById(`step-${s.n}`);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="min-h-screen">
      <div className="mx-auto w-full max-w-[1440px] px-4 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1 bg-indigo px-3 py-1.5 text-[#e9e3d4]">
          <span className="caps">Meridian State University · Est. 1897</span>
          <span className="caps">Frontend build guide · Rev. 04</span>
          <Link href="/" className="caps text-[#e9e3d4] underline-offset-4 hover:underline">
            ← Back to the portal
          </Link>
        </div>

        {/* title band */}
        <header className="relative mt-4 overflow-hidden border border-rule">
          <img
            src="images/quad.jpg"
            alt="Risograph print of the Meridian State University quadrangle"
            className="h-[46vh] min-h-[300px] w-full object-cover"
            style={{ filter: "saturate(0.9)" }}
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(96deg, rgba(241,236,223,0.96) 0%, rgba(241,236,223,0.86) 34%, rgba(241,236,223,0.15) 72%, rgba(31,51,80,0.25) 100%)",
            }}
          />
          <div className="absolute inset-0 flex flex-col justify-center px-5 md:px-10">
            <p className="caps mb-3 text-stamp">
              Step-by-step frontend build guide
            </p>
            <h1 className="max-w-3xl font-display text-[clamp(2rem,5vw,4rem)] font-black leading-[0.94] tracking-[-0.03em] text-ink">
              Student Management
              <br />
              System, from <span className="text-indigo">empty file</span>
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-muted">
              Eight steps in HTML, CSS and JavaScript against a SQL Server API —
              the same build that produced the live portal two clicks away.
            </p>
          </div>
        </header>

        <div className="grid grid-cols-12 gap-x-10 gap-y-10 pb-24 pt-10">
          {/* sticky index */}
          <nav className="col-span-12 lg:col-span-3" aria-label="Guide steps">
            <div className="lg:sticky lg:top-8">
              <p className="caps mb-3 border-b-2 border-ink pb-2 text-ink">Contents</p>
              <ol className="space-y-px">
                {STEPS.map((s) => (
                  <li key={s.n}>
                    <a
                      href={`#step-${s.n}`}
                      className={`flex items-baseline gap-3 border-l-2 py-1.5 pl-2 pr-1 transition-colors ${
                        active === s.n
                          ? "border-stamp bg-band/70 text-ink"
                          : "border-transparent text-muted hover:border-rule hover:text-ink"
                      }`}
                    >
                      <span className="font-mono text-[11px] tnum text-stamp">{s.n}</span>
                      <span className="text-[13.5px] leading-snug">{s.title}</span>
                    </a>
                  </li>
                ))}
              </ol>

              <div className="mt-6 border border-rule bg-band/45 p-3">
                <p className="caps mb-2 text-stamp">Stack</p>
                <ul className="space-y-1 font-mono text-[12px] text-muted">
                  <li>HTML5 · semantic landmarks</li>
                  <li>CSS · custom properties, grid</li>
                  <li>JavaScript · ES2022, fetch</li>
                  <li>SQL Server · T-SQL, mssql</li>
                  <li>Express · static + REST</li>
                </ul>
              </div>

              <Link href="/" className="btn btn-ink mt-5 w-full">
                Open the live portal
              </Link>
            </div>
          </nav>

          {/* the steps */}
          <article className="col-span-12 lg:col-span-9">
            <div className="mb-12 border-y border-rule py-5">
              <p className="caps mb-3 text-muted">What you will build</p>
              <pre className="overflow-x-auto font-mono text-[12.5px] leading-relaxed text-ink">
{`student-portal/
├── public/
│   ├── index.html        · masthead, tabs, table shells
│   ├── styles.css        · paper, rules, folder tabs
│   └── app.js            · api(), render, forms, gradebook
├── db/
│   ├── 01_schema.sql     · Students · Courses · Enrollments
│   └── 02_seed.sql       · sample register for the tutorial
├── api/
│   └── routes.js         · REST over the pooled connection
├── server.js             · express.static + JSON API
└── .env                  · DB_SERVER, DB_NAME, credentials`}
              </pre>
            </div>

            {STEPS.map((s) => (
              <section
                key={s.n}
                id={`step-${s.n}`}
                className="scroll-mt-24 border-b border-rule pb-12 pt-6 first:pt-0"
              >
                <div className="grid grid-cols-12 gap-x-6">
                  <div className="col-span-12 mb-3 md:col-span-2 md:mb-0">
                    <span className="font-display text-[clamp(2.4rem,5vw,3.6rem)] font-black leading-none tracking-tighter text-indigo/30">
                      {s.n}
                    </span>
                  </div>
                  <div className="col-span-12 md:col-span-10">
                    <h2 className="font-display text-[clamp(1.5rem,2.6vw,2.1rem)] font-semibold leading-tight tracking-tight text-ink">
                      {s.title}
                    </h2>
                    <p className="mt-3 max-w-2xl text-[15.5px] leading-relaxed text-muted">
                      {s.blurb}
                    </p>

                    {s.aside && (
                      <p className="mt-4 border-l-2 border-stamp py-1 pl-4 text-[14px] italic leading-relaxed text-ink">
                        {s.aside}
                      </p>
                    )}

                    <div className="mt-6 space-y-5">
                      {s.blocks.map((b) => (
                        <CodeListing key={b.file} block={b} />
                      ))}
                    </div>
                  </div>
                </div>
              </section>
            ))}

            {/* checklist */}
            <section className="pt-12">
              <div className="mb-5 flex items-end justify-between border-b-2 border-ink pb-2">
                <h2 className="font-display text-[1.55rem] font-semibold leading-none text-ink">
                  Before you call it finished
                </h2>
                <span className="caps text-stamp">Sign-off</span>
              </div>
              <ul className="grid gap-x-8 gap-y-2 md:grid-cols-2">
                {CHECKLIST.map((c) => (
                  <li
                    key={c}
                    className="flex items-start gap-3 border-b border-rule py-2 text-[14.5px] text-ink"
                  >
                    <span className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center border border-indigo font-mono text-[10px] text-indigo">
                      ✓
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
              <Link href="/" className="btn btn-ink mt-8">
                Open the live portal
              </Link>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}

function CodeListing({ block }: { block: CodeBlock }) {
  return (
    <figure className="overflow-hidden border border-ink shadow-[0_14px_30px_-26px_rgba(26,25,23,0.8)]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-[#2c3542] bg-[#11161d] px-3 py-1.5">
        <span className="truncate font-mono text-[11.5px] text-[#c9c1ad]">{block.file}</span>
        <span className="caps shrink-0 text-[#e0765c]">{block.lang}</span>
      </figcaption>
      <pre className="overflow-x-auto bg-[#171e29] px-4 py-3.5 font-mono text-[12.5px] leading-[1.65] text-[#e7e1d2]">
        {block.code.split("\n").map((line, i) => {
          const t = line.trimStart();
          const comment =
            t.startsWith("--") ||
            t.startsWith("//") ||
            t.startsWith("#") ||
            t.startsWith("/*") ||
            t.startsWith("*") ||
            t.startsWith("<!--");
          return (
            <div
              key={i}
              className={comment ? "text-[#8fa3bd]" : undefined}
              style={{ minHeight: "1.65em" }}
            >
              {line || " "}
            </div>
          );
        })}
      </pre>
    </figure>
  );
}
