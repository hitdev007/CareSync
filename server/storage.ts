import { db } from "./db";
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
  users,
  patients,
  providers,
  procedures,
  authorizations,
  alternatives,
  activities,
} from "@shared/schema";
import { eq, desc, and, or, sql } from "drizzle-orm";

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
  getAuthorization(id: string): Promise<Authorization | undefined>;
  getAuthorizationsByPatient(patientId: string): Promise<Authorization[]>;
  getAuthorizationsByProvider(providerId: string): Promise<Authorization[]>;
  getPendingAuthorizations(): Promise<Authorization[]>;
  createAuthorization(authorization: InsertAuthorization): Promise<Authorization>;
  updateAuthorizationStatus(id: string, status: string, reviewedBy?: string, reviewNotes?: string): Promise<Authorization | undefined>;
  updateAuthorizationAIAnalysis(id: string, aiAnalysis: any): Promise<Authorization | undefined>;
  
  // Alternative operations
  getAlternativesByAuthorization(authorizationId: string): Promise<Alternative[]>;
  createAlternative(alternative: InsertAlternative): Promise<Alternative>;
  
  // Activity operations
  getActivitiesByAuthorization(authorizationId: string): Promise<Activity[]>;
  createActivity(activity: InsertActivity): Promise<Activity>;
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
    const result = await db.insert(activities).values(insertActivity).returning();
    return result[0];
  }
}

export const storage = new DatabaseStorage();
