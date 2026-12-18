import { NextResponse } from "next/server";
import { Resend } from "resend";

const NAME_REGEX = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ\s]+$/;
const EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:(?=[a-zA-Z0-9-]*[a-zA-Z])[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function POST(request: Request) {
  try {
    const apiKey = process.env.RESEND_API_KEY;

    if (!apiKey) {
      console.error("Falta RESEND_API_KEY en las variables de entorno");
      return NextResponse.json(
        { error: "El servicio de correo no está configurado (falta RESEND_API_KEY)." },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { nombre, email } = body;

    const trimmedName = typeof nombre === "string" ? nombre.trim() : "";
    if (!trimmedName || !NAME_REGEX.test(trimmedName) || trimmedName.length < 2) {
      return NextResponse.json(
        { error: "El nombre solo puede contener letras y espacios (mínimo 2 caracteres)." },
        { status: 400 }
      );
    }

    const trimmedEmail = typeof email === "string" ? email.trim() : "";
    if (!trimmedEmail || !EMAIL_REGEX.test(trimmedEmail)) {
      return NextResponse.json(
        { error: "Por favor proporciona un correo electrónico con dominio válido." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);
    const toEmail = process.env.CONTACT_TO_EMAIL || "contact@dcreativo.mx";
    const fromEmail = process.env.RESEND_FROM_EMAIL || "D-CREATIVO <onboarding@resend.dev>";
    const subscriberName = escapeHtml(trimmedName);
    const safeEmail = escapeHtml(trimmedEmail);

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #141314; color: #f0f0f5; padding: 24px; margin: 0; }
            .card { max-width: 580px; margin: 0 auto; background-color: #1d1c1d; border: 1px solid rgba(255,255,255,0.1); border-radius: 8px; overflow: hidden; }
            .header { background-color: #141314; padding: 28px 32px; border-bottom: 2px solid #e6d4be; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.1em; color: #ffffff; text-transform: uppercase; }
            .header p { margin: 6px 0 0; font-size: 13px; color: #e6d4be; letter-spacing: 0.05em; }
            .content { padding: 32px; }
            .field { margin-bottom: 20px; }
            .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #888888; margin-bottom: 4px; }
            .value { font-size: 15px; color: #ffffff; font-weight: 500; }
            .footer { padding: 20px 32px; background-color: #141314; border-top: 1px solid rgba(255,255,255,0.08); font-size: 12px; color: #666666; text-align: center; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <h1>D-CREATIVO</h1>
              <p>Nueva suscripción al boletín / newsletter</p>
            </div>
            <div class="content">
              <div class="field">
                <div class="label">Nombre</div>
                <div class="value">${subscriberName}</div>
              </div>
              <div class="field" style="margin-bottom: 0;">
                <div class="label">Correo Electrónico Suscrito</div>
                <div class="value"><a href="mailto:${safeEmail}" style="color: #e6d4be; text-decoration: underline;">${safeEmail}</a></div>
              </div>
            </div>
            <div class="footer">
              Enviado automáticamente desde el formulario del pie de página en dcreativo.mx
            </div>
          </div>
        </body>
      </html>
    `;

    const data = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: trimmedEmail,
      subject: `Nueva suscripción de newsletter: ${trimmedEmail}`,
      html: htmlContent,
    });

    if (data.error) {
      console.error("Error al enviar con Resend:", data.error);
      return NextResponse.json(
        { error: "No se pudo registrar la suscripción. Por favor intenta más tarde." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "¡Suscripción registrada con éxito!",
    });
  } catch (error) {
    console.error("Error en endpoint /api/subscribe:", error);
    return NextResponse.json(
      { error: "Ocurrió un error inesperado al procesar tu suscripción." },
      { status: 500 }
    );
  }
}
