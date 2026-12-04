import {
  date,
  index,
  integer,
  pgTable,
  real,
  serial,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";

/**
 * Academic management portal — data model.
 *
 * In the SQL Server version of this tutorial these three tables are created with
 * T-SQL (`CREATE TABLE dbo.Students ...`). Here the identical model is declared
 * with Drizzle so `npx drizzle-kit push` can materialise it on PostgreSQL.
 */

export const students = pgTable(
  "students",
  {
    id: serial("id").primaryKey(),
    studentNo: varchar("student_no", { length: 16 }).notNull().unique(),
    firstName: varchar("first_name", { length: 60 }).notNull(),
    lastName: varchar("last_name", { length: 60 }).notNull(),
    email: varchar("email", { length: 120 }).notNull(),
    program: varchar("program", { length: 80 }).notNull(),
    year: integer("year").notNull().default(1),
    status: varchar("status", { length: 20 }).notNull().default("Active"),
    advisor: varchar("advisor", { length: 80 }).notNull().default("—"),
    gpa: real("gpa").notNull().default(0),
    credits: integer("credits").notNull().default(0),
    stampedOn: date("stamped_on"),
    enrolledOn: date("enrolled_on").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("students_no_idx").on(t.studentNo)],
);

export const courses = pgTable(
  "courses",
  {
    id: serial("id").primaryKey(),
    code: varchar("code", { length: 16 }).notNull().unique(),
    title: varchar("title", { length: 120 }).notNull(),
    department: varchar("department", { length: 60 }).notNull(),
    credits: integer("credits").notNull().default(3),
    instructor: varchar("instructor", { length: 80 }).notNull(),
    term: varchar("term", { length: 24 }).notNull().default("Fall 2026"),
    room: varchar("room", { length: 24 }).notNull().default("—"),
    schedule: varchar("schedule", { length: 48 }).notNull().default("—"),
    capacity: integer("capacity").notNull().default(30),
  },
  (t) => [uniqueIndex("courses_code_idx").on(t.code)],
);

export const enrollments = pgTable(
  "enrollments",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    courseId: integer("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    term: varchar("term", { length: 24 }).notNull().default("Fall 2026"),
    status: varchar("status", { length: 20 }).notNull().default("Enrolled"),
    grade: varchar("grade", { length: 4 }),
    attendance: integer("attendance").notNull().default(100),
    recordedOn: date("recorded_on").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("enrollments_unique_idx").on(t.studentId, t.courseId, t.term),
    index("enrollments_course_idx").on(t.courseId),
  ],
);

export type Student = typeof students.$inferSelect;
export type Course = typeof courses.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
