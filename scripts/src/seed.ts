import { db } from "@workspace/db";
import {
  parksTable, sitesTable, residentsTable, vehiclesTable,
  messagesTable, announcementsTable, bulletinsTable, workOrdersTable,
  violationsTable, utilityPinsTable, paymentsTable
} from "@workspace/db";

async function seed() {
  console.log("Seeding database...");

  const existingParks = await db.select().from(parksTable);
  if (existingParks.length > 0) {
    console.log("Database already seeded. Skipping.");
    process.exit(0);
  }

  const [park1, park2] = await db.insert(parksTable).values([
    { name: "Kris Kay Park", address: "100 Kris Kay Park Blvd, Lancaster, PA 17601", totalSites: 500 },
    { name: "Edgewood Village Mobile Home", address: "1700 S Graham Rd, Saginaw, MI 48609", totalSites: 500 },
  ]).returning();

  const siteValues1 = Array.from({ length: 20 }, (_, i) => ({
    parkId: park1.id,
    siteNumber: String(i + 1).padStart(3, "0"),
    status: i < 16 ? "occupied" : "vacant",
    monthlyRent: i % 5 === 0 ? "475" : "525",
  }));
  const siteValues2 = Array.from({ length: 20 }, (_, i) => ({
    parkId: park2.id,
    siteNumber: String(i + 1).padStart(3, "0"),
    status: i < 14 ? "occupied" : "vacant",
    monthlyRent: i % 5 === 0 ? "550" : "600",
  }));

  const sites1 = await db.insert(sitesTable).values(siteValues1).returning();
  const sites2 = await db.insert(sitesTable).values(siteValues2).returning();

  const residentData = [
    { firstName: "James", lastName: "Harrison", phone: "717-555-0101", email: "james.h@email.com" },
    { firstName: "Mary", lastName: "Kowalski", phone: "717-555-0102", email: "mkowalski@email.com" },
    { firstName: "Robert", lastName: "Dalton", phone: "717-555-0103", email: null },
    { firstName: "Linda", lastName: "Nguyen", phone: "717-555-0104", email: "linda.n@email.com" },
    { firstName: "William", lastName: "Carter", phone: "717-555-0105", email: null },
    { firstName: "Barbara", lastName: "Thompson", phone: "717-555-0106", email: "bthompson@email.com" },
    { firstName: "David", lastName: "Miller", phone: "717-555-0107", email: null },
    { firstName: "Susan", lastName: "Johnson", phone: "717-555-0108", email: "sjohnson@email.com" },
    { firstName: "Richard", lastName: "Brown", phone: "717-555-0109", email: null },
    { firstName: "Patricia", lastName: "Davis", phone: "717-555-0110", email: "pdavis@email.com" },
    { firstName: "Charles", lastName: "Wilson", phone: "717-555-0111", email: null },
    { firstName: "Nancy", lastName: "Martinez", phone: "717-555-0112", email: "nmartinez@email.com" },
    { firstName: "Thomas", lastName: "Anderson", phone: "717-555-0113", email: null },
    { firstName: "Karen", lastName: "Taylor", phone: "717-555-0114", email: "ktaylor@email.com" },
    { firstName: "Christopher", lastName: "Moore", phone: "717-555-0115", email: null },
    { firstName: "Betty", lastName: "Jackson", phone: "717-555-0116", email: "bjackson@email.com" },
    { firstName: "Gary", lastName: "White", phone: "717-555-0201", email: null },
    { firstName: "Sandra", lastName: "Harris", phone: "717-555-0202", email: "sharris@email.com" },
    { firstName: "Mark", lastName: "Lewis", phone: "717-555-0203", email: null },
    { firstName: "Donna", lastName: "Robinson", phone: "717-555-0204", email: "drobinson@email.com" },
    { firstName: "Paul", lastName: "Clark", phone: "717-555-0205", email: null },
    { firstName: "Carol", lastName: "Walker", phone: "717-555-0206", email: "cwalker@email.com" },
    { firstName: "Steven", lastName: "Hall", phone: "717-555-0207", email: null },
    { firstName: "Ruth", lastName: "Allen", phone: "717-555-0208", email: "rallen@email.com" },
    { firstName: "Kenneth", lastName: "Young", phone: "717-555-0209", email: null },
    { firstName: "Sharon", lastName: "Hernandez", phone: "717-555-0210", email: "shernandez@email.com" },
    { firstName: "Kevin", lastName: "King", phone: "717-555-0211", email: null },
    { firstName: "Michelle", lastName: "Wright", phone: "717-555-0212", email: "mwright@email.com" },
    { firstName: "Brian", lastName: "Lopez", phone: "717-555-0213", email: null },
    { firstName: "Amanda", lastName: "Hill", phone: "717-555-0214", email: "ahill@email.com" },
  ];

  const occupiedSites1 = sites1.filter(s => s.status === "occupied");
  const occupiedSites2 = sites2.filter(s => s.status === "occupied");

  const residentInserts = [];
  for (let i = 0; i < occupiedSites1.length; i++) {
    const rd = residentData[i];
    residentInserts.push({
      siteId: occupiedSites1[i].id,
      parkId: park1.id,
      firstName: rd.firstName,
      lastName: rd.lastName,
      phone: rd.phone,
      email: rd.email,
      moveInDate: new Date(2020 + (i % 4), (i * 3) % 12, 1),
      status: i < 14 ? "active" : "pending_orientation",
      orientationComplete: i < 14,
      rulesSignedAt: i < 14 ? new Date(2020 + (i % 4), (i * 3) % 12, 5) : null,
    });
  }
  for (let i = 0; i < occupiedSites2.length; i++) {
    const rd = residentData[16 + i];
    residentInserts.push({
      siteId: occupiedSites2[i].id,
      parkId: park2.id,
      firstName: rd.firstName,
      lastName: rd.lastName,
      phone: rd.phone,
      email: rd.email,
      moveInDate: new Date(2019 + (i % 5), (i * 2) % 12, 1),
      status: "active",
      orientationComplete: true,
      rulesSignedAt: new Date(2019 + (i % 5), (i * 2) % 12, 5),
    });
  }

  const residents = await db.insert(residentsTable).values(residentInserts as any).returning();

  await db.insert(vehiclesTable).values([
    { residentId: residents[0].id, siteId: occupiedSites1[0].id, make: "Ford", model: "F-150", year: 2019, color: "Silver", licensePlate: "PAX-7821", state: "PA" },
    { residentId: residents[1].id, siteId: occupiedSites1[1].id, make: "Chevy", model: "Silverado", year: 2021, color: "White", licensePlate: "PAK-4492", state: "PA" },
    { residentId: residents[2].id, siteId: occupiedSites1[2].id, make: "Honda", model: "Civic", year: 2018, color: "Blue", licensePlate: "PAM-3312", state: "PA" },
    { residentId: residents[3].id, siteId: occupiedSites1[3].id, make: "Toyota", model: "Camry", year: 2020, color: "Red", licensePlate: "PAR-9901", state: "PA" },
    { residentId: residents[4].id, siteId: occupiedSites1[4].id, make: "Dodge", model: "Ram", year: 2017, color: "Black", licensePlate: "PAT-5543", state: "PA" },
    { residentId: residents[16].id, siteId: occupiedSites2[0].id, make: "Ford", model: "Escape", year: 2022, color: "Gray", licensePlate: "PAW-1123", state: "PA" },
    { residentId: residents[17].id, siteId: occupiedSites2[1].id, make: "Jeep", model: "Cherokee", year: 2020, color: "Green", licensePlate: "PAY-8834", state: "PA" },
  ]);

  await db.insert(announcementsTable).values([
    { parkId: null, title: "Community-Wide Paving Project", body: "Paving begins Monday, April 7th. Please move vehicles off main roads by 7am. Work will proceed row by row and take approximately 5 days.", priority: "urgent" },
    { parkId: park1.id, title: "Kris Kay Park Spring Cleanup", body: "Annual spring cleanup day is Saturday, April 12th from 8am–noon. Dumpsters will be provided. Please remove any items from your lot perimeter.", priority: "normal" },
    { parkId: park2.id, title: "Water Shutdown Notice – Riverside", body: "Emergency water main repair on March 20th, 9am–3pm. Water will be shut off park-wide. Fill containers in advance.", priority: "emergency" },
    { parkId: null, title: "New Quiet Hours Policy", body: "Effective April 1st, quiet hours are 10pm–7am every night, including weekends. Please respect your neighbors.", priority: "normal" },
  ]);

  await db.insert(bulletinsTable).values([
    { siteId: occupiedSites1[0].id, title: "Lost Cat – Orange Tabby", body: "Missing since Tuesday. Name is Marmalade, orange tabby, white paws. Last seen near Site 003. Please call 717-555-0101 if found.", category: "lost_found", status: "approved" },
    { siteId: occupiedSites1[3].id, title: "Patio Set for Sale", body: "4-piece wicker patio set, great condition. Asking $150. Call 717-555-0104.", category: "for_sale", status: "approved" },
    { siteId: occupiedSites2[2].id, title: "Neighborhood Watch Starting", body: "Looking to start a neighborhood watch group for Edgewood Village Mobile Home. Meeting at the community room Saturday at 6pm.", category: "community", status: "pending" },
    { siteId: occupiedSites1[5].id, title: "Lawn Mower Available to Borrow", body: "I have a push mower anyone can borrow. Just ask at Site 006.", category: "general", status: "approved" },
  ]);

  await db.insert(workOrdersTable).values([
    { siteId: occupiedSites1[1].id, parkId: park1.id, title: "Leaking faucet – kitchen", description: "Faucet leaks continuously even when off. Washer likely needs replacement.", category: "plumbing", status: "open", priority: "medium" },
    { siteId: occupiedSites1[4].id, parkId: park1.id, title: "Power outlet sparking", description: "Outlet in living room sparks when plugging in appliances. Possibly bad wiring.", category: "electrical", status: "in_progress", priority: "high", assignedTo: "Mike T." },
    { siteId: occupiedSites2[0].id, parkId: park2.id, title: "Tree limb over roof", description: "Large branch hanging over the roof after last storm. Needs to be trimmed before it falls.", category: "landscaping", status: "open", priority: "high" },
    { siteId: occupiedSites2[3].id, parkId: park2.id, title: "Skirting falling off", description: "Bottom panel of skirting has detached on the north side.", category: "structural", status: "complete", priority: "low", assignedTo: "Dave R.", completedAt: new Date("2025-03-10") },
    { siteId: occupiedSites1[7].id, parkId: park1.id, title: "Main water line pressure drop", description: "Very low water pressure for the past 3 days.", category: "plumbing", status: "open", priority: "emergency" },
  ]);

  await db.insert(violationsTable).values([
    { siteId: occupiedSites1[6].id, parkId: park1.id, type: "clutter", description: "Multiple items stored outside the home including old furniture, appliances, and bags of garbage. Notice to Comply issued.", status: "open", dueDate: new Date("2025-04-01") },
    { siteId: occupiedSites2[2].id, parkId: park2.id, type: "overgrown_grass", description: "Grass exceeds 8 inches in height, park maximum is 4 inches. Second notice.", status: "open", dueDate: new Date("2025-03-25") },
    { siteId: occupiedSites1[9].id, parkId: park1.id, type: "unauthorized_vehicle", description: "Unlicensed vehicle parked on lot without registration on file.", status: "resolved", resolvedAt: new Date("2025-03-05") },
    { siteId: occupiedSites2[4].id, parkId: park2.id, type: "pet", description: "Resident observed with 2 large dogs exceeding the single-pet policy. Lease review needed.", status: "open", dueDate: new Date("2025-03-30") },
  ]);

  await db.insert(utilityPinsTable).values([
    { parkId: park1.id, type: "water_shutoff", label: "Main Water Shutoff – Park 1", description: "Turn clockwise to close. Located behind the management office.", latitude: 40.0432, longitude: -76.1421, photoUrl: null },
    { parkId: park1.id, type: "fire_hydrant", label: "Hydrant – Row A", description: "At the corner of Row A and Main Loop.", latitude: 40.0441, longitude: -76.1408 },
    { parkId: park1.id, type: "electric_pedestal", label: "Pedestal – Sites 001–020", description: "Main distribution pedestal for first 20 sites.", latitude: 40.0438, longitude: -76.1415 },
    { parkId: park1.id, type: "clean_out", label: "Sewer Cleanout – Center Loop", description: "Access point for jetting the main sewer line.", latitude: 40.0429, longitude: -76.1410 },
    { parkId: park2.id, type: "main_shutoff", label: "Main Shutoff – Riverside", description: "Emergency shutoff for entire park water supply. Located at northeast corner.", latitude: 40.0512, longitude: -76.1389 },
    { parkId: park2.id, type: "gas_riser", label: "Gas Riser – East Row", description: "Gas supply riser for Sites 201–220. Check for rust annually.", latitude: 40.0521, longitude: -76.1375 },
    { parkId: park2.id, type: "fire_hydrant", label: "Hydrant – Riverside Main Entrance", description: "Near the park entrance gate.", latitude: 40.0498, longitude: -76.1391 },
    { parkId: park1.id, type: "trail", label: "Woods Trail – Park Boundary", description: "Utility path through the wooded strip between the two parks. Gas and electric run underneath.", latitude: 40.0465, longitude: -76.1405 },
  ]);

  await db.insert(messagesTable).values([
    { siteId: occupiedSites1[0].id, subject: "Upcoming Paving Notice", body: "Hello Site 001! Please be aware that paving begins Monday. Move your vehicle off the main road by 7am. Thank you!", direction: "staff_to_resident", isRead: true },
    { siteId: occupiedSites1[1].id, subject: "Maintenance Scheduling – Faucet Repair", body: "Hi Site 002, we have your work order for the leaking faucet. A technician will be out Thursday between 9am–12pm. Please confirm someone will be home.", direction: "staff_to_resident", isRead: false },
    { siteId: occupiedSites2[0].id, subject: "Question about guest parking", body: "My daughter is visiting this weekend with her family (2 cars). Where can guests park?", direction: "resident_to_staff", isRead: false },
  ]);

  const today = new Date();
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const paymentInserts = [];
  for (let i = 0; i < Math.min(occupiedSites1.length, 10); i++) {
    const res = residents[i];
    paymentInserts.push({
      siteId: occupiedSites1[i].id,
      residentId: res.id,
      type: "rent",
      amount: "525",
      status: i < 7 ? "paid" : i < 9 ? "pending" : "overdue",
      dueDate: new Date(today.getFullYear(), today.getMonth(), 1),
      paidAt: i < 7 ? new Date(today.getFullYear(), today.getMonth(), 3) : null,
    });
  }
  for (let i = 0; i < Math.min(occupiedSites2.length, 8); i++) {
    const res = residents[16 + i];
    paymentInserts.push({
      siteId: occupiedSites2[i].id,
      residentId: res.id,
      type: "rent",
      amount: "600",
      status: i < 5 ? "paid" : i < 7 ? "pending" : "overdue",
      dueDate: new Date(today.getFullYear(), today.getMonth(), 1),
      paidAt: i < 5 ? new Date(today.getFullYear(), today.getMonth(), 2) : null,
    });
  }
  await db.insert(paymentsTable).values(paymentInserts as any);

  console.log("✅ Database seeded successfully!");
  process.exit(0);
}

seed().catch(err => {
  console.error("Seed failed:", err);
  process.exit(1);
});
