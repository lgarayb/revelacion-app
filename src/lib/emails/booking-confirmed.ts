/**
 * Correo de confirmación de anticipo pagado.
 * Nunca incluye información del resultado médico.
 */

interface BookingConfirmedEmailData {
  clientName: string;
  packageName: string;
  dateLabel: string;
  timeLabel: string | null;
  amountPaid: number;
  balance: number;
  bookingId: string;
  medicalLinkUrl?: string | null;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMXN(amount: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount || 0);
}

export function bookingConfirmedEmail(data: BookingConfirmedEmailData): {
  subject: string;
  html: string;
} {
  const firstName = escapeHtml(data.clientName.split(" ")[0] || "Hola");
  const packageName = escapeHtml(data.packageName);
  const when = escapeHtml(
    `${data.dateLabel}${data.timeLabel ? ` · ${data.timeLabel} hrs` : " · hora por confirmar"}`
  );
  const folio = escapeHtml(data.bookingId.slice(-8).toUpperCase());

  const medicalBlock = data.medicalLinkUrl
    ? `
            <tr>
              <td style="padding:8px 32px 32px;">
                <div style="background:#020617;border:1px solid #155e75;border-radius:16px;padding:20px;">
                  <p style="margin:0;color:#22d3ee;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;">Siguiente paso · Enlace confidencial</p>
                  <p style="margin:10px 0 16px;color:#cbd5e1;font-size:14px;line-height:1.6;">
                    Reenvía este enlace <strong>a tu médico o laboratorio</strong> para que registre el resultado. El enlace no muestra el resultado: solo permite registrarlo una vez, y lo verá únicamente nuestro equipo el día del evento.
                  </p>
                  <a href="${escapeHtml(data.medicalLinkUrl)}" style="display:inline-block;background:#22d3ee;color:#020617;font-weight:800;font-size:14px;text-decoration:none;padding:12px 20px;border-radius:12px;">Enlace para el médico</a>
                  <p style="margin:14px 0 0;color:#64748b;font-size:12px;line-height:1.5;">
                    Si el botón no funciona, copia este enlace: <span style="color:#94a3b8;word-break:break-all;">${escapeHtml(data.medicalLinkUrl)}</span><br/>
                    El enlace vence al inicio de tu evento.
                  </p>
                </div>
              </td>
            </tr>`
    : `
            <tr>
              <td style="padding:8px 32px 32px;">
                <p style="margin:0;color:#94a3b8;font-size:13px;line-height:1.6;">
                  Próximo paso: te enviaremos por WhatsApp el enlace confidencial para que tu médico o laboratorio registre el resultado.
                </p>
              </td>
            </tr>`;

  const row = (label: string, value: string, color = "#f8fafc") => `
    <tr>
      <td style="padding:10px 0;color:#94a3b8;font-size:14px;">${label}</td>
      <td style="padding:10px 0;color:${color};font-size:14px;font-weight:700;text-align:right;">${value}</td>
    </tr>`;

  const html = `<!DOCTYPE html>
<html lang="es">
  <body style="margin:0;padding:0;background:#020617;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#020617;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0a0f1e;border:1px solid #1e293b;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="padding:32px 32px 8px;">
                <p style="margin:0;color:#fbbf24;font-size:12px;font-weight:700;letter-spacing:3px;text-transform:uppercase;">Fecha asegurada</p>
                <h1 style="margin:12px 0 0;color:#ffffff;font-size:26px;line-height:1.2;">¡${firstName}, tu revelación está confirmada! 💙💗</h1>
                <p style="margin:16px 0 0;color:#94a3b8;font-size:15px;line-height:1.6;">
                  Recibimos tu anticipo. Nuestro equipo ya tiene tu fecha bloqueada y te contactará por WhatsApp para coordinar los detalles del montaje.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #1e293b;border-bottom:1px solid #1e293b;">
                  ${row("Montaje", packageName)}
                  ${row("Fecha", when)}
                  ${row("Anticipo pagado", formatMXN(data.amountPaid), "#34d399")}
                  ${row("Saldo el día del evento", formatMXN(data.balance), "#fbbf24")}
                  ${row("Folio", folio)}
                </table>
              </td>
            </tr>
            ${medicalBlock}
          </table>
          <p style="margin:20px 0 0;color:#475569;font-size:12px;">Revelación · CDMX y Estado de México</p>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  return {
    subject: `✨ Tu revelación está confirmada · ${data.packageName}`,
    html,
  };
}