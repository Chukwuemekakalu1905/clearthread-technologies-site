const SUCCESS_URL = "https://getclearthread.com/client.html?sent=1#request";
const ERROR_URL = "https://getclearthread.com/client.html?error=1#request";

const TOPIC_LABELS = {
  update: "A site update",
  report: "A copy of my monthly report",
  billing: "A billing question",
  editor: "Self-editor access",
  other: "Something else",
};

function redirect(url) {
  return new Response(null, {
    status: 303,
    headers: { Location: url },
  });
}

export async function onRequestPost(context) {
  let form;
  try {
    form = await context.request.formData();
  } catch {
    return redirect(ERROR_URL);
  }

  const field = (name) => (form.get(name) || "").toString().trim();

  // Honeypot: a filled hidden field means a bot. Silently treat as
  // success and send nothing.
  if (field("_honey") !== "") {
    return redirect(SUCCESS_URL);
  }

  const name = field("name");
  const business = field("business");
  const email = field("email");
  const plan = field("plan");
  const topic = field("topic");
  const message = field("message");

  const emailLooksValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  if (!name || !email || !message || !emailLooksValid) {
    return redirect(ERROR_URL);
  }

  const apiKey = context.env.BREVO_API_KEY;
  if (!apiKey) {
    return redirect(ERROR_URL);
  }

  const topicLabel = TOPIC_LABELS[topic] || topic;

  const textContent = [
    `Name: ${name}`,
    `Business: ${business}`,
    `Email: ${email}`,
    `Plan: ${plan}`,
    `Topic: ${topicLabel}`,
    `Request: ${message}`,
  ].join("\n");

  let brevoResponse;
  try {
    brevoResponse = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: "noreply@caretrace-health.com", name: "ClearThread Website" },
        to: [{ email: "vkalubenja@caretrace-health.com" }],
        replyTo: { email: email },
        subject: "New client update request from the ClearThread website",
        textContent: textContent,
      }),
    });
  } catch {
    return redirect(ERROR_URL);
  }

  if (!brevoResponse.ok) {
    return redirect(ERROR_URL);
  }

  return redirect(SUCCESS_URL);
}
