// Only return flags for the current viewer. Never expose the owner ID.
import { json, getSessionCustomer } from "../_shared.js";
import { audienceConfig, noCache } from "../_audience.js";

export async function onRequestGet(context) {
  const { request, env } = context;
  const [customer, config] = await Promise.all([
    getSessionCustomer(env, request), audienceConfig(context)
  ]);
  const audienceEnabled = config?.enabled === 1;
  if (!customer) return json({ authenticated: false, audienceEnabled }, 200, noCache);
  return json({
    authenticated: true,
    audienceOwner: !!config && config.customer_id === customer.id,
    audienceEnabled,
    email: customer.email,
    name: customer.name || "",
    newsletter: !!customer.newsletter,
    memberSince: customer.created_at,
  }, 200, noCache);
}
