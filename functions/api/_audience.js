import { getSessionCustomer, publicOrigin } from './_shared.js';

export const noCache = {
  'Cache-Control': 'private, no-store',
  'Vary': 'Cookie',
  'X-Robots-Tag': 'noindex, nofollow'
};

// Fail closed without affecting access to the rest of the portal.
export async function audienceConfig({env, request}) {
  if (!env.DB || publicOrigin(request) !== 'https://secretsofwisdom.org' ||
      new URL(request.url).origin !== 'https://secretsofwisdom.org' ||
      env.AUDIENCE_DISABLED === '1') return null;
  try {
    return await env.DB.prepare(
      'SELECT c.id AS customer_id, a.enabled FROM audience_owner a ' +
      'LEFT JOIN customers c ON c.email=a.email AND c.email_verified=1 WHERE a.slot=1'
    ).first();
  } catch { return null; }
}

export async function ownerRequest(ctx) {
  const customer = await getSessionCustomer(ctx.env, ctx.request);
  if (!customer) return false;
  const config = await audienceConfig(ctx);
  return !!config && customer.id === config.customer_id;
}

export function day(offset = 0, now = Date.now()) {
  return new Date(now-offset*86400000).toISOString().slice(0,10);
}
