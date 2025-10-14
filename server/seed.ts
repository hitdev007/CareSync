import { db } from "./db";
import { procedures } from "@shared/schema";

const commonProcedures = [
  {
    code: "70450",
    codeType: "CPT",
    description: "CT scan of head or brain without contrast",
    category: "Diagnostic Imaging",
    typicalCost: "450.00",
    requiresAuth: true,
  },
  {
    code: "70553",
    codeType: "CPT",
    description: "MRI brain with and without contrast",
    category: "Diagnostic Imaging",
    typicalCost: "1200.00",
    requiresAuth: true,
  },
  {
    code: "27447",
    codeType: "CPT",
    description: "Total knee arthroplasty (replacement)",
    category: "Orthopedic Surgery",
    typicalCost: "35000.00",
    requiresAuth: true,
  },
  {
    code: "29881",
    codeType: "CPT",
    description: "Arthroscopy, knee, surgical with meniscectomy",
    category: "Orthopedic Surgery",
    typicalCost: "8500.00",
    requiresAuth: true,
  },
  {
    code: "93000",
    codeType: "CPT",
    description: "Electrocardiogram (ECG) complete",
    category: "Cardiovascular",
    typicalCost: "125.00",
    requiresAuth: false,
  },
  {
    code: "93458",
    codeType: "CPT",
    description: "Cardiac catheterization with angiography",
    category: "Cardiovascular",
    typicalCost: "12500.00",
    requiresAuth: true,
  },
  {
    code: "99213",
    codeType: "CPT",
    description: "Office visit, established patient, moderate complexity",
    category: "Evaluation & Management",
    typicalCost: "150.00",
    requiresAuth: false,
  },
  {
    code: "97110",
    codeType: "CPT",
    description: "Physical therapy, therapeutic exercises",
    category: "Physical Therapy",
    typicalCost: "85.00",
    requiresAuth: true,
  },
  {
    code: "J9035",
    codeType: "HCPCS",
    description: "Bevacizumab injection (cancer treatment)",
    category: "Oncology",
    typicalCost: "2500.00",
    requiresAuth: true,
  },
  {
    code: "G0439",
    codeType: "HCPCS",
    description: "Annual wellness visit, includes personalized prevention plan",
    category: "Preventive Care",
    typicalCost: "175.00",
    requiresAuth: false,
  },
];

async function seed() {
  console.log("Seeding database...");
  
  // Check if procedures already exist
  const existing = await db.select().from(procedures);
  
  if (existing.length > 0) {
    console.log("Database already seeded with", existing.length, "procedures");
    return;
  }
  
  // Insert procedures
  await db.insert(procedures).values(commonProcedures);
  
  console.log("Successfully seeded", commonProcedures.length, "procedures");
}

seed()
  .then(() => {
    console.log("Seed completed");
    process.exit(0);
  })
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
