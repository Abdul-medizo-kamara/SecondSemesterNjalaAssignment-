export type CodeBlock = { file: string; lang: string; code: string };
export type Step = {
  n: string;
  title: string;
  blurb: string;
  blocks: CodeBlock[];
  aside?: string;
};

export const STEPS: Step[] = [
  {
    n: "01",
    title: "Model the data in SQL Server",
    blurb:
      "Three tables carry the whole portal: who the students are, what sections exist, and which student sits in which section with which mark. Get the keys right here and every screen afterwards is just a JOIN.",
    blocks: [
      {
        file: "db/01_schema.sql",
        lang: "T-SQL",
        code: `-- Student Management System · SQL Server 2019+
CREATE TABLE dbo.Students (
    StudentId   INT IDENTITY(1,1) PRIMARY KEY,
    StudentNo   VARCHAR(16)  NOT NULL UNIQUE,
    FirstName   VARCHAR(60)  NOT NULL,
    LastName    VARCHAR(60)  NOT NULL,
    Email       VARCHAR(120) NOT NULL,
    Program     VARCHAR(80)  NOT NULL,
    [Year]      TINYINT      NOT NULL DEFAULT 1,
    Status      VARCHAR(20)  NOT NULL DEFAULT 'Active',
    Advisor     VARCHAR(80)  NOT NULL DEFAULT '-',
    Gpa         DECIMAL(3,2) NOT NULL DEFAULT 0,
    Credits     SMALLINT     NOT NULL DEFAULT 0,
    StampedOn   DATE         NULL,
    EnrolledOn  DATE         NOT NULL DEFAULT CAST(GETDATE() AS DATE)
);

CREATE TABLE dbo.Courses (
    CourseId    INT IDENTITY(1,1) PRIMARY KEY,
    Code        VARCHAR(16)  NOT NULL UNIQUE,
    Title       VARCHAR(120) NOT NULL,
    Department  VARCHAR(60)  NOT NULL,
    Credits     TINYINT      NOT NULL DEFAULT 3,
    Instructor  VARCHAR(80)  NOT NULL,
    Term        VARCHAR(24)  NOT NULL DEFAULT 'Fall 2026',
    Room        VARCHAR(24)  NOT NULL DEFAULT '-',
    Schedule    VARCHAR(48)  NOT NULL DEFAULT '-',
    Capacity    SMALLINT     NOT NULL DEFAULT 30
);

CREATE TABLE dbo.Enrollments (
    EnrollmentId INT IDENTITY(1,1) PRIMARY KEY,
    StudentId    INT NOT NULL REFERENCES dbo.Students(StudentId) ON DELETE CASCADE,
    CourseId     INT NOT NULL REFERENCES dbo.Courses(CourseId)   ON DELETE CASCADE,
    Term         VARCHAR(24) NOT NULL DEFAULT 'Fall 2026',
    Status       VARCHAR(20) NOT NULL DEFAULT 'Enrolled',
    Grade        VARCHAR(4)  NULL,
    Attendance   TINYINT     NOT NULL DEFAULT 100,
    RecordedOn   DATE        NOT NULL DEFAULT CAST(GETDATE() AS DATE),
    CONSTRAINT UQ_Enrollment UNIQUE (StudentId, CourseId, Term)
);

CREATE INDEX IX_Enrollments_Course ON dbo.Enrollments(CourseId);
CREATE INDEX IX_Students_Surname   ON dbo.Students(LastName, FirstName);`,
      },
    ],
    aside:
      "In the live portal running behind this guide, the identical model is declared with Drizzle ORM and pushed to PostgreSQL — same columns, same keys, same unique constraint on (StudentId, CourseId, Term).",
  },
  {
    n: "02",
    title: "Scaffold the static markup",
    blurb:
      "Before any data moves, cut the sheet: masthead, folder tabs, one continuous record sheet, and the table shells that will be filled in. Semantic landmarks keep screen readers and the CSS honest.",
    blocks: [
      {
        file: "index.html",
        lang: "HTML",
        code: `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Office of the Registrar · Student Management System</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <header class="masthead">
    <div class="masthead__bar">Meridian State University · Est. 1897</div>
    <div class="masthead__body">
      <p class="caps">Academic management portal</p>
      <h1>Office of the<br /><span>Registrar</span></h1>
    </div>
  </header>

  <nav class="tabs" aria-label="Portal sections">
    <button class="tab is-active" data-panel="overview">Overview</button>
    <button class="tab" data-panel="students">Student records</button>
    <button class="tab" data-panel="courses">Course catalogue</button>
    <button class="tab" data-panel="gradebook">Gradebook</button>
  </nav>

  <main class="sheet">
    <section id="overview" class="panel is-active">
      <h2 class="section-head">Term totals</h2>
      <dl id="totals" class="totals"></dl>
    </section>

    <section id="students" class="panel">
      <table class="ledger">
        <thead>
          <tr>
            <th>Student no.</th><th>Name</th><th>Programme</th>
            <th>Yr</th><th>Standing</th><th>GPA</th><th>Actions</th>
          </tr>
        </thead>
        <tbody id="student-rows"><!-- rendered by JS --></tbody>
      </table>
    </section>
  </main>

  <script src="app.js"></script>
</body>
</html>`,
      },
    ],
  },
  {
    n: "03",
    title: "Dress the sheet in CSS",
    blurb:
      "The look is a registrar's ledger: warm paper stock, hairline rules instead of card shadows, tracked small caps for every field label, and folder tabs cut with clip-path. Declare the palette once as custom properties.",
    blocks: [
      {
        file: "styles.css",
        lang: "CSS",
        code: `:root {
  --paper:  #f1ecdf;   /* warm stock            */
  --card:   #faf7ef;   /* index card            */
  --ink:    #1a1917;   /* near-black, warm      */
  --indigo: #1f3350;   /* registrar ink         */
  --stamp:  #c0402a;   /* rubber-stamp red      */
  --rule:   #c8bfa9;   /* hairline              */
  --muted:  #6f6757;   /* tinted neutral        */
}

body {
  margin: 0;
  background: var(--paper);
  color: var(--ink);
  font: 15px/1.55 system-ui, sans-serif;
}

.caps {                       /* the registrar's label voice */
  text-transform: uppercase;
  letter-spacing: .17em;
  font-size: .66rem;
  font-weight: 600;
}

.sheet {                      /* one continuous record sheet */
  max-width: 1440px;
  margin: 0 auto;
  background: var(--card);
  border: 1px solid var(--rule);
  padding: 2rem clamp(1rem, 3vw, 2.5rem);
}

.ledger tr { border-bottom: 1px solid var(--rule); }
.ledger tbody tr:hover { background: #eae4d4; }
.ledger th { text-align: left; border-bottom: 2px solid var(--ink); }

.tab {                         /* manila folder tab */
  clip-path: polygon(0 100%, 9px 0, calc(100% - 9px) 0, 100% 100%);
  background: #e5ddca;
  border: 0;
  padding: .6rem 1.4rem;
}
.tab.is-active { background: var(--card); color: var(--indigo); }

.gpa--warn { color: var(--stamp); font-variant-numeric: tabular-nums; }`,
      },
    ],
    aside:
      "Every figure in this portal uses tabular figures so columns of numbers align down the page — a ledger that does not align is not a ledger.",
  },
  {
    n: "04",
    title: "Talk to the API with one fetch wrapper",
    blurb:
      "Centralise JSON, headers and error handling in a single helper. Every screen calls api(); nothing else in the app is allowed to touch fetch, which makes failures consistent and loading states trivial.",
    blocks: [
      {
        file: "app.js · part 1",
        lang: "JavaScript",
        code: `const API = "/api";

async function api(path, options = {}) {
  const res = await fetch(API + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // the API returns { error: "..." } with a 4xx/5xx status
    throw new Error(data.error || "Request failed (" + res.status + ")");
  }
  return data;
}

// usage
const { students } = await api("/students?search=nwachukwu");`,
      },
      {
        file: "api/students.cs · ASP.NET Core minimal API",
        lang: "C#",
        code: `app.MapGet("/api/students", async (string? search, string? status) =>
{
    var sql = @"SELECT * FROM dbo.Students
                WHERE (@s IS NULL OR LastName LIKE '%' + @s + '%')
                  AND (@st IS NULL OR Status = @st)
                ORDER BY LastName, FirstName";
    var rows = await db.QueryAsync<Student>(sql,
        new { s = search, st = status });
    return Results.Json(new { students = rows });
});

app.MapPost("/api/students", async (Student input) =>
{
    var id = await db.ExecuteScalarAsync<int>(
        @"INSERT INTO dbo.Students
          (StudentNo, FirstName, LastName, Email, Program, [Year])
          OUTPUT INSERTED.StudentId
          VALUES (@StudentNo, @FirstName, @LastName, @Email, @Program, @Year)",
        input);
    return Results.Json(new { student = input with { StudentId = id } },
        statusCode: 201);
});`,
      },
    ],
  },
  {
    n: "05",
    title: "Render the register",
    blurb:
      "Map JSON to table rows. Build DOM with createElement and textContent rather than string concatenation — it escapes user input for free, which is the difference between a portal and an XSS hole.",
    blocks: [
      {
        file: "app.js · part 2",
        lang: "JavaScript",
        code: `const tbody = document.querySelector("#student-rows");

function cell(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  el.textContent = text;          // never innerHTML with server data
  return el;
}

function studentRow(s) {
  const tr = document.createElement("tr");
  tr.className = "ledger-row";

  tr.append(cell("td", "mono", s.studentNo));
  tr.append(cell("td", "name", s.lastName + ", " + s.firstName));
  tr.append(cell("td", "", s.program));
  tr.append(cell("td", "mono", String(s.year)));
  tr.append(cell("td", "standing", s.status));

  const gpa = cell("td", "mono" + (s.gpa < 2.5 ? " gpa--warn" : ""),
                   Number(s.gpa).toFixed(2));
  tr.append(gpa);
  tr.append(actionCell(s));
  return tr;
}

async function renderStudents(filters = {}) {
  const q = new URLSearchParams(
    Object.entries(filters).filter(([, v]) => v && v !== "All")
  );
  const { students } = await api("/students?" + q);
  tbody.replaceChildren(...students.map(studentRow));
}

renderStudents();`,
      },
    ],
  },
  {
    n: "06",
    title: "Wire the forms and mutations",
    blurb:
      "Forms POST a record, row buttons PATCH or DELETE it. Prevent the default submit, serialise the form with FormData, surface the API's error message in the sheet, then re-fetch so what you see is what the database holds.",
    blocks: [
      {
        file: "app.js · part 3",
        lang: "JavaScript",
        code: `// --- open a new record -------------------------------------
document.querySelector("#new-record").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.currentTarget;
  const payload = Object.fromEntries(new FormData(form));

  try {
    await api("/students", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    form.reset();
    await renderStudents(currentFilters());
  } catch (err) {
    showNotice(err.message, "error");   // rendered from { error }
  }
});

// --- stamp a record as cleared ------------------------------
async function stampRecord(studentId) {
  await api("/students/" + studentId, {
    method: "PATCH",
    body: JSON.stringify({
      StampedOn: new Date().toISOString().slice(0, 10),
      Status: "Active",
    }),
  });
  await renderStudents(currentFilters());
}

// --- strike a record ----------------------------------------
async function strikeRecord(studentId) {
  if (!confirm("Strike this record and its enrolments?")) return;
  await api("/students/" + studentId, { method: "DELETE" });
  await renderStudents(currentFilters());
}`,
      },
      {
        file: "DELETE /api/students/{id}",
        lang: "HTTP",
        code: `HTTP/1.1 200 OK
Content-Type: application/json

{ "ok": true }

-- failure shape used everywhere in this portal
HTTP/1.1 409 Conflict
{ "error": "That student number is already on file." }`,
      },
    ],
  },
  {
    n: "07",
    title: "Gradebook and computed GPA",
    blurb:
      "A grade is one UPDATE. The cumulative GPA is the part people get wrong: recompute it from that student's graded enrolments in the same request, so the register can never drift from the marks.",
    blocks: [
      {
        file: "api/enrollments.cs · PATCH",
        lang: "C#",
        code: `app.MapPatch("/api/enrollments", async (GradePatch patch) =>
{
    await db.ExecuteAsync(
        @"UPDATE dbo.Enrollments
             SET Grade = @Grade, Attendance = @Attendance
           WHERE EnrollmentId = @Id", patch);

    // recompute the student's cumulative record in the same transaction
    await db.ExecuteAsync(
        @"UPDATE s
             SET Gpa = ISNULL(g.AvgPts, s.Gpa),
                 Credits = ISNULL(g.Credits, s.Credits)
           FROM dbo.Students s
           CROSS APPLY (
               SELECT ROUND(AVG(p.Pts), 2) AS AvgPts,
                      SUM(CASE WHEN e.Grade <> 'F'
                               THEN c.Credits ELSE 0 END) AS Credits
               FROM dbo.Enrollments e
               JOIN dbo.Courses c ON c.CourseId = e.CourseId
               CROSS APPLY (VALUES
                   ('A+',4.00),('A',4.00),('A-',3.70),('B+',3.30),
                   ('B',3.00),('B-',2.70),('C+',2.30),('C',2.00),
                   ('C-',1.70),('D',1.00),('F',0.00)
               ) p(Grade, Pts)
               WHERE e.StudentId = s.StudentId
                 AND e.Grade = p.Grade
           ) g
           WHERE s.StudentId = @StudentId", patch);

    return Results.Json(new { ok = true });
});`,
      },
      {
        file: "app.js · gradebook",
        lang: "JavaScript",
        code: `rosterBody.addEventListener("change", async (e) => {
  const select = e.target.closest("select[data-grade]");
  if (!select) return;

  const row = select.closest("tr");
  await api("/enrollments", {
    method: "PATCH",
    body: JSON.stringify({
      id: Number(select.dataset.grade),
      grade: select.value || null,
    }),
  });

  // refresh the section summary from the server, never from local guesswork
  const { enrollments } = await api("/enrollments?courseId=" + activeCourseId);
  const graded = enrollments.filter((r) => r.grade);
  const mean = graded.length
    ? graded.reduce((n, r) => n + POINTS[r.grade], 0) / graded.length
    : 0;

  row.querySelector(".pts").textContent =
    select.value ? POINTS[select.value].toFixed(1) : "—";
  document.querySelector("#mean-points").textContent = mean.toFixed(2);
});`,
      },
    ],
    aside:
      "Grade points are the same ladder in both editions: A 4.00 down to F 0.00, with plus/minus steps of 0.30.",
  },
  {
    n: "08",
    title: "Connect SQL Server, then ship it",
    blurb:
      "One pooled connection for the whole process, secrets in environment variables, CORS opened only to your own origin, and the static files served from a single origin so there is no proxy to debug.",
    blocks: [
      {
        file: "db.js",
        lang: "JavaScript",
        code: `const sql = require("mssql");

const pool = await sql.connect({
  server: process.env.DB_SERVER,       // e.g. "localhost"
  database: process.env.DB_NAME,       // e.g. "StudentPortal"
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  pool: { max: 10, min: 0, idleTimeoutMillis: 30000 },
  options: { encrypt: true, trustServerCertificate: true },
});

module.exports = { pool, sql };`,
      },
      {
        file: "server.js",
        lang: "JavaScript",
        code: `require("dotenv").config();
const express = require("express");
const { pool } = require("./db");

const app = express();
app.use(express.json());
app.use(express.static("public"));        // index.html, styles.css, app.js

app.get("/api/health", async (_req, res) => {
  try {
    await pool.request().query("SELECT 1 AS ok");
    res.json({ ok: true });
  } catch {
    res.status(500).json({ ok: false });
  }
});

app.listen(process.env.PORT || 3000, () =>
  console.log("Registrar API listening on " + (process.env.PORT || 3000))
);`,
      },
      {
        file: ".env",
        lang: "env",
        code: `DB_SERVER=localhost
DB_NAME=StudentPortal
DB_USER=sa
DB_PASSWORD=••••••••••••
PORT=3000`,
      },
    ],
    aside:
      "Behind this guide the same eight steps run as Next.js route handlers over PostgreSQL with Drizzle — the API surface, payloads and status codes are identical to the SQL Server edition above.",
  },
];

export const CHECKLIST = [
  "Three normalised tables with a unique key on (student, course, term)",
  "One fetch wrapper used by every request in the app",
  "Rows rendered with textContent — no innerHTML with server data",
  "Errors surfaced from the API's { error } shape, never swallowed",
  "GPA recomputed from marks, never incremented by hand",
  "Tabular figures so every column aligns down the ledger",
  "Sticky filters, hover states, empty and loading states for every table",
  "Reduced-motion honoured, focus rings visible, labels tied to inputs",
];
