import { metric } from "@vercel/functions";

type RsvpPayload = {
  name: string;
  attending: boolean;
  guests: number;
  note: string;
};

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function parsePayload(raw: unknown): RsvpPayload | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as Record<string, unknown>;

  if (typeof record.name !== "string") return null;
  const name = record.name.trim();
  if (name.length < 1 || name.length > 120) return null;

  if (typeof record.attending !== "boolean") return null;
  const attending = record.attending;

  let guests = 0;
  if (attending && record.guests !== undefined) {
    if (typeof record.guests !== "number" || !Number.isFinite(record.guests)) {
      return null;
    }
    guests = Math.max(0, Math.min(5, Math.trunc(record.guests)));
  }

  let note = "";
  if (record.note !== undefined) {
    if (typeof record.note !== "string") return null;
    note = record.note.trim().slice(0, 1000);
  }

  return { name, attending, guests, note };
}

function buildEmailContent(payload: RsvpPayload) {
  const { name, attending, guests, note } = payload;
  const totalPeople = attending ? 1 + guests : 0;
  const companionsText = !attending
    ? "—"
    : guests === 0
      ? "Só o convidado (1 pessoa no total)"
      : `+${guests} acompanhante${guests > 1 ? "s" : ""} (${totalPeople} pessoas no total)`;

  const submittedAt = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Sao_Paulo",
  }).format(new Date());

  const subject = attending
    ? `🎉 Presença confirmada: ${name} — 22 Anos do Kayque`
    : `💌 Resposta no convite: ${name} (não poderá ir)`;

  const statusLabel = attending
    ? "Vai comemorar!"
    : "Não poderá comparecer";
  const statusColor = attending ? "#2f6b47" : "#94533f";

  const safeName = escapeHtml(name);
  const safeCompanions = escapeHtml(companionsText);
  const safeNote = note ? escapeHtml(note).replaceAll("\n", "<br />") : "";
  const safeDate = escapeHtml(submittedAt);

  const html = `<!doctype html>
<html lang="pt-BR">
  <body style="margin:0;padding:24px;background-color:#f5f3e8;font-family:Georgia,serif;color:#3c3a32;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:540px;margin:0 auto;background-color:#faf9f0;border:1px solid #d4c7ad;">
      <tr>
        <td style="padding:32px 28px;border:1px solid #e7decb;">
          <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;letter-spacing:0.24em;text-transform:uppercase;color:#94533f;text-align:center;">
            XXII · Anos · RSVP
          </p>
          <h1 style="margin:0 0 20px;font-size:28px;font-weight:400;color:#3c3a32;text-align:center;line-height:1.2;">
            Aniversário do Kayque Alberto
          </h1>
          <div style="height:1px;width:48px;background-color:#d4c7ad;margin:0 auto 24px;"></div>

          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="font-family:Arial,sans-serif;font-size:14px;border-collapse:collapse;">
            <tr>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:#8f8168;width:38%;text-transform:uppercase;font-size:11px;letter-spacing:0.12em;">
                Convidado
              </td>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:#3c3a32;font-weight:600;text-align:right;">
                ${safeName}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:#8f8168;text-transform:uppercase;font-size:11px;letter-spacing:0.12em;">
                Status
              </td>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:${statusColor};font-weight:600;text-align:right;">
                ${statusLabel}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:#8f8168;text-transform:uppercase;font-size:11px;letter-spacing:0.12em;">
                Acompanhantes
              </td>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;color:#3c3a32;text-align:right;">
                ${safeCompanions}
              </td>
            </tr>
            <tr>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;border-bottom:1px solid #e2d8c3;color:#8f8168;text-transform:uppercase;font-size:11px;letter-spacing:0.12em;">
                Recebido em
              </td>
              <td style="padding:10px 0;border-top:1px solid #e2d8c3;border-bottom:1px solid #e2d8c3;color:#686254;text-align:right;">
                ${safeDate}
              </td>
            </tr>
          </table>

          ${
            safeNote
              ? `<div style="margin-top:20px;padding:14px 16px;background-color:#fffdf7;border:1px solid #e2d8c3;">
                  <p style="margin:0 0 6px;font-family:Arial,sans-serif;font-size:10.5px;letter-spacing:0.16em;text-transform:uppercase;color:#8f8168;">
                    Recado / Informações adicionais
                  </p>
                  <p style="margin:0;font-family:Arial,sans-serif;font-size:14px;line-height:1.5;color:#3c3a32;">
                    ${safeNote}
                  </p>
                </div>`
              : ""
          }

          <p style="margin:24px 0 0;font-family:Arial,sans-serif;font-size:12px;color:#8f8168;text-align:center;">
            Evento: Quinta-feira, 03/12/2026 às 19h00 — Ragun Sushi Bar
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    "Convite de Aniversário — Kayque Alberto (22 Anos)",
    "------------------------------------------------",
    `Convidado: ${name}`,
    `Status: ${statusLabel}`,
    `Acompanhantes: ${companionsText}`,
    note ? `Recado / Informações adicionais: ${note}` : null,
    `Recebido em: ${submittedAt}`,
    "",
    "Evento: Quinta-feira, 03/12/2026 às 19h00 — Ragun Sushi Bar",
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  return { subject, html, text };
}

export async function POST(request: Request): Promise<Response> {
  const startedAt = performance.now();
  let outcome: "success" | "error" | "invalid" | "unconfigured" = "error";
  let attendingTag: "yes" | "no" | "unknown" = "unknown";

  try {
    let rawBody: unknown;
    try {
      rawBody = await request.json();
    } catch {
      outcome = "invalid";
      return Response.json(
        { error: "Corpo da requisição inválido." },
        { status: 400 },
      );
    }

    const payload = parsePayload(rawBody);
    if (!payload) {
      outcome = "invalid";
      return Response.json(
        { error: "Preencha seu nome e selecione se você vai comparecer." },
        { status: 400 },
      );
    }

    attendingTag = payload.attending ? "yes" : "no";

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      outcome = "unconfigured";
      console.error("RSVP email skipped: RESEND_API_KEY is not configured.");
      return Response.json(
        {
          error:
            "O envio automático por e-mail ainda não foi ativado (RESEND_API_KEY ausente na Vercel).",
        },
        { status: 500 },
      );
    }

    const toEmail = process.env.RSVP_TO_EMAIL || "kayquealberto38@gmail.com";
    const fromEmail =
      process.env.RESEND_FROM_EMAIL ||
      "Convite Kayque 22 Anos <onboarding@resend.dev>";

    const { subject, html, text } = buildEmailContent(payload);

    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        html,
        text,
      }),
    });

    if (!resendResponse.ok) {
      const errorText = await resendResponse.text();
      console.error("Resend API error:", resendResponse.status, errorText);
      outcome = "error";
      return Response.json(
        {
          error:
            "Não foi possível enviar o e-mail de confirmação agora. Tente novamente ou envie pelo WhatsApp.",
        },
        { status: 502 },
      );
    }

    const data = (await resendResponse.json()) as { id?: string };
    outcome = "success";
    return Response.json({ ok: true, id: data.id ?? null });
  } catch (error) {
    outcome = "error";
    console.error("Unexpected error in /api/rsvp:", error);
    return Response.json(
      { error: "Erro interno ao processar sua confirmação." },
      { status: 500 },
    );
  } finally {
    metric("rsvp.email_sent", 1, {
      outcome,
      attending: attendingTag,
    });
    metric("rsvp.email_duration_ms", Math.round(performance.now() - startedAt), {
      outcome,
    });
  }
}
