import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Setup Replit Auth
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

      // Create provider or patient profile if needed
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

  // Authorization routes
  app.post('/api/authorizations', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const provider = await storage.getProviderByUserId(userId);
      
      if (!provider) {
        return res.status(403).json({ message: "Only providers can submit authorizations" });
      }

      const { patientMemberId, procedureId, urgency, clinicalJustification, diagnosisCodes, requestedDate, serviceDate } = req.body;

      // Find or create patient by member ID
      let patient = await storage.getPatientByMemberId(patientMemberId);
      
      if (!patient) {
        return res.status(404).json({ message: "Patient not found with this member ID" });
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

      // Create activity log
      await storage.createActivity({
        authorizationId: authorization.id,
        type: "submitted",
        description: `Authorization request submitted by provider ${provider.id}`,
        performedBy: userId,
      });

      res.json(authorization);
    } catch (error) {
      console.error("Error creating authorization:", error);
      res.status(500).json({ message: "Failed to create authorization" });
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
        authorizations = await storage.getAuthorizationsByProvider(provider.id);
      } else if (user.role === "patient") {
        const patient = await storage.getPatientByUserId(userId);
        if (!patient) {
          return res.status(404).json({ message: "Patient profile not found" });
        }
        authorizations = await storage.getAuthorizationsByPatient(patient.id);
      } else if (user.role === "admin") {
        authorizations = await storage.getPendingAuthorizations();
      } else {
        return res.status(403).json({ message: "Unauthorized" });
      }

      res.json(authorizations);
    } catch (error) {
      console.error("Error fetching authorizations:", error);
      res.status(500).json({ message: "Failed to fetch authorizations" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
