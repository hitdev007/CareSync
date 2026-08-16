import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, decimal, boolean, jsonb, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Session storage table for Replit Auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// User storage table for Replit Auth
export const users = pgTable("users", {
  id: varchar("id").primaryKey(),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  role: varchar("role", { length: 20 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const patients = pgTable("patients", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  dateOfBirth: text("date_of_birth").notNull(),
  memberId: text("member_id").notNull(),
  insuranceProvider: text("insurance_provider").notNull(),
  insurancePlan: text("insurance_plan").notNull(),
  deductible: decimal("deductible", { precision: 10, scale: 2 }),
  deductibleMet: decimal("deductible_met", { precision: 10, scale: 2 }).default("0"),
  outOfPocketMax: decimal("out_of_pocket_max", { precision: 10, scale: 2 }),
  outOfPocketMet: decimal("out_of_pocket_met", { precision: 10, scale: 2 }).default("0"),
});

export const providers = pgTable("providers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  npi: text("npi").notNull().unique(),
  specialty: text("specialty").notNull(),
  organization: text("organization").notNull(),
  phone: text("phone"),
});

export const procedures = pgTable("procedures", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull(),
  codeType: varchar("code_type", { length: 10 }).notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(),
  typicalCost: decimal("typical_cost", { precision: 10, scale: 2 }),
  requiresAuth: boolean("requires_auth").default(true),
});

export const authorizations = pgTable("authorizations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  providerId: varchar("provider_id").references(() => providers.id).notNull(),
  procedureId: varchar("procedure_id").references(() => procedures.id).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  urgency: varchar("urgency", { length: 20 }).notNull().default("routine"),
  clinicalJustification: text("clinical_justification").notNull(),
  diagnosisCodes: text("diagnosis_codes").array().notNull(),
  requestedDate: timestamp("requested_date").notNull(),
  serviceDate: timestamp("service_date"),
  submittedAt: timestamp("submitted_at").defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at"),
  reviewedBy: varchar("reviewed_by").references(() => users.id),
  reviewNotes: text("review_notes"),
  aiAnalysis: jsonb("ai_analysis"),
  estimatedCost: decimal("estimated_cost", { precision: 10, scale: 2 }),
  patientResponsibility: decimal("patient_responsibility", { precision: 10, scale: 2 }),
  // X12 278 and FHIR R4 generated payloads (Task #12)
  x12Envelope: text("x12_envelope"),
  fhirClaim: jsonb("fhir_claim"),
}, (table) => [
  index("idx_authorizations_patient").on(table.patientId),
  index("idx_authorizations_provider").on(table.providerId),
  index("idx_authorizations_status").on(table.status),
]);

export const alternatives = pgTable("alternatives", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authorizationId: varchar("authorization_id").references(() => authorizations.id).notNull(),
  procedureId: varchar("procedure_id").references(() => procedures.id).notNull(),
  reasoning: text("reasoning").notNull(),
  estimatedSavings: decimal("estimated_savings", { precision: 10, scale: 2 }),
  approvalLikelihood: integer("approval_likelihood"),
  clinicalEquivalence: text("clinical_equivalence"),
}, (table) => [
  index("idx_alternatives_authorization").on(table.authorizationId),
]);

export const activities = pgTable("activities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authorizationId: varchar("authorization_id").references(() => authorizations.id).notNull(),
  type: varchar("type", { length: 50 }).notNull(),
  description: text("description").notNull(),
  performedBy: varchar("performed_by").references(() => users.id),
  performedAt: timestamp("performed_at").defaultNow().notNull(),
  metadata: jsonb("metadata"),
  hash: varchar("hash", { length: 64 }),
}, (table) => [
  index("idx_activities_authorization").on(table.authorizationId),
]);

// ─── Eligibility Checks (Task #10) ────────────────────────────────────────────

export const eligibilityChecks = pgTable("eligibility_checks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authorizationId: varchar("authorization_id").references(() => authorizations.id).notNull(),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  payerId: text("payer_id"),
  responsePayload: jsonb("response_payload"),
  copay: decimal("copay", { precision: 10, scale: 2 }),
  deductibleRemaining: decimal("deductible_remaining", { precision: 10, scale: 2 }),
  oopRemaining: decimal("oop_remaining", { precision: 10, scale: 2 }),
  coverageStatus: text("coverage_status"),
  planName: text("plan_name"),
  coverageEffectiveDate: text("coverage_effective_date"),
  isSandbox: boolean("is_sandbox").default(false),
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
}, (table) => [
  index("idx_eligibility_authorization").on(table.authorizationId),
]);

// ─── COB Records (Task #11) ───────────────────────────────────────────────────

export const cobRecords = pgTable("cob_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  authorizationId: varchar("authorization_id").references(() => authorizations.id).notNull(),
  patientId: varchar("patient_id").references(() => patients.id).notNull(),
  rankedPayers: jsonb("ranked_payers").notNull(),
  primaryPayerId: text("primary_payer_id"),
  secondaryPayerId: text("secondary_payer_id"),
  tertiaryPayerId: text("tertiary_payer_id"),
  isSandbox: boolean("is_sandbox").default(false),
  checkedAt: timestamp("checked_at").defaultNow().notNull(),
}, (table) => [
  index("idx_cob_authorization").on(table.authorizationId),
]);

// ─── Zod schemas ──────────────────────────────────────────────────────────────

export const upsertUserSchema = createInsertSchema(users).omit({
  createdAt: true,
  updatedAt: true,
});

export const insertPatientSchema = createInsertSchema(patients).omit({
  id: true,
});

export const insertProviderSchema = createInsertSchema(providers).omit({
  id: true,
});

export const insertProcedureSchema = createInsertSchema(procedures).omit({
  id: true,
});

export const insertAuthorizationSchema = createInsertSchema(authorizations).omit({
  id: true,
  submittedAt: true,
  reviewedAt: true,
});

export const insertAlternativeSchema = createInsertSchema(alternatives).omit({
  id: true,
});

export const insertActivitySchema = createInsertSchema(activities).omit({
  id: true,
  performedAt: true,
});

export const insertEligibilityCheckSchema = createInsertSchema(eligibilityChecks).omit({
  id: true,
  checkedAt: true,
});

export const insertCobRecordSchema = createInsertSchema(cobRecords).omit({
  id: true,
  checkedAt: true,
});

// ─── TypeScript types ─────────────────────────────────────────────────────────

export type UpsertUser = z.infer<typeof upsertUserSchema>;
export type User = typeof users.$inferSelect;

export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type Patient = typeof patients.$inferSelect;

export type InsertProvider = z.infer<typeof insertProviderSchema>;
export type Provider = typeof providers.$inferSelect;

export type InsertProcedure = z.infer<typeof insertProcedureSchema>;
export type Procedure = typeof procedures.$inferSelect;

export type InsertAuthorization = z.infer<typeof insertAuthorizationSchema>;
export type Authorization = typeof authorizations.$inferSelect;

export type InsertAlternative = z.infer<typeof insertAlternativeSchema>;
export type Alternative = typeof alternatives.$inferSelect;

export type InsertActivity = z.infer<typeof insertActivitySchema>;
export type Activity = typeof activities.$inferSelect;

export type InsertEligibilityCheck = z.infer<typeof insertEligibilityCheckSchema>;
export type EligibilityCheck = typeof eligibilityChecks.$inferSelect;

export type InsertCobRecord = z.infer<typeof insertCobRecordSchema>;
export type CobRecord = typeof cobRecords.$inferSelect;

export type AuthorizationListItem = {
  id: string;
  status: string;
  urgency: string;
  submittedAt: Date;
  requestedDate: Date;
  serviceDate: Date | null;
  diagnosisCodes: string[];
  patientId: string;
  providerId: string;
  procedureId: string;
  aiAnalysis: unknown;
  estimatedCost: string | null;
  patientMemberId: string | null;
  patientInsuranceProvider: string | null;
  procedureCode: string | null;
  procedureDescription: string | null;
  procedureCategory: string | null;
};
