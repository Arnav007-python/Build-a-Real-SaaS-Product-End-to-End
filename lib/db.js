import fs from "fs";
import path from "path";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "invoiceflow.json");

if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const initialState = {
  counters: { users: 0, clients: 0, invoices: 0 },
  users: [],
  sessions: [],
  clients: [],
  invoices: []
};

function readState() {
  if (!fs.existsSync(dbPath)) return structuredClone(initialState);
  return JSON.parse(fs.readFileSync(dbPath, "utf8"));
}

function writeState(state) {
  fs.writeFileSync(dbPath, JSON.stringify(state, null, 2));
}

function now() {
  return new Date().toISOString();
}

function nextId(state, table) {
  state.counters[table] += 1;
  return state.counters[table];
}

function publicUser(user) {
  return user ? { ...user } : null;
}

function invoiceWithClient(state, invoice) {
  const client = state.clients.find((item) => item.id === invoice.client_id);
  return {
    ...invoice,
    client_name: client?.name,
    email: client?.email,
    company: client?.company,
    address: client?.address
  };
}

const db = {
  prepare(sql) {
    return {
      run(...args) {
        const state = readState();

        if (sql.startsWith("INSERT INTO users")) {
          const [email, password_hash] = args;
          if (state.users.some((user) => user.email === email)) throw new Error("duplicate email");
          const id = nextId(state, "users");
          state.users.push({
            id,
            email,
            password_hash,
            plan: "free",
            stripe_customer_id: null,
            stripe_subscription_id: null,
            subscription_status: "free",
            created_at: now()
          });
          writeState(state);
          return { lastInsertRowid: id, changes: 1 };
        }

        if (sql.startsWith("INSERT INTO sessions")) {
          const [token, user_id, expires_at] = args;
          state.sessions.push({ token, user_id, expires_at, created_at: now() });
          writeState(state);
          return { changes: 1 };
        }

        if (sql.startsWith("DELETE FROM sessions")) {
          const [token] = args;
          const before = state.sessions.length;
          state.sessions = state.sessions.filter((session) => session.token !== token);
          writeState(state);
          return { changes: before - state.sessions.length };
        }

        if (sql.startsWith("INSERT INTO clients")) {
          const [user_id, name, email, company, address] = args;
          const id = nextId(state, "clients");
          state.clients.push({ id, user_id, name, email, company, address, created_at: now() });
          writeState(state);
          return { lastInsertRowid: id, changes: 1 };
        }

        if (sql.includes("INSERT INTO invoices")) {
          const [user_id, client_id, invoice_number, due_date, notes, line_items, total_cents] = args;
          const id = nextId(state, "invoices");
          state.invoices.push({
            id,
            user_id,
            client_id,
            invoice_number,
            status: "unpaid",
            due_date,
            notes,
            line_items,
            total_cents,
            created_at: now()
          });
          writeState(state);
          return { lastInsertRowid: id, changes: 1 };
        }

        if (sql.startsWith("UPDATE invoices SET status")) {
          const [id, user_id] = args;
          const invoice = state.invoices.find((item) => item.id === id && item.user_id === user_id);
          if (invoice) invoice.status = "paid";
          writeState(state);
          return { changes: invoice ? 1 : 0 };
        }

        if (sql.startsWith("UPDATE users SET stripe_customer_id")) {
          const [stripe_customer_id, id] = args;
          const user = state.users.find((item) => item.id === id);
          if (user) user.stripe_customer_id = stripe_customer_id;
          writeState(state);
          return { changes: user ? 1 : 0 };
        }

        if (sql.includes("SET plan = ?, stripe_customer_id")) {
          const [plan, stripe_customer_id, stripe_subscription_id, subscription_status, id] = args;
          const user = state.users.find((item) => item.id === id);
          if (user) Object.assign(user, { plan, stripe_customer_id, stripe_subscription_id, subscription_status });
          writeState(state);
          return { changes: user ? 1 : 0 };
        }

        if (sql.startsWith("UPDATE users SET plan = ?, subscription_status")) {
          const [plan, subscription_status, stripe_subscription_id] = args;
          const user = state.users.find((item) => item.stripe_subscription_id === stripe_subscription_id);
          if (user) Object.assign(user, { plan, subscription_status });
          writeState(state);
          return { changes: user ? 1 : 0 };
        }

        if (sql.includes("WHERE stripe_subscription_id = ?")) {
          const [stripe_subscription_id] = args;
          const user = state.users.find((item) => item.stripe_subscription_id === stripe_subscription_id);
          if (user) Object.assign(user, { plan: "free", subscription_status: "canceled", stripe_subscription_id: null });
          writeState(state);
          return { changes: user ? 1 : 0 };
        }

        if (sql.includes("WHERE id = ?")) {
          const [id] = args;
          const user = state.users.find((item) => item.id === id);
          if (user) Object.assign(user, { plan: "free", subscription_status: "canceled", stripe_subscription_id: null });
          writeState(state);
          return { changes: user ? 1 : 0 };
        }

        throw new Error(`Unsupported run query: ${sql}`);
      },

      get(...args) {
        const state = readState();

        if (sql.includes("FROM sessions") && sql.includes("JOIN users")) {
          const [token] = args;
          const session = state.sessions.find(
            (item) => item.token === token && new Date(item.expires_at).getTime() > Date.now()
          );
          return publicUser(state.users.find((user) => user.id === session?.user_id));
        }

        if (sql.startsWith("SELECT * FROM users WHERE email")) {
          const [email] = args;
          return publicUser(state.users.find((user) => user.email === email));
        }

        if (sql.startsWith("SELECT COUNT(*) AS count FROM invoices")) {
          const [user_id] = args;
          return { count: state.invoices.filter((invoice) => invoice.user_id === user_id).length };
        }

        if (sql.includes("FROM invoices JOIN clients") && sql.includes("WHERE invoices.id")) {
          const [id, user_id] = args;
          const invoice = state.invoices.find((item) => item.id === id && item.user_id === user_id);
          return invoice ? invoiceWithClient(state, invoice) : null;
        }

        throw new Error(`Unsupported get query: ${sql}`);
      },

      all(...args) {
        const state = readState();
        if (sql.includes("FROM invoices JOIN clients") && sql.includes("WHERE invoices.user_id")) {
          const [user_id] = args;
          return state.invoices
            .filter((invoice) => invoice.user_id === user_id)
            .sort((a, b) => b.created_at.localeCompare(a.created_at))
            .map((invoice) => invoiceWithClient(state, invoice));
        }
        throw new Error(`Unsupported all query: ${sql}`);
      }
    };
  }
};

export default db;
