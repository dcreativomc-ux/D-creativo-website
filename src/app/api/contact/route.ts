import { NextResponse } from "next/server";
import { Resend } from "resend";

const serviceLabels: Record<string, string> = {
  "produccion-audiovisual": "Producción audiovisual",
  "marketing-comunicacion": "Marketing y comunicación",
  "desarrollo-web": "Desarrollo web",
  "soluciones-impresas": "Soluciones impresas",
  "consultoria-legal": "Consultoría legal de marca",
  "otro": "Otro proyecto",
};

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
    const { nombre, apellido, email, empresa, servicio, mensaje } = body;

    // Validación básica de campos requeridos
    if (!nombre || !apellido || !email || !mensaje) {
      return NextResponse.json(
        { error: "Por favor completa todos los campos obligatorios." },
        { status: 400 }
      );
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json(
        { error: "Por favor proporciona un correo electrónico válido." },
        { status: 400 }
      );
    }

    const resend = new Resend(apiKey);
    const serviceName = serviceLabels[servicio] || servicio || "No especificado";
    const toEmail = process.env.CONTACT_TO_EMAIL || "contact@dcreativo.mx";
    const fromEmail = process.env.RESEND_FROM_EMAIL || "D-CREATIVO <onboarding@resend.dev>";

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
            .message-box { background-color: #262527; border-left: 3px solid #e6d4be; padding: 16px 20px; margin-top: 8px; border-radius: 4px; font-size: 14px; line-height: 1.6; color: #eeeeee; white-space: pre-wrap; }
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
                <div class="value">${nombre} ${apellido}</div>
              </div>
              <div class="field">
                <div class="label">Correo Electrónico</div>
                <div class="value"><a href="mailto:${email}" style="color: #e6d4be; text-decoration: underline;">${email}</a></div>
              </div>
              ${
                empresa
                  ? `<div class="field">
                      <div class="label">Empresa</div>
                      <div class="value">${empresa}</div>
                    </div>`
                  : ""
              }
              <div class="field">
                <div class="label">Servicio de Interés</div>
                <div class="value">${serviceName}</div>
              </div>
              <div class="field" style="margin-bottom: 0;">
                <div class="label">Mensaje</div>
                <div class="message-box">${mensaje}</div>
              </div>
            </div>
            <div class="footer">
              Puedes responder directamente a este correo para comunicarte con ${nombre}.
            </div>
          </div>
        </body>
      </html>
    `;

    const { data, error } = await resend.emails.send({
      from: fromEmail,
      to: [toEmail],
      replyTo: email,
      subject: `[Web D-CREATIVO] Nuevo mensaje: ${nombre} ${apellido} (${serviceName})`,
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
