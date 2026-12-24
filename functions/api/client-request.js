const SUCCESS_URL = "https://getclearthread.com/client.html?sent=1#request";
const ERROR_URL = "https://getclearthread.com/client.html?error=1#request";

const TOPIC_LABELS = {
  update: "A site update",
  report: "A copy of my monthly report",
  billing: "A billing question",
  editor: "Client Portal or Site Editor help",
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

  const topicLabel = TOPIC_LABELS[topic] || topic;

  const text = [
    `Name: ${name}`,
    `Business: ${business}`,
    `Email: ${email}`,
    `Plan: ${plan}`,
    `Topic: ${topicLabel}`,
    `Request: ${message}`,
  ].join("\n");

  // The mailer Worker (service binding MAILER) sends through Cloudflare
  // Email Sending. The destination and sender are pinned in the Worker;
  // no credentials are involved in this path.
  let mailerResponse;
  try {
    mailerResponse = await context.env.MAILER.fetch("https://mailer/send", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        to: "clearthreadtechnologies@gmail.com",
        from: "noreply@getclearthread.com",
        fromName: "ClearThread Website",
        replyTo: email,
        subject: "New client update request from the ClearThread website",
        text: text,
      }),
    });
  } catch {
    return redirect(ERROR_URL);
  }

  if (!mailerResponse.ok) {
    return redirect(ERROR_URL);
  }

  let mailerResult;
  try {
    mailerResult = await mailerResponse.json();
  } catch {
    return redirect(ERROR_URL);
  }

  if (!mailerResult || mailerResult.ok !== true) {
    return redirect(ERROR_URL);
  }

  return redirect(SUCCESS_URL);
}
