import { and, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { students } from "@/db/schema";
import { ensureSeeded } from "@/db/records";

export const dynamic = "force-dynamic";

/** GET /api/students?search=&program=&status=&year= — registrar roster query. */
export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search")?.trim();
  const program = searchParams.get("program");
  const status = searchParams.get("status");
  const year = searchParams.get("year");

  const filters = [
    program && program !== "All" ? eq(students.program, program) : undefined,
    status && status !== "All" ? eq(students.status, status) : undefined,
    year && year !== "All"
      ? eq(students.year, Number(year))
      : undefined,
    search
      ? or(
          ilike(students.firstName, `%${search}%`),
          ilike(students.lastName, `%${search}%`),
          ilike(students.studentNo, `%${search}%`),
          ilike(students.email, `%${search}%`),
        )
      : undefined,
  ].filter(Boolean);

  const rows = await db
    .select()
    .from(students)
    .where(and(...filters))
    .orderBy(students.lastName, students.firstName);

  return Response.json({ students: rows, count: rows.length });
}

/** POST /api/students — open a new student record. */
export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json();
  const first = String(body.firstName ?? "").trim();
  const last = String(body.lastName ?? "").trim();
  if (!first || !last) {
    return Response.json({ error: "First and last name are required." }, { status: 400 });
  }

  const [{ n }] = await db
    .select({ n: sql<number>`coalesce(max(id), 0)::int` })
    .from(students);

  const record = {
    studentNo: body.studentNo || `MSU-${String(240100 + (Number(n) + 1) * 7).padStart(6, "0")}`,
    firstName: first,
    lastName: last,
    email: body.email || `${first.toLowerCase()}.${last.toLowerCase()}@meridian.edu`,
    program: body.program || "Undeclared",
    year: Number(body.year) || 1,
    status: body.status || "Active",
    advisor: body.advisor || "Unassigned",
    gpa: 0,
    credits: 0,
    enrolledOn: new Date().toISOString().slice(0, 10),
  };

  const [created] = await db
    .insert(students)
    .values(record)
    .onConflictDoNothing()
    .returning();

  if (!created) {
    return Response.json({ error: "That student number is already on file." }, { status: 409 });
  }
  return Response.json({ student: created }, { status: 201 });
}
