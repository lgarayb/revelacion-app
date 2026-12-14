import * as SibApiV3Sdk from "@sendinblue/client";

const SENDER = {
  name: "Revelación MX",
  email: process.env.BREVO_SENDER_EMAIL || "operaciones@revelaciondegenero.mx",
};

const REPLY_TO = {
  name: "Soporte Revelación",
  email: process.env.BREVO_REPLY_TO_EMAIL || "contacto@revelaciondegenero.mx",
};

interface EmailParams {
  toEmail: string;
  toName: string;
  subject: string;
  htmlContent: string;
}

let apiInstance: SibApiV3Sdk.TransactionalEmailsApi | null = null;

// Inicialización perezosa: el build no truena si falta la variable
function getApi(): SibApiV3Sdk.TransactionalEmailsApi {
  if (!apiInstance) {
    const apiKey = process.env.BREVO_API_KEY;
    if (!apiKey) {
      throw new Error("BREVO_API_KEY no está configurada");
    }
    apiInstance = new SibApiV3Sdk.TransactionalEmailsApi();
    apiInstance.setApiKey(
      SibApiV3Sdk.TransactionalEmailsApiApiKeys.apiKey,
      apiKey
    );
  }
  return apiInstance;
}

export async function sendEmail({
  toEmail,
  toName,
  subject,
  htmlContent,
}: EmailParams) {
  try {
    const api = getApi();
    const sendSmtpEmail = new SibApiV3Sdk.SendSmtpEmail();

    sendSmtpEmail.subject = subject;
    sendSmtpEmail.htmlContent = htmlContent;
    sendSmtpEmail.sender = SENDER;
    sendSmtpEmail.to = [{ email: toEmail, name: toName }];
    sendSmtpEmail.replyTo = REPLY_TO;

    // El SDK devuelve { response, body }; el id viene en body
    const { body } = await api.sendTransacEmail(sendSmtpEmail);
    const messageId = body?.messageId;

    console.log("Correo enviado con éxito. ID:", messageId);
    return { success: true, messageId };
  } catch (error) {
    const detail =
      (error as { response?: { body?: unknown } })?.response?.body ?? error;
    console.error("Error enviando correo por Brevo:", detail);
    return { success: false, error };
  }
}