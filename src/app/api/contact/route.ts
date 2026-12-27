import { NextResponse } from "next/server";
import { Resend } from "resend";

const serviceLabels: Record<string, string> = {
  "produccion-audiovisual": "Producción audiovisual",
  "marketing-comunicacion": "Marketing y comunicación",
  "desarrollo-web": "Desarrollo web",
  "soluciones-impresas": "Soluciones impresas",
  "consultoria-legal": "Consultoría legal de marca",
  otro: "Otro proyecto",
};

const NAME_REGEX = /^[a-zA-ZáéíóúüñÁÉÍÓÚÜÑ\s'-]+$/;
const EMAIL_REGEX =
  /^[a-zA-Z0-9](?:[a-zA-Z0-9._%+-]*[a-zA-Z0-9])?@(?:(?=[a-zA-Z0-9-]*[a-zA-Z])[a-zA-Z0-9](?:[a-zA-Z0-9-]*[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;

function sanitizeInput(val: unknown, maxLen: number): string {
  if (typeof val !== "string") return "";
  return val
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLen);
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeHeader(val: string, maxLen: number): string {
  return val.replace(/[\r\n\u0000-\u001F\u007F]/g, " ").trim().slice(0, maxLen);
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

    let body: Record<string, unknown>;
    try {
      const parsed = await request.json();
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return NextResponse.json(
          { error: "Solicitud inválida." },
          { status: 400 }
        );
      }
      body = parsed as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Formato JSON inválido." },
        { status: 400 }
      );
    }

    const nombre = sanitizeInput(body.nombre, 80);
    const apellido = sanitizeInput(body.apellido, 80);
    const telefono = sanitizeInput(body.telefono, 24).replace(/[^0-9+\s()-]/g, "");
    const email = sanitizeInput(body.email, 120);
    const empresa = sanitizeInput(body.empresa, 100);
    const servicio = body.servicio;
    const mensaje = sanitizeInput(body.mensaje, 2000);

    if (!nombre || !mensaje) {
      return NextResponse.json(
        { error: "Por favor completa todos los campos obligatorios." },
        { status: 400 }
      );
    }

    if (!email && !telefono) {
      return NextResponse.json(
        { error: "Por favor proporciona al menos un correo electrónico o número de teléfono." },
        { status: 400 }
      );
    }

    if (nombre.length < 2 || !NAME_REGEX.test(nombre)) {
      return NextResponse.json(
        { error: "Por favor ingresa un nombre válido (solo letras y espacios)." },
        { status: 400 }
      );
    }

    if (email && !EMAIL_REGEX.test(email)) {
      return NextResponse.json(
        { error: "Por favor proporciona un correo electrónico válido." },
        { status: 400 }
      );
    }

    if (telefono) {
      const digits = telefono.replace(/\D/g, "");
      if (digits.length < 10 || digits.length > 15) {
        return NextResponse.json(
          { error: "Por favor proporciona un número de teléfono válido (10 a 15 dígitos)." },
          { status: 400 }
        );
      }
    }

    if (mensaje.length < 10) {
      return NextResponse.json(
        { error: "El mensaje debe tener al menos 10 caracteres." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);
    const fullName = [nombre, apellido].filter(Boolean).join(" ").trim();
    const rawService = Array.isArray(servicio)
      ? servicio
          .map((s) => {
            const key = sanitizeInput(s, 60);
            return serviceLabels[key] || key;
          })
          .filter(Boolean)
          .join(", ")
      : typeof servicio === "string" && servicio.trim()
        ? servicio
            .split(",")
            .map((s) => {
              const key = sanitizeInput(s, 60);
              return serviceLabels[key] || key;
            })
            .filter(Boolean)
            .join(", ")
        : "";
    const serviceName = rawService || "Contacto general";

    const safeName = escapeHtml(fullName);
    const safeEmail = escapeHtml(email);
    const safePhone = escapeHtml(telefono);
    const safeCompany = escapeHtml(empresa);
    const safeService = escapeHtml(serviceName);
    const safeMessage = escapeHtml(mensaje);

    const toEmail = process.env.CONTACT_TO_EMAIL || "contact@dcreativo.mx";
    const fromEmail = process.env.RESEND_FROM_EMAIL || "D-CREATIVO <onboarding@resend.dev>";

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #141314; color: #f0f0f5; padding: 24px; margin: 0; }
            .card { max-width: 580px; margin: 0 auto; background-color: #1d1c1d; border: 1px solid rgba(255,255,255,0.1); overflow: hidden; }
            .header { background-color: #141314; padding: 28px 32px; border-bottom: 2px solid #e6d4be; }
            .header h1 { margin: 0; font-size: 20px; font-weight: 700; letter-spacing: 0.1em; color: #ffffff; text-transform: uppercase; }
            .header p { margin: 6px 0 0; font-size: 13px; color: #e6d4be; letter-spacing: 0.05em; }
            .content { padding: 32px; }
            .field { margin-bottom: 20px; }
            .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.12em; color: #888888; margin-bottom: 4px; }
            .value { font-size: 15px; color: #ffffff; font-weight: 500; }
            .message-box { background-color: #262527; border-left: 3px solid #e6d4be; padding: 16px 20px; margin-top: 8px; font-size: 14px; line-height: 1.6; color: #eeeeee; white-space: pre-wrap; }
            .footer { padding: 20px 32px; background-color: #141314; border-top: 1px solid rgba(255,255,255,0.08); font-size: 12px; color: #666666; text-align: center; }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <h1>D-CREATIVO</h1>
              <p>Nuevo mensaje de contacto desde el sitio web</p>
            </div>
            <div class="content">
              <div class="field">
                <div class="label">Remitente</div>
                <div class="value">${safeName}</div>
              </div>
              ${
                safeEmail
                  ? `<div class="field">
                      <div class="label">Correo Electrónico</div>
                      <div class="value"><a href="mailto:${safeEmail}" style="color: #e6d4be; text-decoration: underline;">${safeEmail}</a></div>
                    </div>`
                  : ""
              }
              ${
                safePhone
                  ? `<div class="field">
                      <div class="label">Teléfono</div>
                      <div class="value"><a href="tel:${safePhone}" style="color: #e6d4be; text-decoration: underline;">${safePhone}</a></div>
                    </div>`
                  : ""
              }
              ${
                safeCompany
                  ? `<div class="field">
                      <div class="label">Empresa</div>
                      <div class="value">${safeCompany}</div>
                    </div>`
                  : ""
              }
              ${
                rawService
                  ? `<div class="field">
                      <div class="label">Servicio de Interés</div>
                      <div class="value">${safeService}</div>
                    </div>`
                  : ""
              }
              <div class="field" style="margin-bottom: 0;">
                <div class="label">Mensaje</div>
                <div class="message-box">${safeMessage}</div>
              </div>
            </div>
            <div class="footer">
              Puedes responder directamente a este correo para comunicarte con ${safeName}.
            </div>
          </div>
        </body>
      </html>
    `;

    const safeSubjectName = sanitizeHeader(fullName, 100);
    const safeSubjectService = sanitizeHeader(serviceName, 80);

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      ...(email ? { replyTo: email } : {}),
      subject: `[Web D-CREATIVO] Nuevo mensaje: ${safeSubjectName} (${safeSubjectService})`,
      html: htmlContent,
    });

    if (error) {
      console.error("Error al enviar con Resend:", error);
      return NextResponse.json(
        { error: error.message || "Error al enviar el correo." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, id: data?.id });
  } catch (err: unknown) {
    console.error("Error en POST /api/contact:", err);
    return NextResponse.json(
      { error: "Ocurrió un error inesperado al procesar tu solicitud." },
      { status: 500 }
    );
  }
}
