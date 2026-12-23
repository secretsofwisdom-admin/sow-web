// POST /api/account/update  { name?, newsletter? } — updates profile fields.
import { json, getSessionCustomer } from "../_shared.js";
import { syncNewsletter } from "../_mailerlite.js";

export async function onRequestPost(context) {
  const { request, env } = context;
  const customer = await getSessionCustomer(env, request);
  if (!customer) return json({ error: "Not signed in." }, 401);

  const body = await request.json().catch(() => ({}));
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : undefined;
  if (body.newsletter !== undefined && typeof body.newsletter !== "boolean") {
    return json({ error: "Invalid newsletter preference." }, 400);
  }
  const newsletter = body.newsletter;

  if (name !== undefined) {
    await env.DB.prepare("UPDATE customers SET name = ? WHERE id = ?").bind(name || null, customer.id).run();
  }
  if (newsletter !== undefined) {
    const save = value => env.DB.prepare("UPDATE customers SET newsletter = ? WHERE id = ?")
      .bind(value, customer.id).run();
    // Always retain a local opt-out. A saved preference is not proof of delivery.
    if (!newsletter) await save(0);
    const attempt = async () => {
      try {
        const result = await syncNewsletter(env, {
          email: customer.email,
          name: name !== undefined ? name : customer.name,
          subscribed: newsletter,
        });
        return result?.data?.status === (newsletter ? "active" : "unsubscribed");
      } catch {
        return false;
      }
    };
    let confirmed = await attempt();
    if (!confirmed && !newsletter && env.MAILERLITE_API_KEY) {
      // Retry only while the recorded preference is still off.
      const current = await env.DB.prepare("SELECT newsletter FROM customers WHERE id = ?").bind(customer.id).first();
      if (current?.newsletter === 0) confirmed = await attempt();
    }
    if (!confirmed) {
      return json({ success: false, optOutSaved: !newsletter, error: "Newsletter change not confirmed." }, 503);
    }
    if (newsletter) await save(1);
  }
  return json({ success: true });
}
