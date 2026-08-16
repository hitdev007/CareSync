import { db } from "./db";
import { createHash } from "crypto";
import { 
  type User, 
  type UpsertUser,
  type Patient,
  type InsertPatient,
  type Provider,
  type InsertProvider,
  type Procedure,
  type InsertProcedure,
  type Authorization,
  type InsertAuthorization,
  type Alternative,
  type InsertAlternative,
  type Activity,
  type InsertActivity,
  type AuthorizationListItem,
  type EligibilityCheck,
  type InsertEligibilityCheck,
  type CobRecord,
  type InsertCobRecord,
  users,
  patients,
  providers,
  procedures,
  authorizations,
  alternatives,
  activities,
  eligibilityChecks,
  cobRecords,
} from "@shared/schema";
import { eq, desc, and, or, sql, count, avg, sum, gte, lte } from "drizzle-orm";

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Patient operations
  getPatient(id: string): Promise<Patient | undefined>;
  getPatientByUserId(userId: string): Promise<Patient | undefined>;
  getPatientByMemberId(memberId: string): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  
  // Provider operations
  getProvider(id: string): Promise<Provider | undefined>;
  getProviderByUserId(userId: string): Promise<Provider | undefined>;
  createProvider(provider: InsertProvider): Promise<Provider>;
  
  // Procedure operations
  getProcedure(id: string): Promise<Procedure | undefined>;
  getAllProcedures(): Promise<Procedure[]>;
  searchProcedures(query: string): Promise<Procedure[]>;
  createProcedure(procedure: InsertProcedure): Promise<Procedure>;
  
  // Authorization operations
  getAuthorizationWithDetails(id: string): Promise<{
    authorization: Authorization;
    patient: Patient | undefined;
    procedure: Procedure | undefined;
    activities: Activity[];
  } | undefined>;
  getAuthorization(id: string): Promise<Authorization | undefined>;
  getAuthorizationsByPatient(patientId: string): Promise<Authorization[]>;
  getAuthorizationsByProvider(providerId: string): Promise<Authorization[]>;
  getPendingAuthorizations(): Promise<Authorization[]>;
  getAuthorizationsEnriched(filter: { providerId?: string; patientId?: string; pendingOnly?: boolean }): Promise<AuthorizationListItem[]>;
  createAuthorization(authorization: InsertAuthorization): Promise<Authorization>;
  updateAuthorizationStatus(id: string, status: string, reviewedBy?: string, reviewNotes?: string): Promise<Authorization | undefined>;
  updateAuthorizationAIAnalysis(id: string, aiAnalysis: any): Promise<Authorization | undefined>;
  updateAuthorizationX12Fhir(id: string, x12Envelope: string, fhirClaim: any): Promise<Authorization | undefined>;
  
  // Alternative operations
  getAlternativesByAuthorization(authorizationId: string): Promise<Alternative[]>;
  createAlternative(alternative: InsertAlternative): Promise<Alternative>;
  
  // Activity operations
  getActivitiesByAuthorization(authorizationId: string): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;

  // Eligibility operations (Task #10)
  createEligibilityCheck(data: InsertEligibilityCheck): Promise<EligibilityCheck>;
  getEligibilityByAuthorization(authorizationId: string): Promise<EligibilityCheck | undefined>;

  // COB operations (Task #11)
  createCobRecord(data: InsertCobRecord): Promise<CobRecord>;
  getCobByAuthorization(authorizationId: string): Promise<CobRecord | undefined>;

  // Admin operations
  getAllAuthorizations(): Promise<Authorization[]>;
  getAdminKPI(): Promise<{
    totalThisMonth: number;
    pendingCount: number;
    approvedCount: number;
    deniedCount: number;
    inProgressCount: number;
    denialRate: number;
    avgCycleTimeDays: number;
    totalEstimatedSavings: number;
    activePatientsCount: number;
  }>;
  getAuditLog(opts: {
    page: number;
    limit: number;
    actionType?: string;
    startDate?: Date;
    endDate?: Date;
  }): Promise<{
    entries: Array<Activity & { actorEmail?: string | null; actorFirstName?: string | null; actorLastName?: string | null; actorRole?: string | null; hash?: string | null }>;
    total: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Patient operations
  async getPatient(id: string): Promise<Patient | undefined> {
    const result = await db.select().from(patients).where(eq(patients.id, id));
    return result[0];
  }

  async getPatientByUserId(userId: string): Promise<Patient | undefined> {
    const result = await db.select().from(patients).where(eq(patients.userId, userId));
    return result[0];
  }

  async getPatientByMemberId(memberId: string): Promise<Patient | undefined> {
    const result = await db.select().from(patients).where(eq(patients.memberId, memberId));
    return result[0];
  }

  async createPatient(insertPatient: InsertPatient): Promise<Patient> {
    const result = await db.insert(patients).values(insertPatient).returning();
    return result[0];
  }

  // Provider operations
  async getProvider(id: string): Promise<Provider | undefined> {
    const result = await db.select().from(providers).where(eq(providers.id, id));
    return result[0];
  }

  async getProviderByUserId(userId: string): Promise<Provider | undefined> {
    const result = await db.select().from(providers).where(eq(providers.userId, userId));
    return result[0];
  }

  async createProvider(insertProvider: InsertProvider): Promise<Provider> {
    const result = await db.insert(providers).values(insertProvider).returning();
    return result[0];
  }

  // Procedure operations
  async getProcedure(id: string): Promise<Procedure | undefined> {
    const result = await db.select().from(procedures).where(eq(procedures.id, id));
    return result[0];
  }

  async getAllProcedures(): Promise<Procedure[]> {
    return await db.select().from(procedures);
  }

  async searchProcedures(query: string): Promise<Procedure[]> {
    return await db
      .select()
      .from(procedures)
      .where(
        or(
          sql`${procedures.description} ILIKE ${`%${query}%`}`,
          sql`${procedures.code} ILIKE ${`%${query}%`}`,
          sql`${procedures.category} ILIKE ${`%${query}%`}`
        )
      );
  }

  async createProcedure(insertProcedure: InsertProcedure): Promise<Procedure> {
    const result = await db.insert(procedures).values(insertProcedure).returning();
    return result[0];
  }

  // Authorization operations
  async getAuthorizationWithDetails(id: string): Promise<{
    authorization: Authorization;
    patient: Patient | undefined;
    procedure: Procedure | undefined;
    activities: Activity[];
  } | undefined> {
    const authorization = await this.getAuthorization(id);
    if (!authorization) return undefined;
    const [patient, procedure, activitiesList] = await Promise.all([
      this.getPatient(authorization.patientId),
      this.getProcedure(authorization.procedureId),
      this.getActivitiesByAuthorization(id),
    ]);
    return { authorization, patient, procedure, activities: activitiesList };
  }

  async getAuthorization(id: string): Promise<Authorization | undefined> {
    const result = await db.select().from(authorizations).where(eq(authorizations.id, id));
    return result[0];
  }

  async getAuthorizationsByPatient(patientId: string): Promise<Authorization[]> {
    return await db
      .select()
      .from(authorizations)
      .where(eq(authorizations.patientId, patientId))
      .orderBy(desc(authorizations.submittedAt));
  }

  async getAuthorizationsByProvider(providerId: string): Promise<Authorization[]> {
    return await db
      .select()
      .from(authorizations)
      .where(eq(authorizations.providerId, providerId))
      .orderBy(desc(authorizations.submittedAt));
  }

  async getPendingAuthorizations(): Promise<Authorization[]> {
    return await db
      .select()
      .from(authorizations)
      .where(eq(authorizations.status, "pending"))
      .orderBy(desc(authorizations.submittedAt));
  }

  async getAuthorizationsEnriched(filter: { providerId?: string; patientId?: string; pendingOnly?: boolean }): Promise<AuthorizationListItem[]> {
    const rows = await db
      .select({
        id: authorizations.id,
        status: authorizations.status,
        urgency: authorizations.urgency,
        submittedAt: authorizations.submittedAt,
        requestedDate: authorizations.requestedDate,
        serviceDate: authorizations.serviceDate,
        diagnosisCodes: authorizations.diagnosisCodes,
        patientId: authorizations.patientId,
        providerId: authorizations.providerId,
        procedureId: authorizations.procedureId,
        aiAnalysis: authorizations.aiAnalysis,
        estimatedCost: authorizations.estimatedCost,
        patientMemberId: patients.memberId,
        patientInsuranceProvider: patients.insuranceProvider,
        procedureCode: procedures.code,
        procedureDescription: procedures.description,
        procedureCategory: procedures.category,
      })
      .from(authorizations)
      .leftJoin(patients, eq(authorizations.patientId, patients.id))
      .leftJoin(procedures, eq(authorizations.procedureId, procedures.id))
      .where(
        filter.providerId
          ? eq(authorizations.providerId, filter.providerId)
          : filter.patientId
          ? eq(authorizations.patientId, filter.patientId)
          : filter.pendingOnly
          ? eq(authorizations.status, "pending")
          : sql`1=1`
      )
      .orderBy(desc(authorizations.submittedAt));

    return rows as AuthorizationListItem[];
  }

  async createAuthorization(insertAuthorization: InsertAuthorization): Promise<Authorization> {
    const result = await db.insert(authorizations).values(insertAuthorization).returning();
    return result[0];
  }

  async updateAuthorizationStatus(
    id: string,
    status: string,
    reviewedBy?: string,
    reviewNotes?: string
  ): Promise<Authorization | undefined> {
    const result = await db
      .update(authorizations)
      .set({
        status,
        reviewedAt: new Date(),
        reviewedBy,
        reviewNotes,
      })
      .where(eq(authorizations.id, id))
      .returning();
    return result[0];
  }

  async updateAuthorizationAIAnalysis(id: string, aiAnalysis: any): Promise<Authorization | undefined> {
    const result = await db
      .update(authorizations)
      .set({ aiAnalysis })
      .where(eq(authorizations.id, id))
      .returning();
    return result[0];
  }

  async updateAuthorizationX12Fhir(id: string, x12Envelope: string, fhirClaim: any): Promise<Authorization | undefined> {
    const result = await db
      .update(authorizations)
      .set({ x12Envelope, fhirClaim })
      .where(eq(authorizations.id, id))
      .returning();
    return result[0];
  }

  // Alternative operations
  async getAlternativesByAuthorization(authorizationId: string): Promise<Alternative[]> {
    return await db
      .select()
      .from(alternatives)
      .where(eq(alternatives.authorizationId, authorizationId));
  }

  async createAlternative(insertAlternative: InsertAlternative): Promise<Alternative> {
    const result = await db.insert(alternatives).values(insertAlternative).returning();
    return result[0];
  }

  // Activity operations
  async getActivitiesByAuthorization(authorizationId: string): Promise<Activity[]> {
    return await db
      .select()
      .from(activities)
      .where(eq(activities.authorizationId, authorizationId))
      .orderBy(desc(activities.performedAt));
  }

  async createActivity(insertActivity: InsertActivity): Promise<Activity> {
    const now = new Date();
    const hashInput = [
      insertActivity.authorizationId,
      insertActivity.type,
      insertActivity.description,
      insertActivity.performedBy ?? "",
      now.toISOString(),
      Math.random().toString(36),
    ].join("|");
    const hash = createHash("sha256").update(hashInput).digest("hex");

    const result = await db
      .insert(activities)
      .values({ ...insertActivity, hash })
      .returning();
    return result[0];
  }

  // ─── Eligibility operations (Task #10) ──────────────────────────────────────

  async createEligibilityCheck(data: InsertEligibilityCheck): Promise<EligibilityCheck> {
    const result = await db.insert(eligibilityChecks).values(data).returning();
    return result[0];
  }

  async getEligibilityByAuthorization(authorizationId: string): Promise<EligibilityCheck | undefined> {
    const result = await db
      .select()
      .from(eligibilityChecks)
      .where(eq(eligibilityChecks.authorizationId, authorizationId))
      .orderBy(desc(eligibilityChecks.checkedAt))
      .limit(1);
    return result[0];
  }

  // ─── COB operations (Task #11) ───────────────────────────────────────────────

  async createCobRecord(data: InsertCobRecord): Promise<CobRecord> {
    const result = await db.insert(cobRecords).values(data).returning();
    return result[0];
  }

  async getCobByAuthorization(authorizationId: string): Promise<CobRecord | undefined> {
    const result = await db
      .select()
      .from(cobRecords)
      .where(eq(cobRecords.authorizationId, authorizationId))
      .orderBy(desc(cobRecords.checkedAt))
      .limit(1);
    return result[0];
  }

  // Admin operations
  async getAllAuthorizations(): Promise<Authorization[]> {
    return await db
      .select()
      .from(authorizations)
      .orderBy(desc(authorizations.submittedAt));
  }

  async getAdminKPI() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const [statusCounts] = await db
      .select({
        pending: sql<number>`COUNT(*) FILTER (WHERE ${authorizations.status} = 'pending')`,
        approved: sql<number>`COUNT(*) FILTER (WHERE ${authorizations.status} = 'approved')`,
        denied: sql<number>`COUNT(*) FILTER (WHERE ${authorizations.status} = 'denied')`,
        in_progress: sql<number>`COUNT(*) FILTER (WHERE ${authorizations.status} = 'in_progress')`,
        total_this_month: sql<number>`COUNT(*) FILTER (WHERE ${authorizations.submittedAt} >= ${startOfMonth})`,
      })
      .from(authorizations);

    const total = Number(statusCounts.approved) + Number(statusCounts.denied);
    const denialRate = total > 0 ? (Number(statusCounts.denied) / total) * 100 : 0;

    const [cycleRow] = await db
      .select({
        avgCycleMs: sql<number>`AVG(EXTRACT(EPOCH FROM (${authorizations.reviewedAt} - ${authorizations.submittedAt})) * 1000) FILTER (WHERE ${authorizations.reviewedAt} IS NOT NULL)`,
      })
      .from(authorizations);

    const avgCycleTimeDays = cycleRow.avgCycleMs
      ? Number(cycleRow.avgCycleMs) / (1000 * 60 * 60 * 24)
      : 0;

    const [savingsRow] = await db
      .select({
        totalSavings: sql<number>`COALESCE(SUM(${alternatives.estimatedSavings}), 0)`,
      })
      .from(alternatives)
      .innerJoin(authorizations, eq(alternatives.authorizationId, authorizations.id))
      .where(eq(authorizations.status, 'approved'));

    const [patientCountRow] = await db
      .select({ cnt: sql<number>`COUNT(DISTINCT ${authorizations.patientId})` })
      .from(authorizations)
      .where(eq(authorizations.status, 'pending'));

    return {
      totalThisMonth: Number(statusCounts.total_this_month),
      pendingCount: Number(statusCounts.pending),
      approvedCount: Number(statusCounts.approved),
      deniedCount: Number(statusCounts.denied),
      inProgressCount: Number(statusCounts.in_progress),
      denialRate: Math.round(denialRate * 10) / 10,
      avgCycleTimeDays: Math.round(avgCycleTimeDays * 10) / 10,
      totalEstimatedSavings: Number(savingsRow.totalSavings),
      activePatientsCount: Number(patientCountRow.cnt),
    };
  }

  async getAuditLog(opts: {
    page: number;
    limit: number;
    actionType?: string;
    startDate?: Date;
    endDate?: Date;
  }) {
    const { page, limit, actionType, startDate, endDate } = opts;
    const offset = (page - 1) * limit;

    const conditions = [];
    if (actionType && actionType !== 'all') {
      conditions.push(eq(activities.type, actionType));
    }
    if (startDate) {
      conditions.push(gte(activities.performedAt, startDate));
    }
    if (endDate) {
      const endOfDay = new Date(endDate);
      endOfDay.setHours(23, 59, 59, 999);
      conditions.push(lte(activities.performedAt, endOfDay));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const rows = await db
      .select({
        id: activities.id,
        authorizationId: activities.authorizationId,
        type: activities.type,
        description: activities.description,
        performedBy: activities.performedBy,
        performedAt: activities.performedAt,
        metadata: activities.metadata,
        hash: activities.hash,
        actorEmail: users.email,
        actorFirstName: users.firstName,
        actorLastName: users.lastName,
        actorRole: users.role,
      })
      .from(activities)
      .leftJoin(users, eq(activities.performedBy, users.id))
      .where(whereClause)
      .orderBy(desc(activities.performedAt))
      .limit(limit)
      .offset(offset);

    const [{ total }] = await db
      .select({ total: sql<number>`COUNT(*)` })
      .from(activities)
      .where(whereClause);

    return { entries: rows as any, total: Number(total) };
  }
}

export const storage = new DatabaseStorage();
