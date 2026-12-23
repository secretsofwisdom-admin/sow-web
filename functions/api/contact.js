const topics = {
  "general": "General question",
  "discovery": "Free introductory call",
  "fengshui": "Feng Shui · introductory call",
  "bazi": "BaZi · introductory call",
  "luckPortal": "Personal Luck Portal · $95",
  "qimen": "Qi Men Oracle · $20",
  "tarotWritten": "Written Tarot · $44",
  "tarotLive": "Live Tarot · $66",
  "dateMinor": "Minor event · $50",
  "dateMajor": "Major event · $130",
  "cancel": "Cancel or change an order",
  "privacy": "Privacy or unsubscribe"
};

export async function onRequestPost(context) {
  const { request, env } = context;

  try {
    const formData = await request.formData();
    const name = formData.get("name")?.trim();
    const email = formData.get("email")?.trim();
    const message = formData.get("message")?.trim();

    const service = formData.get("service") || "general";
    if (formData.get("company")) return Response.json({ success: true });
    if (typeof service !== "string" || !Object.hasOwn(topics, service) ||
        !name || !email || !message || /[\r\n]/.test(name + email)) {
      return new Response(JSON.stringify({ error: "All fields are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const language = formData.get("language") === "ru" ? "RU" : "EN";
    const topic = topics[service];
    const instruction = ["cancel", "privacy", "general"].includes(service)
      ? "Handle the request below. Do not ask for payment."
      : ["discovery", "bazi", "fengshui"].includes(service)
        ? "Free introductory call. Confirm the time by email. Any paid service needs a separate offer and written acceptance."
        : "Inquiry only. Before payment, email seller name and address, scope, total, timing, cancellation policy and dated terms. Wait for explicit acceptance by reply.";
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
      },
      body: JSON.stringify({
        from: "Secrets of Wisdom Contact <hello@secretsofwisdom.org>",
        to: "secretsofwisdominbox@gmail.com",
        reply_to: email,
        subject: `[${language}] ${topic}`,
        text: `Topic: ${topic} (${language})\nReceived: ${new Date().toISOString()}\n${instruction}\n\nName: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      }),
    });

    if (!res.ok) {
      return new Response(JSON.stringify({ error: "Failed to send email" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    return new Response(JSON.stringify({ error: "Server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
