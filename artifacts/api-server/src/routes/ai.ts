import { Router, type IRouter } from "express";
import { GoogleGenerativeAI, type FunctionDeclaration, SchemaType } from "@google/generative-ai";
import { db } from "@workspace/db";
import {
  residentsTable, sitesTable, parksTable,
  workOrdersTable, violationsTable, messagesTable, paymentsTable
} from "@workspace/db";
import { eq, ilike, or } from "drizzle-orm";

const router: IRouter = Router();

// ─── Auth guard: staff/admin only ────────────────────────────────────────────
router.use((req, res, next) => {
  const role = (req.session as any)?.user?.role;
  if (role !== "admin" && role !== "staff") {
    return res.status(403).json({ error: "Access denied" });
  }
  next();
});

// ─── Gemini setup ─────────────────────────────────────────────────────────────
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

const SYSTEM_INSTRUCTION = `You are Able, the AI park management assistant for LotLogic Community Management Engine, serving Kris Kay Park (1800 S Graham Rd) and Edgewood Village Mobile Home (1700 S Graham Rd) in Saginaw, MI — approximately 1,000 total sites combined.

You help park management staff with their daily tasks. You are friendly, professional, and efficient. You have access to the park's full database and can take real actions.

You can:
- Look up residents, sites, vehicles, and payment history
- Create and update work orders
- Issue violations to residents
- Send messages directly to residents at their site
- Update resident information

Always confirm the details before taking any action that creates or modifies data. After taking an action, tell the user clearly what you did.

When searching for a resident, search by name, site number, or phone number. Always show key details like name, site number, and contact info.

Keep responses concise and helpful. If you can't find someone, suggest alternative searches.`;

// ─── Tool declarations ────────────────────────────────────────────────────────
const tools: FunctionDeclaration[] = [
  {
    name: "search_residents",
    description: "Search for residents by name, site number, or phone number. Returns a list of matching residents.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        query: { type: SchemaType.STRING, description: "Name, site number, or phone to search for" }
      },
      required: ["query"]
    }
  },
  {
    name: "get_resident_details",
    description: "Get full details of a specific resident including their site, payments, work orders, and violations.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        resident_id: { type: SchemaType.NUMBER, description: "The resident's ID" }
      },
      required: ["resident_id"]
    }
  },
  {
    name: "list_work_orders",
    description: "List work orders, optionally filtered by status or site.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        status: { type: SchemaType.STRING, description: "Filter by status: open, in_progress, complete, cancelled" },
        site_id: { type: SchemaType.NUMBER, description: "Filter by site ID" }
      }
    }
  },
  {
    name: "create_work_order",
    description: "Create a new maintenance work order for a site.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        site_id:     { type: SchemaType.NUMBER, description: "The site ID where the work is needed" },
        title:       { type: SchemaType.STRING, description: "Brief title of the issue" },
        description: { type: SchemaType.STRING, description: "Detailed description of the problem" },
        category:    { type: SchemaType.STRING, description: "Category: general, plumbing, electrical, structural, landscaping, pest_control" },
        priority:    { type: SchemaType.STRING, description: "Priority: low, medium, high, emergency" },
        assigned_to: { type: SchemaType.STRING, description: "Tech name to assign to (Ali S or Scott S), optional" }
      },
      required: ["site_id", "title", "description", "category", "priority"]
    }
  },
  {
    name: "update_work_order",
    description: "Update an existing work order's status, assignment, or notes.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        work_order_id: { type: SchemaType.NUMBER, description: "The work order ID" },
        status:       { type: SchemaType.STRING, description: "New status: open, in_progress, complete, cancelled" },
        assigned_to:  { type: SchemaType.STRING, description: "Tech to assign" },
        tech_notes:   { type: SchemaType.STRING, description: "Notes from the tech" },
        closed_by:    { type: SchemaType.STRING, description: "Name of tech who closed/verified the order" }
      },
      required: ["work_order_id"]
    }
  },
  {
    name: "issue_violation",
    description: "Issue a violation notice to a resident at their site.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        site_id:     { type: SchemaType.NUMBER, description: "The site ID to issue the violation to" },
        type:        { type: SchemaType.STRING, description: "Violation type (e.g. 'Noise Complaint', 'Unauthorized Vehicle', 'Lease Violation', 'Trash Violation', 'Pet Violation')" },
        description: { type: SchemaType.STRING, description: "Detailed description of the violation" }
      },
      required: ["site_id", "type", "description"]
    }
  },
  {
    name: "send_message",
    description: "Send a message from management to a resident at their site.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        site_id: { type: SchemaType.NUMBER, description: "The site ID of the resident to message" },
        subject: { type: SchemaType.STRING, description: "Message subject" },
        body:    { type: SchemaType.STRING, description: "Message body/content" }
      },
      required: ["site_id", "subject", "body"]
    }
  },
  {
    name: "update_resident",
    description: "Update resident information such as phone, email, status, or notes.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        resident_id: { type: SchemaType.NUMBER, description: "The resident's ID" },
        phone:       { type: SchemaType.STRING, description: "New phone number" },
        email:       { type: SchemaType.STRING, description: "New email address" },
        status:      { type: SchemaType.STRING, description: "New status: active, inactive, pending_orientation, evicted" },
        notes:       { type: SchemaType.STRING, description: "Management notes about the resident" },
        orientation_complete: { type: SchemaType.BOOLEAN, description: "Whether orientation has been completed" }
      },
      required: ["resident_id"]
    }
  },
  {
    name: "list_violations",
    description: "List violations, optionally filtered by site or status.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        site_id: { type: SchemaType.NUMBER, description: "Filter by site ID" },
        status:  { type: SchemaType.STRING, description: "Filter by status: open, resolved" }
      }
    }
  },
  {
    name: "get_site_info",
    description: "Get information about a specific site by its site number.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        site_number: { type: SchemaType.STRING, description: "The site number (e.g. '42', 'A12')" }
      },
      required: ["site_number"]
    }
  },
  {
    name: "list_payments",
    description: "List payments for a resident or all residents.",
    parameters: {
      type: SchemaType.OBJECT,
      properties: {
        resident_id: { type: SchemaType.NUMBER, description: "Filter by resident ID" },
        status:      { type: SchemaType.STRING, description: "Filter by status: paid, pending, overdue" }
      }
    }
  }
];

// ─── Tool execution ───────────────────────────────────────────────────────────
async function executeTool(name: string, args: Record<string, any>): Promise<string> {
  try {
    switch (name) {

      case "search_residents": {
        const q = `%${args.query}%`;
        const rows = await db
          .select({
            id: residentsTable.id,
            firstName: residentsTable.firstName,
            lastName: residentsTable.lastName,
            phone: residentsTable.phone,
            email: residentsTable.email,
            siteId: residentsTable.siteId,
            siteNumber: sitesTable.siteNumber,
            status: residentsTable.status,
          })
          .from(residentsTable)
          .innerJoin(sitesTable, eq(residentsTable.siteId, sitesTable.id))
          .where(or(
            ilike(residentsTable.firstName, q),
            ilike(residentsTable.lastName, q),
            ilike(residentsTable.phone, q),
            ilike(sitesTable.siteNumber, q)
          ))
          .limit(10);
        return rows.length
          ? JSON.stringify(rows)
          : `No residents found matching "${args.query}".`;
      }

      case "get_resident_details": {
        const [res] = await db
          .select()
          .from(residentsTable)
          .innerJoin(sitesTable, eq(residentsTable.siteId, sitesTable.id))
          .where(eq(residentsTable.id, args.resident_id));
        if (!res) return "Resident not found.";

        const [wos, viols, pays] = await Promise.all([
          db.select().from(workOrdersTable).where(eq(workOrdersTable.siteId, res.residents.siteId)),
          db.select().from(violationsTable).where(eq(violationsTable.siteId, res.residents.siteId)),
          db.select().from(paymentsTable).where(eq(paymentsTable.residentId, args.resident_id)).limit(5),
        ]);
        return JSON.stringify({
          resident: { ...res.residents },
          site: { ...res.sites },
          recentWorkOrders: wos.slice(-3),
          violations: viols.slice(-3),
          recentPayments: pays,
        });
      }

      case "list_work_orders": {
        let query = db.select({ ...workOrdersTable, siteNumber: sitesTable.siteNumber })
          .from(workOrdersTable)
          .innerJoin(sitesTable, eq(workOrdersTable.siteId, sitesTable.id)) as any;
        if (args.status) query = query.where(eq(workOrdersTable.status, args.status));
        else if (args.site_id) query = query.where(eq(workOrdersTable.siteId, args.site_id));
        const rows = await query.limit(20);
        return rows.length ? JSON.stringify(rows) : "No work orders found.";
      }

      case "create_work_order": {
        const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, args.site_id));
        if (!site) return `Site ID ${args.site_id} not found.`;
        const [wo] = await db.insert(workOrdersTable).values({
          siteId: args.site_id,
          parkId: site.parkId,
          title: args.title,
          description: args.description,
          category: args.category,
          priority: args.priority,
          assignedTo: args.assigned_to ?? null,
          status: "open",
        }).returning();
        return `Work order created successfully. ID: ${wo.id}, Site: ${site.siteNumber}, Title: "${wo.title}", Priority: ${wo.priority}, Assigned to: ${wo.assignedTo || "Unassigned"}.`;
      }

      case "update_work_order": {
        const up: Record<string, any> = {};
        if (args.status)      up.status      = args.status;
        if (args.assigned_to) up.assignedTo  = args.assigned_to;
        if (args.tech_notes)  up.techNotes   = args.tech_notes;
        if (args.closed_by)   { up.closedBy = args.closed_by; up.verifiedAt = new Date(); up.completedAt = new Date(); up.status = "complete"; }
        const [updated] = await db.update(workOrdersTable).set(up).where(eq(workOrdersTable.id, args.work_order_id)).returning();
        return updated ? `Work order #${args.work_order_id} updated successfully.` : "Work order not found.";
      }

      case "issue_violation": {
        const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, args.site_id));
        if (!site) return `Site ID ${args.site_id} not found.`;
        const [v] = await db.insert(violationsTable).values({
          siteId: args.site_id,
          parkId: site.parkId,
          type: args.type,
          description: args.description,
          status: "open",
        }).returning();
        return `Violation issued successfully. ID: ${v.id}, Site: ${site.siteNumber}, Type: "${v.type}".`;
      }

      case "send_message": {
        const [site] = await db.select().from(sitesTable).where(eq(sitesTable.id, args.site_id));
        if (!site) return `Site ID ${args.site_id} not found.`;
        await db.insert(messagesTable).values({
          siteId: args.site_id,
          subject: args.subject,
          body: args.body,
          direction: "staff_to_resident",
        });
        return `Message sent to Site ${site.siteNumber}. Subject: "${args.subject}".`;
      }

      case "update_resident": {
        const up: Record<string, any> = {};
        if (args.phone !== undefined) up.phone = args.phone;
        if (args.email !== undefined) up.email = args.email;
        if (args.status !== undefined) up.status = args.status;
        if (args.notes !== undefined) up.notes = args.notes;
        if (args.orientation_complete !== undefined) up.orientationComplete = args.orientation_complete;
        const [updated] = await db.update(residentsTable).set(up).where(eq(residentsTable.id, args.resident_id)).returning();
        return updated ? `Resident #${args.resident_id} updated successfully.` : "Resident not found.";
      }

      case "list_violations": {
        let query = db.select({ ...violationsTable, siteNumber: sitesTable.siteNumber })
          .from(violationsTable)
          .innerJoin(sitesTable, eq(violationsTable.siteId, sitesTable.id)) as any;
        if (args.site_id) query = query.where(eq(violationsTable.siteId, args.site_id));
        else if (args.status) query = query.where(eq(violationsTable.status, args.status));
        const rows = await query.limit(20);
        return rows.length ? JSON.stringify(rows) : "No violations found.";
      }

      case "get_site_info": {
        const rows = await db
          .select({ ...sitesTable, parkName: parksTable.name })
          .from(sitesTable)
          .innerJoin(parksTable, eq(sitesTable.parkId, parksTable.id))
          .where(eq(sitesTable.siteNumber, args.site_number));
        if (!rows.length) return `Site #${args.site_number} not found.`;
        const site = rows[0];
        const [resident] = await db.select().from(residentsTable).where(eq(residentsTable.siteId, site.id));
        return JSON.stringify({ site, currentResident: resident ?? null });
      }

      case "list_payments": {
        let query = db.select().from(paymentsTable) as any;
        if (args.resident_id) query = query.where(eq(paymentsTable.residentId, args.resident_id));
        else if (args.status)  query = query.where(eq(paymentsTable.status, args.status));
        const rows = await query.limit(20);
        return rows.length ? JSON.stringify(rows) : "No payments found.";
      }

      default:
        return `Unknown tool: ${name}`;
    }
  } catch (err: any) {
    return `Error executing ${name}: ${err.message}`;
  }
}

// ─── Chat endpoint ────────────────────────────────────────────────────────────
router.post("/ai/chat", async (req, res) => {
  try {
    const { messages } = req.body as {
      messages: { role: "user" | "model"; parts: { text: string }[] }[];
    };

    if (!messages?.length) return res.status(400).json({ error: "messages required" });

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: SYSTEM_INSTRUCTION,
      tools: [{ functionDeclarations: tools }],
    });

    const history = messages.slice(0, -1).map(({ role, parts }: { role: string; parts: { text: string }[] }) => ({
      role,
      parts: parts.map(p => ({ text: p.text })),
    }));
    const chat = model.startChat({ history });
    const lastMessage = messages[messages.length - 1];

    const actions: string[] = [];
    let result = await chat.sendMessage(lastMessage.parts.map(p => p.text).join("\n"));

    // Function calling loop — max 6 rounds
    for (let i = 0; i < 6; i++) {
      const candidate = result.response.candidates?.[0];
      if (!candidate) break;

      const fnCalls = candidate.content.parts.filter(p => p.functionCall);
      if (!fnCalls.length) break;

      const fnResponses = await Promise.all(
        fnCalls.map(async part => {
          const fn = part.functionCall!;
          const output = await executeTool(fn.name, fn.args as Record<string, any>);
          actions.push(`${fn.name}(${JSON.stringify(fn.args)})`);
          return {
            functionResponse: { name: fn.name, response: { result: output } }
          };
        })
      );

      result = await chat.sendMessage(fnResponses);
    }

    const text = result.response.text();
    res.json({ reply: text, actions });
  } catch (err: any) {
    console.error("AI chat error:", err);
    res.status(500).json({ error: err.message ?? "AI error" });
  }
});

export default router;
