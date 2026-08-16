import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { analyzeAuthorization } from "./services/openai";
import { checkEligibility, discoverCOB } from "./services/clearinghouse";
import { encodeX12_278Request } from "./services/x12";
import { buildClaimResource } from "./services/fhir-client";
import { encodeADT_A01 } from "./services/hl7";
import type { Authorization, Patient, Procedure, Provider } from "@shared/schema";

// ─── Background processing ────────────────────────────────────────────────────

/**
 * Runs all four background tasks after an authorization is created.
 * Called fire-and-forget — never awaited by the request handler.
 */
async function runBackgroundTasks(
  authorization: Authorization,
  patient: Patient,
  procedure: Procedure,
  provider: Provider,
  submittingUserId: string,
) {
  const authId = authorization.id;

  await Promise.allSettled([
    // Task #9 — AI analysis
    (async () => {
      try {
        const analysis = await analyzeAuthorization({
          procedureCode: procedure.code,
          procedureDescription: procedure.description,
          procedureCategory: procedure.category,
          diagnosisCodes: authorization.diagnosisCodes,
          urgency: authorization.urgency,
          clinicalJustification: authorization.clinicalJustification,
          insuranceProvider: patient.insuranceProvider,
          typicalCost: procedure.typicalCost ? Number(procedure.typicalCost) : null,
        });
        await storage.updateAuthorizationAIAnalysis(authId, analysis);
        await storage.createActivity({
          authorizationId: authId,
          type: "ai_analyzed",
          description: `AI analysis complete — approval likelihood: ${analysis.approvalLikelihood}%`,
          performedBy: undefined,
        });
        console.log(`[AI] Analysis stored for authorization ${authId}`);
      } catch (err) {
        console.error(`[AI] Analysis failed for ${authId}:`, err);
      }
    })(),

    // Task #10 — Eligibility verification
    (async () => {
      try {
        const eligibility = await checkEligibility({
          memberId: patient.memberId,
          insuranceProvider: patient.insuranceProvider,
          dateOfBirth: patient.dateOfBirth,
          procedureCode: procedure.code,
        });
        await storage.createEligibilityCheck({
          authorizationId: authId,
          patientId: patient.id,
          payerId: patient.insuranceProvider,
          responsePayload: eligibility.rawResponse as any,
          copay: String(eligibility.copay),
          deductibleRemaining: String(eligibility.deductibleRemaining),
          oopRemaining: String(eligibility.oopRemaining),
          coverageStatus: eligibility.coverageStatus,
          planName: eligibility.planName,
          coverageEffectiveDate: eligibility.coverageEffectiveDate,
          isSandbox: eligibility.isSandbox,
        });
        // Update patient responsibility estimate on the authorization
        await storage.updateAuthorizationAIAnalysis(authId, {
          ...(authorization.aiAnalysis as object ?? {}),
        });
        console.log(`[Eligibility] Check stored for authorization ${authId}`);
      } catch (err) {
        console.error(`[Eligibility] Check failed for ${authId}:`, err);
      }
    })(),

    // Task #11 — COB discovery
    (async () => {
      try {
        const cob = await discoverCOB({
          memberId: patient.memberId,
          insuranceProvider: patient.insuranceProvider,
          dateOfBirth: patient.dateOfBirth,
        });
        const [primary, secondary, tertiary] = cob.rankedPayers;
        await storage.createCobRecord({
          authorizationId: authId,
          patientId: patient.id,
          rankedPayers: cob.rankedPayers as any,
          primaryPayerId: primary?.payerId,
          secondaryPayerId: secondary?.payerId,
          tertiaryPayerId: tertiary?.payerId,
          isSandbox: cob.isSandbox,
        });
        console.log(`[COB] Discovery stored for authorization ${authId}`);
      } catch (err) {
        console.error(`[COB] Discovery failed for ${authId}:`, err);
      }
    })(),

    // Task #12 — X12 278 + FHIR R4 Claim generation
    (async () => {
      try {
        const requestedDateStr = authorization.requestedDate
          ? new Date(authorization.requestedDate).toISOString().slice(0, 10).replace(/-/g, "")
          : new Date().toISOString().slice(0, 10).replace(/-/g, "");

        const x12 = encodeX12_278Request({
          authorizationId: authId,
          submitterId: provider.npi,
          receiverId: patient.insuranceProvider.toUpperCase().replace(/\s+/g, "_").slice(0, 15),
          providerNpi: provider.npi,
          providerOrg: provider.organization,
          patientMemberId: patient.memberId,
          patientDob: patient.dateOfBirth.replace(/-/g, ""),
          procedureCode: procedure.code,
          diagnosisCodes: authorization.diagnosisCodes,
          urgency: authorization.urgency,
          requestedDate: requestedDateStr,
        });

        const fhirClaim = buildClaimResource({
          authorizationId: authId,
          patientMemberId: patient.memberId,
          providerNpi: provider.npi,
          providerOrg: provider.organization,
          insuranceProvider: patient.insuranceProvider,
          procedureCode: procedure.code,
          procedureDescription: procedure.description,
          diagnosisCodes: authorization.diagnosisCodes,
          requestedDate: authorization.requestedDate
            ? new Date(authorization.requestedDate).toISOString()
            : new Date().toISOString(),
          estimatedCost: procedure.typicalCost ? Number(procedure.typicalCost) : undefined,
        });

        await storage.updateAuthorizationX12Fhir(authId, x12, fhirClaim);
        console.log(`[X12/FHIR] Generated and stored for authorization ${authId}`);
      } catch (err) {
        console.error(`[X12/FHIR] Generation failed for ${authId}:`, err);
      }
    })(),
  ]);
}

// ─── Route registration ───────────────────────────────────────────────────────

export async function registerRoutes(app: Express): Promise<Server> {
  await setupAuth(app);

  // Auth route to get current user
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Update user role
  app.post('/api/user/role', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { role } = req.body;
      
      if (!["patient", "provider", "admin"].includes(role)) {
        return res.status(400).json({ message: "Invalid role" });
      }

      const updatedUser = await storage.upsertUser({
        id: userId,
        email: req.user.claims.email,
        firstName: req.user.claims.first_name,
        lastName: req.user.claims.last_name,
        profileImageUrl: req.user.claims.profile_image_url,
        role,
      });

      if (role === "provider") {
        const existingProvider = await storage.getProviderByUserId(userId);
        if (!existingProvider) {
          await storage.createProvider({
            userId,
            npi: `NPI-${userId.substring(0, 10)}`,
            specialty: "General Practice",
            organization: "CareSync Network",
            phone: "(555) 000-0000",
          });
        }
      } else if (role === "patient") {
        const existingPatient = await storage.getPatientByUserId(userId);
        if (!existingPatient) {
          await storage.createPatient({
            userId,
            dateOfBirth: "1990-01-01",
            memberId: `MBR-${userId.substring(0, 10)}`,
            insuranceProvider: "Test Insurance",
            insurancePlan: "Standard Plan",
          });
        }
      }

      res.json(updatedUser);
    } catch (error) {
      console.error("Error updating role:", error);
      res.status(500).json({ message: "Failed to update role" });
    }
  });

  // Procedure routes
  app.get('/api/procedures', isAuthenticated, async (req, res) => {
    try {
      const procedures = await storage.getAllProcedures();
      res.json(procedures);
    } catch (error) {
      console.error("Error fetching procedures:", error);
      res.status(500).json({ message: "Failed to fetch procedures" });
    }
  });

  app.get('/api/procedures/search', isAuthenticated, async (req, res) => {
    try {
      const query = req.query.q as string;
      if (!query) {
        return res.status(400).json({ message: "Query parameter required" });
      }
      const procedures = await storage.searchProcedures(query);
      res.json(procedures);
    } catch (error) {
      console.error("Error searching procedures:", error);
      res.status(500).json({ message: "Failed to search procedures" });
    }
  });

  // ─── Authorization routes ─────────────────────────────────────────────────

  app.post('/api/authorizations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const provider = await storage.getProviderByUserId(userId);
      
      if (!provider) {
        return res.status(403).json({ message: "Only providers can submit authorizations" });
      }

      const { patientMemberId, procedureId, urgency, clinicalJustification, diagnosisCodes, requestedDate, serviceDate } = req.body;

      const patient = await storage.getPatientByMemberId(patientMemberId);
      if (!patient) {
        return res.status(404).json({ message: "Patient not found with this member ID" });
      }

      const procedure = await storage.getProcedure(procedureId);
      if (!procedure) {
        return res.status(404).json({ message: "Procedure not found" });
      }

      const authorization = await storage.createAuthorization({
        patientId: patient.id,
        providerId: provider.id,
        procedureId,
        urgency,
        clinicalJustification,
        diagnosisCodes,
        requestedDate: new Date(requestedDate),
        serviceDate: serviceDate ? new Date(serviceDate) : undefined,
        status: "pending",
      });

      await storage.createActivity({
        authorizationId: authorization.id,
        type: "submitted",
        description: `Authorization request submitted by provider ${provider.id}`,
        performedBy: userId,
      });

      // Fire-and-forget: AI analysis, eligibility, COB, X12/FHIR generation
      runBackgroundTasks(authorization, patient, procedure, provider, userId).catch((err) =>
        console.error("[Background] Unhandled error for auth", authorization.id, err)
      );

      res.json(authorization);
    } catch (error) {
      console.error("Error creating authorization:", error);
      res.status(500).json({ message: "Failed to create authorization" });
    }
  });

  app.get('/api/authorizations/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const details = await storage.getAuthorizationWithDetails(req.params.id);
      if (!details) return res.status(404).json({ message: "Authorization not found" });

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || details.authorization.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient || details.authorization.patientId !== patient.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      res.json(details);
    } catch (error) {
      console.error("Error fetching authorization details:", error);
      res.status(500).json({ message: "Failed to fetch authorization details" });
    }
  });

  app.get('/api/authorizations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      let authorizations;

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider) {
          return res.status(404).json({ message: "Provider profile not found" });
        }
        authorizations = await storage.getAuthorizationsEnriched({ providerId: provider.id });
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient) {
          return res.status(404).json({ message: "Patient profile not found" });
        }
        authorizations = await storage.getAuthorizationsEnriched({ patientId: patient.id });
      } else if (user.role === "admin") {
        authorizations = await storage.getAuthorizationsEnriched({ pendingOnly: true });
      } else {
        return res.status(403).json({ message: "Unauthorized" });
      }

      res.json(authorizations);
    } catch (error) {
      console.error("Error fetching authorizations:", error);
      res.status(500).json({ message: "Failed to fetch authorizations" });
    }
  });

  // ─── AI analysis poll endpoint (Task #9) ─────────────────────────────────

  app.get('/api/authorizations/:id/ai-analysis', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const auth = await storage.getAuthorization(req.params.id);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      // Ownership check
      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || auth.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient || auth.patientId !== patient.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      res.json({ aiAnalysis: auth.aiAnalysis });
    } catch (error) {
      console.error("Error fetching AI analysis:", error);
      res.status(500).json({ message: "Failed to fetch AI analysis" });
    }
  });

  // ─── Eligibility route (Task #10) ─────────────────────────────────────────

  app.get('/api/eligibility/:authorizationId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const auth = await storage.getAuthorization(req.params.authorizationId);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || auth.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient || auth.patientId !== patient.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const eligibility = await storage.getEligibilityByAuthorization(req.params.authorizationId);
      if (!eligibility) return res.status(404).json({ message: "Eligibility check not yet available" });

      res.json(eligibility);
    } catch (error) {
      console.error("Error fetching eligibility:", error);
      res.status(500).json({ message: "Failed to fetch eligibility data" });
    }
  });

  // ─── COB route (Task #11) ─────────────────────────────────────────────────

  app.get('/api/cob/:authorizationId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const auth = await storage.getAuthorization(req.params.authorizationId);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || auth.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient || auth.patientId !== patient.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      }

      const cob = await storage.getCobByAuthorization(req.params.authorizationId);
      if (!cob) return res.status(404).json({ message: "COB record not yet available" });

      res.json(cob);
    } catch (error) {
      console.error("Error fetching COB:", error);
      res.status(500).json({ message: "Failed to fetch COB data" });
    }
  });

  // ─── FHIR R4 route (Task #12) ─────────────────────────────────────────────

  app.get('/api/fhir/r4/Claim/:authorizationId', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const auth = await storage.getAuthorization(req.params.authorizationId);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || auth.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient || auth.patientId !== patient.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!auth.fhirClaim) {
        return res.status(404).json({ message: "FHIR Claim not yet generated for this authorization" });
      }

      res.set("Content-Type", "application/fhir+json");
      res.json(auth.fhirClaim);
    } catch (error) {
      console.error("Error fetching FHIR Claim:", error);
      res.status(500).json({ message: "Failed to fetch FHIR Claim" });
    }
  });

  // ─── X12 278 export route (Task #12) ─────────────────────────────────────

  app.get('/api/authorizations/:id/export/x12', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user) return res.status(404).json({ message: "User not found" });

      const auth = await storage.getAuthorization(req.params.id);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      if (user.role === "provider") {
        const provider = await storage.getProviderByUserId(userId);
        if (!provider || auth.providerId !== provider.id) {
          return res.status(403).json({ message: "Access denied" });
        }
      } else if (user.role !== "admin") {
        return res.status(403).json({ message: "Access denied" });
      }

      if (!auth.x12Envelope) {
        return res.status(404).json({ message: "X12 envelope not yet generated for this authorization" });
      }

      res.set("Content-Type", "text/plain");
      res.set("Content-Disposition", `attachment; filename="auth-${req.params.id}.x12"`);
      res.send(auth.x12Envelope);
    } catch (error) {
      console.error("Error exporting X12:", error);
      res.status(500).json({ message: "Failed to export X12 envelope" });
    }
  });

  // ─── Authorization status update (admin review) ───────────────────────────

  app.patch('/api/authorizations/:id/status', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user || user.role !== "admin") {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { status, reviewNotes } = req.body;
      const validStatuses = ["pending", "in_progress", "approved", "denied"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
      }

      const auth = await storage.getAuthorization(req.params.id);
      if (!auth) return res.status(404).json({ message: "Authorization not found" });

      const updated = await storage.updateAuthorizationStatus(req.params.id, status, userId, reviewNotes);
      if (!updated) return res.status(404).json({ message: "Authorization not found" });

      await storage.createActivity({
        authorizationId: updated.id,
        type: status === "approved" ? "approved" : status === "denied" ? "denied" : "reviewed",
        description: `Authorization ${status} by admin${reviewNotes ? `: ${reviewNotes}` : ""}`,
        performedBy: userId,
      });

      // HL7 v2 ADT A01 stub — generated and logged on final decisions (Task #12)
      if (status === "approved" || status === "denied") {
        try {
          const patient = await storage.getPatient(auth.patientId);
          const provider = await storage.getProvider(auth.providerId);
          if (patient && provider) {
            const adt = encodeADT_A01({
              patientMemberId: patient.memberId,
              patientDateOfBirth: patient.dateOfBirth.replace(/-/g, ""),
              insuranceProvider: patient.insuranceProvider,
              authorizationId: updated.id,
              authorizationStatus: status,
              providerNpi: provider.npi,
              providerOrg: provider.organization,
            });
            // Log only non-PHI identifiers — the full ADT payload must not appear in general logs
            console.log(`[HL7 ADT A01] Generated for authorization ${updated.id} (status: ${status}). Payload length: ${adt.length} bytes.`);
          }
        } catch (hl7Err) {
          console.error(`[HL7 ADT A01] Generation failed for ${updated.id}:`, hl7Err);
        }
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating authorization status:", error);
      res.status(500).json({ message: "Failed to update authorization status" });
    }
  });

  // ─── Admin routes ─────────────────────────────────────────────────────────

  app.get('/api/admin/kpi', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }
      const kpi = await storage.getAdminKPI();
      res.json(kpi);
    } catch (error) {
      console.error("Error fetching admin KPI:", error);
      res.status(500).json({ message: "Failed to fetch KPI data" });
    }
  });

  app.get('/api/admin/audit-log', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      if (!user || user.role !== 'admin') {
        return res.status(403).json({ message: "Admin access required" });
      }

      const page = Math.max(1, parseInt(req.query.page as string) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string) || 20));
      const actionType = req.query.actionType as string | undefined;
      const startDate = req.query.startDate ? new Date(req.query.startDate as string) : undefined;
      const endDate = req.query.endDate ? new Date(req.query.endDate as string) : undefined;

      const result = await storage.getAuditLog({ page, limit, actionType, startDate, endDate });
      res.json(result);
    } catch (error) {
      console.error("Error fetching audit log:", error);
      res.status(500).json({ message: "Failed to fetch audit log" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
