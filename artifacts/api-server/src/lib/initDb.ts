import { pool } from "@workspace/db";
import bcrypt from "bcryptjs";

const ADMIN_EMAIL = "admin@parkcommand.local";
const ADMIN_PASSWORD = "admin123";

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS parks (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT NOT NULL DEFAULT '',
    total_sites INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS sites (
    id SERIAL PRIMARY KEY,
    park_id INTEGER NOT NULL REFERENCES parks(id),
    site_number TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'vacant',
    monthly_rent NUMERIC(10,2) NOT NULL DEFAULT 500,
    last_inspection_date TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS residents (
    id SERIAL PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES sites(id),
    park_id INTEGER NOT NULL REFERENCES parks(id),
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    move_in_date TIMESTAMP NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending_orientation',
    orientation_complete BOOLEAN NOT NULL DEFAULT FALSE,
    rules_signed_at TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'resident',
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    resident_id INTEGER,
    must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
    last_login_at TIMESTAMP,
    reset_password_token TEXT,
    reset_password_expires_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS vehicles (
    id SERIAL PRIMARY KEY,
    resident_id INTEGER NOT NULL REFERENCES residents(id),
    site_id INTEGER NOT NULL REFERENCES sites(id),
    make TEXT NOT NULL,
    model TEXT NOT NULL,
    year INTEGER NOT NULL,
    color TEXT NOT NULL,
    license_plate TEXT NOT NULL,
    state TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS messages (
    id SERIAL PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES sites(id),
    subject TEXT NOT NULL,
    body TEXT NOT NULL,
    direction TEXT NOT NULL DEFAULT 'staff_to_resident',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    park_id INTEGER,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    priority TEXT NOT NULL DEFAULT 'normal',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS bulletins (
    id SERIAL PRIMARY KEY,
    site_id INTEGER,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS payments (
    id SERIAL PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES sites(id),
    resident_id INTEGER NOT NULL REFERENCES residents(id),
    type TEXT NOT NULL DEFAULT 'rent',
    amount NUMERIC(10,2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    due_date TIMESTAMP NOT NULL,
    paid_at TIMESTAMP,
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS violations (
    id SERIAL PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES sites(id),
    park_id INTEGER NOT NULL REFERENCES parks(id),
    type TEXT NOT NULL,
    description TEXT NOT NULL,
    photo_url TEXT,
    status TEXT NOT NULL DEFAULT 'open',
    due_date TIMESTAMP,
    resolved_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS work_orders (
    id SERIAL PRIMARY KEY,
    site_id INTEGER NOT NULL REFERENCES sites(id),
    park_id INTEGER NOT NULL REFERENCES parks(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'general',
    status TEXT NOT NULL DEFAULT 'open',
    priority TEXT NOT NULL DEFAULT 'medium',
    photo_url TEXT,
    completed_photo_url TEXT,
    assigned_to TEXT,
    tech_notes TEXT,
    closed_by TEXT,
    completed_at TIMESTAMP,
    verified_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS utility_pins (
    id SERIAL PRIMARY KEY,
    park_id INTEGER NOT NULL REFERENCES parks(id),
    type TEXT NOT NULL,
    label TEXT NOT NULL,
    description TEXT,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    photo_url TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP NOT NULL DEFAULT NOW()
  );

  CREATE TABLE IF NOT EXISTS staff_messages (
    id SERIAL PRIMARY KEY,
    from_user_id INTEGER NOT NULL,
    from_name TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT NOW()
  );
`;

const DEFAULT_PARKS = [
  { name: "Kris Kay Park",          address: "1800 S Graham Rd, Saginaw, MI 48609", total_sites: 500 },
  { name: "Edgewood Village",       address: "1700 S Graham Rd, Saginaw, MI 48609", total_sites: 500 },
];

const DEMO_RESIDENTS = [
  // Kris Kay Park
  { park: "Kris Kay Park",    site: "001", first: "James",   last: "Harrison", phone: "989-555-0101", email: "j.harrison@example.com",  status: "active",              orient: true,  daysAgo: 720 },
  { park: "Kris Kay Park",    site: "002", first: "Mary",    last: "Kowalski", phone: "989-555-0102", email: "mary.k@example.com",      status: "active",              orient: true,  daysAgo: 540 },
  { park: "Kris Kay Park",    site: "003", first: "Robert",  last: "Dalton",   phone: "989-555-0103", email: null,                      status: "active",              orient: true,  daysAgo: 1100 },
  { park: "Kris Kay Park",    site: "004", first: "Linda",   last: "Nguyen",   phone: "989-555-0104", email: "linda.nguyen@example.com",status: "active",              orient: true,  daysAgo: 365 },
  { park: "Kris Kay Park",    site: "005", first: "William", last: "Carter",   phone: "989-555-0105", email: "wcarter@example.com",     status: "pending_orientation", orient: false, daysAgo: 12 },
  { park: "Kris Kay Park",    site: "006", first: "Barbara", last: "Thompson", phone: "989-555-0106", email: "bthompson@example.com",   status: "active",              orient: true,  daysAgo: 280 },
  { park: "Kris Kay Park",    site: "007", first: "David",   last: "Miller",   phone: "989-555-0107", email: "dmiller@example.com",     status: "active",              orient: true,  daysAgo: 90 },
  { park: "Kris Kay Park",    site: "008", first: "Susan",   last: "Johnson",  phone: "989-555-0108", email: null,                      status: "active",              orient: true,  daysAgo: 800 },
  { park: "Kris Kay Park",    site: "009", first: "Richard", last: "Brown",    phone: "989-555-0109", email: "rbrown@example.com",      status: "active",              orient: true,  daysAgo: 410 },
  { park: "Kris Kay Park",    site: "010", first: "Patricia",last: "Davis",    phone: "989-555-0110", email: "p.davis@example.com",     status: "active",              orient: true,  daysAgo: 200 },
  { park: "Kris Kay Park",    site: "011", first: "Thomas",  last: "Wilson",   phone: "989-555-0111", email: "twilson@example.com",     status: "active",              orient: true,  daysAgo: 60 },
  { park: "Kris Kay Park",    site: "012", first: "Jennifer",last: "Garcia",   phone: "989-555-0112", email: "jgarcia@example.com",     status: "pending_orientation", orient: false, daysAgo: 5 },
  // Edgewood Village
  { park: "Edgewood Village", site: "A-01",first: "Michael", last: "Anderson", phone: "989-555-0201", email: "m.anderson@example.com",  status: "active",              orient: true,  daysAgo: 950 },
  { park: "Edgewood Village", site: "A-02",first: "Karen",   last: "Martinez", phone: "989-555-0202", email: "kmartinez@example.com",   status: "active",              orient: true,  daysAgo: 320 },
  { park: "Edgewood Village", site: "A-03",first: "Charles", last: "Robinson", phone: "989-555-0203", email: null,                      status: "active",              orient: true,  daysAgo: 1500 },
  { park: "Edgewood Village", site: "A-04",first: "Nancy",   last: "Walker",   phone: "989-555-0204", email: "nancy.w@example.com",     status: "active",              orient: true,  daysAgo: 470 },
  { park: "Edgewood Village", site: "A-05",first: "Daniel",  last: "Hall",     phone: "989-555-0205", email: "dhall@example.com",       status: "active",              orient: true,  daysAgo: 180 },
  { park: "Edgewood Village", site: "A-06",first: "Lisa",    last: "Young",    phone: "989-555-0206", email: "lyoung@example.com",      status: "active",              orient: true,  daysAgo: 220 },
  { park: "Edgewood Village", site: "B-01",first: "Mark",    last: "King",     phone: "989-555-0207", email: "mking@example.com",       status: "active",              orient: true,  daysAgo: 110 },
  { park: "Edgewood Village", site: "B-02",first: "Sandra",  last: "Wright",   phone: "989-555-0208", email: null,                      status: "active",              orient: true,  daysAgo: 660 },
  { park: "Edgewood Village", site: "B-03",first: "Paul",    last: "Lopez",    phone: "989-555-0209", email: "plopez@example.com",      status: "active",              orient: true,  daysAgo: 45 },
  { park: "Edgewood Village", site: "B-04",first: "Donna",   last: "Hill",     phone: "989-555-0210", email: "dhill@example.com",       status: "pending_orientation", orient: false, daysAgo: 8 },
];

const DEMO_VEHICLES = [
  { site: "001",  make: "Ford",      model: "F-150",      year: 2019, color: "Silver", plate: "MI-7K2-901", state: "MI" },
  { site: "002",  make: "Chevrolet", model: "Equinox",    year: 2021, color: "White",  plate: "MI-8L4-223", state: "MI" },
  { site: "003",  make: "Toyota",    model: "Camry",      year: 2017, color: "Black",  plate: "MI-3J9-118", state: "MI" },
  { site: "004",  make: "Honda",     model: "CR-V",       year: 2022, color: "Blue",   plate: "MI-9M1-444", state: "MI" },
  { site: "006",  make: "Jeep",      model: "Wrangler",   year: 2020, color: "Red",    plate: "MI-5N3-787", state: "MI" },
  { site: "007",  make: "Nissan",    model: "Altima",     year: 2018, color: "Gray",   plate: "MI-2P5-992", state: "MI" },
  { site: "008",  make: "Ram",       model: "1500",       year: 2023, color: "Black",  plate: "MI-6Q7-501", state: "MI" },
  { site: "009",  make: "Subaru",    model: "Outback",    year: 2019, color: "Green",  plate: "MI-4R8-330", state: "MI" },
  { site: "010",  make: "Hyundai",   model: "Tucson",     year: 2020, color: "White",  plate: "MI-1S2-665", state: "MI" },
  { site: "A-01", make: "Chevrolet", model: "Silverado",  year: 2016, color: "Blue",   plate: "MI-7T4-848", state: "MI" },
  { site: "A-02", make: "Kia",       model: "Sorento",    year: 2022, color: "Silver", plate: "MI-8U6-219", state: "MI" },
  { site: "A-03", make: "Dodge",     model: "Caravan",    year: 2015, color: "Maroon", plate: "MI-3V8-555", state: "MI" },
  { site: "A-04", make: "Ford",      model: "Escape",     year: 2021, color: "Black",  plate: "MI-9W2-712", state: "MI" },
  { site: "A-05", make: "GMC",       model: "Sierra",     year: 2020, color: "White",  plate: "MI-5X3-104", state: "MI" },
  { site: "B-01", make: "Toyota",    model: "RAV4",       year: 2023, color: "Blue",   plate: "MI-2Y9-877", state: "MI" },
  { site: "B-02", make: "Buick",     model: "Encore",     year: 2018, color: "Tan",    plate: "MI-6Z1-263", state: "MI" },
  { site: "B-03", make: "Chevrolet", model: "Malibu",     year: 2019, color: "Red",    plate: "MI-4A7-590", state: "MI" },
];

const DEMO_WORK_ORDERS = [
  { site: "001",  title: "Leaking kitchen faucet",    desc: "Slow drip from the cold-water valve under the sink.",                category: "plumbing",    priority: "medium", status: "open",       assigned: null,        completedDaysAgo: null, verifiedDaysAgo: null, techNotes: null,                                          closedBy: null },
  { site: "003",  title: "Skirting damaged on east side", desc: "Two panels blew loose during last week's storm.",                category: "structural",  priority: "low",    status: "in_progress",assigned: "Scott S",   completedDaysAgo: null, verifiedDaysAgo: null, techNotes: "Picked up replacement panels, will install Tuesday.", closedBy: null },
  { site: "006",  title: "No heat in living room",    desc: "Furnace running but vents blowing cool air.",                        category: "general",     priority: "high",   status: "in_progress",assigned: "Ali S",     completedDaysAgo: null, verifiedDaysAgo: null, techNotes: "Igniter ordered, ETA 2 days.",                  closedBy: null },
  { site: "008",  title: "Tree branch on roof",       desc: "Large branch fell during storm, needs removal before next rain.",     category: "structural",  priority: "high",   status: "closed",     assigned: "Scott S",   completedDaysAgo: 2,    verifiedDaysAgo: null, techNotes: "Removed branch, no roof damage observed.",      closedBy: "Scott S" },
  { site: "010",  title: "Outdoor outlet not working",desc: "GFCI tripped repeatedly, won't reset.",                              category: "electrical",  priority: "medium", status: "verified",   assigned: "Ali S",     completedDaysAgo: 5,    verifiedDaysAgo: 4,    techNotes: "Replaced GFCI outlet, tested and working.",     closedBy: "Ali S" },
  { site: "A-02", title: "Toilet running constantly", desc: "Master bath toilet won't stop running after flush.",                  category: "plumbing",    priority: "low",    status: "verified",   assigned: "Scott S",   completedDaysAgo: 8,    verifiedDaysAgo: 7,    techNotes: "Replaced flapper valve.",                       closedBy: "Scott S" },
  { site: "A-04", title: "Wasp nest by front door",   desc: "Large nest forming under the awning.",                                category: "pest_control",priority: "medium", status: "closed",     assigned: "Ali S",     completedDaysAgo: 1,    verifiedDaysAgo: null, techNotes: "Treated and removed nest, will recheck in 1 week.", closedBy: "Ali S" },
  { site: "B-01", title: "Loose deck railing",        desc: "Front porch railing wobbles when leaned on.",                         category: "structural",  priority: "medium", status: "open",       assigned: null,        completedDaysAgo: null, verifiedDaysAgo: null, techNotes: null,                                          closedBy: null },
  { site: "B-03", title: "Garbage disposal jammed",   desc: "Disposal hums but won't spin.",                                       category: "plumbing",    priority: "low",    status: "open",       assigned: null,        completedDaysAgo: null, verifiedDaysAgo: null, techNotes: null,                                          closedBy: null },
];

const DEMO_VIOLATIONS = [
  { site: "005",  type: "Unauthorized Vehicle",  desc: "Unregistered car parked overnight on lot for 3+ days.",                   status: "open",      dueDaysAhead: 7 },
  { site: "012",  type: "Lease Violation",       desc: "Trash bins left at curb past pickup day.",                                status: "open",      dueDaysAhead: 5 },
  { site: "A-03", type: "Property Damage",       desc: "Damaged skirting reported by neighbor — needs resident action.",          status: "open",      dueDaysAhead: 14 },
  { site: "A-05", type: "Noise Complaint",       desc: "Loud music after 10 PM, multiple neighbor complaints.",                   status: "resolved",  dueDaysAhead: -3 },
  { site: "B-02", type: "Yard Maintenance",      desc: "Grass exceeds 8 inches; needs to be cut within 7 days.",                  status: "open",      dueDaysAhead: 7 },
];

const DEMO_ANNOUNCEMENTS = [
  { park: "Kris Kay Park",    title: "Water shutoff Tuesday 9am-12pm",     body: "Routine maintenance on the main line. Please plan accordingly. Service will resume by noon.", priority: "high",   daysAgo: 1 },
  { park: "Edgewood Village", title: "Trash pickup moved to Wednesday",    body: "Due to the holiday, this week's trash pickup is one day later than normal.",                priority: "normal", daysAgo: 2 },
  { park: null,               title: "Office hours updated for spring",    body: "The park office is now open 8am-6pm Monday through Saturday. Closed Sundays.",              priority: "normal", daysAgo: 7 },
  { park: "Kris Kay Park",    title: "Annual community BBQ — June 15th",  body: "Join us for our annual summer cookout. Burgers, hot dogs, and games for the kids!",         priority: "normal", daysAgo: 14 },
];

const DEMO_BULLETINS = [
  { title: "Couch for sale - excellent condition",  body: "3-seat sectional, navy blue, less than 2 years old. $200 OBO. Text 989-555-0107.", category: "for_sale",   status: "active" },
  { title: "Lawn mower wanted",                     body: "Looking for a used push mower in working condition. Reasonable price. Site A-04.", category: "wanted",     status: "active" },
  { title: "Free moving boxes",                     body: "Just unpacked — about 20 boxes available. Various sizes. Pickup at site B-01.",     category: "free",       status: "active" },
  { title: "Lost cat - orange tabby",               body: "Last seen near the playground Saturday evening. Answers to Biscuit. Reward offered.", category: "lost_found", status: "active" },
];

const DEMO_PAYMENTS = [
  // site, status, type, amount, dueDaysAgo (negative = future), paidDaysAgo (null if unpaid)
  { site: "001",  type: "rent", amount: "525.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 21 },
  { site: "002",  type: "rent", amount: "525.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 20 },
  { site: "003",  type: "rent", amount: "475.00", status: "overdue", dueDaysAgo: 22, paidDaysAgo: null },
  { site: "004",  type: "rent", amount: "525.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 22 },
  { site: "006",  type: "rent", amount: "525.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 19 },
  { site: "007",  type: "rent", amount: "525.00", status: "pending", dueDaysAgo: -8, paidDaysAgo: null },
  { site: "008",  type: "rent", amount: "475.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 22 },
  { site: "009",  type: "rent", amount: "525.00", status: "overdue", dueDaysAgo: 22, paidDaysAgo: null },
  { site: "010",  type: "rent", amount: "525.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 18 },
  { site: "A-01", type: "rent", amount: "550.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 21 },
  { site: "A-02", type: "rent", amount: "550.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 20 },
  { site: "A-03", type: "rent", amount: "475.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 22 },
  { site: "A-04", type: "rent", amount: "550.00", status: "pending", dueDaysAgo: -8, paidDaysAgo: null },
  { site: "A-05", type: "rent", amount: "550.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 19 },
  { site: "B-01", type: "rent", amount: "550.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 22 },
  { site: "B-02", type: "rent", amount: "525.00", status: "overdue", dueDaysAgo: 22, paidDaysAgo: null },
  { site: "B-03", type: "rent", amount: "550.00", status: "paid",    dueDaysAgo: 22, paidDaysAgo: 21 },
];

const DEMO_MESSAGES = [
  { site: "003",  subject: "Rent reminder", body: "Hi Robert — your rent payment is past due. Please contact the office today to make arrangements. Thanks!", direction: "staff_to_resident" },
  { site: "006",  subject: "Re: No heat",    body: "Thank you for the update! Glad the part is on the way.",                                                  direction: "resident_to_staff" },
  { site: "A-04", subject: "Welcome!",       body: "Hi Nancy — just checking in to see if everything is going well at your new site. Let us know if you need anything.", direction: "staff_to_resident" },
];

const DEMO_UTILITY_PINS = [
  { park: "Kris Kay Park",    type: "water_shutoff",  label: "Main Water Shutoff",   description: "Curb-side, near park entrance.",   lat: 43.349200, lng: -84.011500 },
  { park: "Kris Kay Park",    type: "electric_panel", label: "South Electric Panel", description: "Behind office building.",           lat: 43.349050, lng: -84.011800 },
  { park: "Kris Kay Park",    type: "sewer_cleanout", label: "Sewer Cleanout - Row A",description: "Between sites 005 and 006.",       lat: 43.349100, lng: -84.011650 },
  { park: "Edgewood Village", type: "water_shutoff",  label: "Main Water Shutoff",   description: "Front entrance, west of office.",   lat: 43.347800, lng: -84.013200 },
  { park: "Edgewood Village", type: "gas_meter",      label: "Master Gas Meter",     description: "Locked enclosure behind office.",   lat: 43.347700, lng: -84.013350 },
];

export async function initDb(): Promise<void> {
  if (!process.env.DATABASE_URL) {
    console.warn("[initDb] DATABASE_URL not set — skipping startup migration");
    return;
  }

  try {
    await pool.query(SCHEMA_SQL);
    console.log("[initDb] All tables verified");

    // Migrate existing users table: add password-reset columns if missing
    await pool.query(`
      ALTER TABLE users
        ADD COLUMN IF NOT EXISTS reset_password_token TEXT,
        ADD COLUMN IF NOT EXISTS reset_password_expires_at TIMESTAMP;
    `);
    console.log("[initDb] users table columns verified");

    // Seed parks if empty
    const parksRes = await pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM parks");
    if (parseInt(parksRes.rows[0]?.count ?? "0", 10) === 0) {
      for (const p of DEFAULT_PARKS) {
        await pool.query(
          `INSERT INTO parks (name, address, total_sites) VALUES ($1, $2, $3)`,
          [p.name, p.address, p.total_sites]
        );
      }
      console.log(`[initDb] Seeded ${DEFAULT_PARKS.length} parks`);
    }

    // Seed admin user if no admin exists
    const adminRes = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM users WHERE role = 'admin'"
    );
    if (parseInt(adminRes.rows[0]?.count ?? "0", 10) === 0) {
      const hash = await bcrypt.hash(ADMIN_PASSWORD, 12);
      await pool.query(
        `INSERT INTO users (email, password_hash, role, first_name, last_name)
         VALUES ($1, $2, 'admin', 'Ali', '')
         ON CONFLICT (email) DO NOTHING`,
        [ADMIN_EMAIL, hash]
      );
      console.log(`[initDb] Seeded default admin user: ${ADMIN_EMAIL}`);
    }

    // Seed staff accounts (idempotent — ON CONFLICT DO NOTHING)
    const STAFF_ACCOUNTS = [
      { email: "ali@parkcommand.local",   firstName: "Ali",   lastName: "Staff" },
      { email: "katie@parkcommand.local", firstName: "Katie", lastName: "Staff" },
      { email: "troy@parkcommand.local",  firstName: "Troy",  lastName: "Staff" },
      { email: "jeff@parkcommand.local",  firstName: "Jeff",  lastName: "Staff" },
      { email: "scott@parkcommand.local", firstName: "Scott", lastName: "Staff" },
    ];
    const staffTempPassword = "Park2024!";
    const staffHash = await bcrypt.hash(staffTempPassword, 12);
    for (const s of STAFF_ACCOUNTS) {
      await pool.query(
        `INSERT INTO users (email, password_hash, role, first_name, last_name, must_change_password)
         VALUES ($1, $2, 'staff', $3, $4, TRUE)
         ON CONFLICT (email) DO NOTHING`,
        [s.email, staffHash, s.firstName, s.lastName]
      );
    }
    console.log(`[initDb] Staff accounts seeded (temp password: ${staffTempPassword})`);
    console.log("[initDb] Staff logins: ali, katie, troy, jeff, scott @parkcommand.local");

    // Seed demo data only if residents table is empty (preserves real customer data)
    const resCount = await pool.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM residents");
    if (parseInt(resCount.rows[0]?.count ?? "0", 10) === 0) {
      await seedDemoData();
    }

    console.log("[initDb] Database ready");
  } catch (err) {
    console.error("[initDb] Migration failed:", err);
  }
}

function daysAgoToTimestamp(days: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function getParkId(name: string): Promise<number | null> {
  const r = await pool.query<{ id: number }>("SELECT id FROM parks WHERE name = $1 LIMIT 1", [name]);
  return r.rows[0]?.id ?? null;
}

async function ensureSite(parkId: number, siteNumber: string, monthlyRent: string, status: string): Promise<number> {
  const existing = await pool.query<{ id: number }>(
    "SELECT id FROM sites WHERE park_id = $1 AND site_number = $2 LIMIT 1",
    [parkId, siteNumber]
  );
  if (existing.rows[0]) return existing.rows[0].id;
  const ins = await pool.query<{ id: number }>(
    `INSERT INTO sites (park_id, site_number, status, monthly_rent) VALUES ($1, $2, $3, $4) RETURNING id`,
    [parkId, siteNumber, status, monthlyRent]
  );
  return ins.rows[0].id;
}

const FIRST_NAMES = [
  "Aaron","Abigail","Adam","Alex","Alice","Amanda","Amy","Andrew","Angela","Anthony",
  "April","Ashley","Austin","Brandon","Brenda","Brian","Brittany","Cameron","Carl","Caroline",
  "Catherine","Christina","Christopher","Cody","Connor","Crystal","Cynthia","Dale","Danielle","Debra",
  "Dennis","Diana","Don","Douglas","Dustin","Edward","Eric","Erin","Ethan","Evan",
  "Frank","Gary","George","Gloria","Gregory","Hannah","Harold","Heather","Henry","Holly",
  "Ian","Isaac","Jack","Jacob","Jacqueline","Jake","Janet","Jason","Jeffrey","Jeremy",
  "Joan","Joel","John","Jonathan","Joseph","Joshua","Joyce","Julia","Justin","Kaitlyn",
  "Kayla","Keith","Kelly","Kenneth","Kevin","Kim","Kyle","Larry","Laura","Lawrence",
  "Logan","Madison","Margaret","Marie","Martha","Marvin","Matthew","Megan","Melissa","Natalie",
  "Nicholas","Nicole","Olivia","Patrick","Peggy","Peter","Philip","Rachel","Ralph","Raymond",
  "Rebecca","Roger","Ronald","Rose","Roy","Ruth","Ryan","Samantha","Samuel","Sarah",
  "Scott","Sean","Sharon","Shawn","Shirley","Stephanie","Stephen","Steven","Sylvia","Tammy",
  "Taylor","Teresa","Terry","Theresa","Timothy","Tina","Travis","Tyler","Vanessa","Vincent",
  "Virginia","Walter","Wayne","Wendy","Zachary",
];

const LAST_NAMES = [
  "Adams","Allen","Bailey","Baker","Barnes","Bell","Bennett","Brooks","Bryant","Burns",
  "Butler","Campbell","Carter","Chen","Clark","Cole","Collins","Cook","Cooper","Cox",
  "Cruz","Diaz","Edwards","Evans","Fisher","Flores","Foster","Gomez","Graham","Gray",
  "Green","Griffin","Hayes","Henderson","Hernandez","Howard","Hughes","Hunter","James","Jenkins",
  "Jordan","Kelly","Kim","Lee","Lewis","Long","Mitchell","Moore","Morgan","Morris",
  "Murphy","Murray","Myers","Nelson","Owens","Parker","Patel","Perez","Perry","Peterson",
  "Phillips","Powell","Price","Ramirez","Reed","Reyes","Richardson","Rivera","Roberts","Rodriguez",
  "Rogers","Ross","Russell","Sanchez","Sanders","Scott","Simmons","Singh","Smith","Stewart",
  "Sullivan","Taylor","Torres","Tran","Turner","Wagner","Ward","Washington","Watson","Webb",
  "Wells","West","White","Williams","Wood","Wright","Yamamoto","Young",
];

const VEHICLE_MAKES_MODELS = [
  { make: "Ford",      model: "F-150" },     { make: "Ford",      model: "Escape" },
  { make: "Ford",      model: "Focus" },     { make: "Chevrolet", model: "Silverado" },
  { make: "Chevrolet", model: "Equinox" },   { make: "Chevrolet", model: "Malibu" },
  { make: "Chevrolet", model: "Cruze" },     { make: "Toyota",    model: "Camry" },
  { make: "Toyota",    model: "Corolla" },   { make: "Toyota",    model: "RAV4" },
  { make: "Honda",     model: "Civic" },     { make: "Honda",     model: "CR-V" },
  { make: "Honda",     model: "Accord" },    { make: "Nissan",    model: "Altima" },
  { make: "Nissan",    model: "Rogue" },     { make: "Hyundai",   model: "Elantra" },
  { make: "Hyundai",   model: "Sonata" },    { make: "Kia",       model: "Soul" },
  { make: "Kia",       model: "Forte" },     { make: "Jeep",      model: "Cherokee" },
  { make: "Jeep",      model: "Wrangler" },  { make: "Dodge",     model: "Caravan" },
  { make: "Ram",       model: "1500" },      { make: "GMC",       model: "Sierra" },
  { make: "Buick",     model: "Encore" },    { make: "Subaru",    model: "Outback" },
];
const VEHICLE_COLORS = ["White","Black","Silver","Gray","Blue","Red","Green","Tan","Maroon","Gold"];

function pseudoRand(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generateExtraResidents(): Array<typeof DEMO_RESIDENTS[number]> {
  const out: Array<typeof DEMO_RESIDENTS[number]> = [];
  const rand = pseudoRand(42);
  // Kris Kay Park: sites 013–062 (50 sites)
  for (let n = 13; n <= 62; n++) {
    const site = String(n).padStart(3, "0");
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const phone = `989-555-${String(1000 + n).slice(1)}`;
    const hasEmail = rand() > 0.3;
    const email = hasEmail ? `${first.toLowerCase()}.${last.toLowerCase()}@example.com` : null;
    const daysAgo = Math.floor(rand() * 1500) + 30;
    const isPending = rand() < 0.06;
    out.push({
      park: "Kris Kay Park",
      site,
      first,
      last,
      phone,
      email,
      status: isPending ? "pending_orientation" : "active",
      orient: !isPending,
      daysAgo,
    });
  }
  // Edgewood Village: A-07–A-20 (14) and B-05–B-20 (16) = 30 sites
  const edgeSites: string[] = [];
  for (let n = 7; n <= 20; n++) edgeSites.push(`A-${String(n).padStart(2, "0")}`);
  for (let n = 5; n <= 20; n++) edgeSites.push(`B-${String(n).padStart(2, "0")}`);
  for (let i = 0; i < edgeSites.length; i++) {
    const site = edgeSites[i];
    const first = FIRST_NAMES[Math.floor(rand() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rand() * LAST_NAMES.length)];
    const phone = `989-555-${String(2000 + i + 11).slice(1)}`;
    const hasEmail = rand() > 0.3;
    const email = hasEmail ? `${first.toLowerCase()}.${last.toLowerCase()}@example.com` : null;
    const daysAgo = Math.floor(rand() * 1500) + 30;
    const isPending = rand() < 0.06;
    out.push({
      park: "Edgewood Village",
      site,
      first,
      last,
      phone,
      email,
      status: isPending ? "pending_orientation" : "active",
      orient: !isPending,
      daysAgo,
    });
  }
  return out;
}

async function seedDemoData(): Promise<void> {
  console.log("[initDb] Seeding demo data...");

  const parkIds: Record<string, number> = {};
  for (const p of DEFAULT_PARKS) {
    const id = await getParkId(p.name);
    if (id) parkIds[p.name] = id;
  }

  // Build a site lookup keyed by site_number for the rest of the inserts
  const siteIds: Record<string, { id: number; parkId: number; residentId?: number }> = {};

  const allResidents = [...DEMO_RESIDENTS, ...generateExtraResidents()];

  // Seed sites + residents
  for (const r of allResidents) {
    const parkId = parkIds[r.park];
    if (!parkId) continue;
    const rent = r.park === "Edgewood Village" ? "550.00" : "525.00";
    const siteId = await ensureSite(parkId, r.site, rent, "occupied");
    siteIds[r.site] = { id: siteId, parkId };

    const resInsert = await pool.query<{ id: number }>(
      `INSERT INTO residents (site_id, park_id, first_name, last_name, phone, email, move_in_date, status, orientation_complete)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [siteId, parkId, r.first, r.last, r.phone, r.email, daysAgoToTimestamp(r.daysAgo), r.status, r.orient]
    );
    siteIds[r.site].residentId = resInsert.rows[0].id;
  }
  console.log(`[initDb] Seeded ${allResidents.length} residents`);

  // Generate vehicles + payments for the auto-generated residents (skip the original hand-crafted ones)
  const handcraftedSites = new Set(DEMO_RESIDENTS.map((r) => r.site));
  const rand = pseudoRand(99);
  const generatedExtras = allResidents.filter((r) => !handcraftedSites.has(r.site));
  for (let i = 0; i < generatedExtras.length; i++) {
    const r = generatedExtras[i];
    const s = siteIds[r.site];
    if (!s?.residentId) continue;
    const rent = r.park === "Edgewood Village" ? "550.00" : "525.00";

    // ~80% have a registered vehicle
    if (rand() < 0.8) {
      const v = VEHICLE_MAKES_MODELS[Math.floor(rand() * VEHICLE_MAKES_MODELS.length)];
      const color = VEHICLE_COLORS[Math.floor(rand() * VEHICLE_COLORS.length)];
      const year = 2012 + Math.floor(rand() * 13);
      const plateNum = String(1000 + i).slice(0, 4);
      const plate = `MI-${String.fromCharCode(65 + (i % 26))}${plateNum}-${String(100 + i).slice(0, 3)}`;
      await pool.query(
        `INSERT INTO vehicles (resident_id, site_id, make, model, year, color, license_plate, state)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'MI')`,
        [s.residentId, s.id, v.make, v.model, year, color, plate]
      );
    }

    // Current month rent payment: ~70% paid, 20% pending, 10% overdue
    const roll = rand();
    let status: string;
    let paidAt: Date | null = null;
    if (roll < 0.7) {
      status = "paid";
      paidAt = daysAgoToTimestamp(Math.floor(rand() * 10) + 18);
    } else if (roll < 0.9) {
      status = "pending";
    } else {
      status = "overdue";
    }
    await pool.query(
      `INSERT INTO payments (site_id, resident_id, type, amount, status, due_date, paid_at)
       VALUES ($1, $2, 'rent', $3, $4, $5, $6)`,
      [s.id, s.residentId, rent, status, daysAgoToTimestamp(22), paidAt]
    );
  }
  console.log(`[initDb] Seeded vehicles and rent payments for ${generatedExtras.length} additional residents`);

  // Vehicles
  let vehCount = 0;
  for (const v of DEMO_VEHICLES) {
    const s = siteIds[v.site];
    if (!s?.residentId) continue;
    await pool.query(
      `INSERT INTO vehicles (resident_id, site_id, make, model, year, color, license_plate, state)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [s.residentId, s.id, v.make, v.model, v.year, v.color, v.plate, v.state]
    );
    vehCount++;
  }
  console.log(`[initDb] Seeded ${vehCount} vehicles`);

  // Work orders
  let woCount = 0;
  for (const w of DEMO_WORK_ORDERS) {
    const s = siteIds[w.site];
    if (!s) continue;
    const completedAt = w.completedDaysAgo != null ? daysAgoToTimestamp(w.completedDaysAgo) : null;
    const verifiedAt = w.verifiedDaysAgo != null ? daysAgoToTimestamp(w.verifiedDaysAgo) : null;
    await pool.query(
      `INSERT INTO work_orders (site_id, park_id, title, description, category, status, priority, assigned_to, tech_notes, closed_by, completed_at, verified_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [s.id, s.parkId, w.title, w.desc, w.category, w.status, w.priority, w.assigned, w.techNotes, w.closedBy, completedAt, verifiedAt]
    );
    woCount++;
  }
  console.log(`[initDb] Seeded ${woCount} work orders`);

  // Violations
  let vCount = 0;
  for (const v of DEMO_VIOLATIONS) {
    const s = siteIds[v.site];
    if (!s) continue;
    const dueDate = daysAgoToTimestamp(-v.dueDaysAhead);
    const resolvedAt = v.status === "resolved" ? daysAgoToTimestamp(2) : null;
    await pool.query(
      `INSERT INTO violations (site_id, park_id, type, description, status, due_date, resolved_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [s.id, s.parkId, v.type, v.desc, v.status, dueDate, resolvedAt]
    );
    vCount++;
  }
  console.log(`[initDb] Seeded ${vCount} violations`);

  // Payments
  let pCount = 0;
  for (const pay of DEMO_PAYMENTS) {
    const s = siteIds[pay.site];
    if (!s?.residentId) continue;
    const dueDate = daysAgoToTimestamp(pay.dueDaysAgo);
    const paidAt = pay.paidDaysAgo != null ? daysAgoToTimestamp(pay.paidDaysAgo) : null;
    await pool.query(
      `INSERT INTO payments (site_id, resident_id, type, amount, status, due_date, paid_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [s.id, s.residentId, pay.type, pay.amount, pay.status, dueDate, paidAt]
    );
    pCount++;
  }
  console.log(`[initDb] Seeded ${pCount} payments`);

  // Announcements
  for (const a of DEMO_ANNOUNCEMENTS) {
    const parkId = a.park ? parkIds[a.park] : null;
    await pool.query(
      `INSERT INTO announcements (park_id, title, body, priority, created_at) VALUES ($1, $2, $3, $4, $5)`,
      [parkId, a.title, a.body, a.priority, daysAgoToTimestamp(a.daysAgo)]
    );
  }
  console.log(`[initDb] Seeded ${DEMO_ANNOUNCEMENTS.length} announcements`);

  // Bulletins
  for (const b of DEMO_BULLETINS) {
    await pool.query(
      `INSERT INTO bulletins (title, body, category, status) VALUES ($1, $2, $3, $4)`,
      [b.title, b.body, b.category, b.status]
    );
  }
  console.log(`[initDb] Seeded ${DEMO_BULLETINS.length} bulletins`);

  // Messages
  let mCount = 0;
  for (const m of DEMO_MESSAGES) {
    const s = siteIds[m.site];
    if (!s) continue;
    await pool.query(
      `INSERT INTO messages (site_id, subject, body, direction) VALUES ($1, $2, $3, $4)`,
      [s.id, m.subject, m.body, m.direction]
    );
    mCount++;
  }
  console.log(`[initDb] Seeded ${mCount} messages`);

  // Utility pins
  let uCount = 0;
  for (const u of DEMO_UTILITY_PINS) {
    const parkId = parkIds[u.park];
    if (!parkId) continue;
    await pool.query(
      `INSERT INTO utility_pins (park_id, type, label, description, latitude, longitude)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [parkId, u.type, u.label, u.description, u.lat, u.lng]
    );
    uCount++;
  }
  console.log(`[initDb] Seeded ${uCount} utility pins`);

  console.log("[initDb] Demo data seeding complete");
}
