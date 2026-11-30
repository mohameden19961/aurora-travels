const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');

const row = (label, value) => `
      <tr>
        <td style="padding:11px 0;border-bottom:1px solid #eceaf6;font-family:Arial,Helvetica,sans-serif;font-size:13px;color:#6b688a;width:42%;vertical-align:top;">${label}</td>
        <td style="padding:11px 0;border-bottom:1px solid #eceaf6;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;color:#191733;vertical-align:top;">${escapeHtml(value)}</td>
      </tr>`;

const buildTripPlannerEmail = ({ name, email, destination, month, travelers, idea }) => {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safeDestination = escapeHtml(destination);
  const safeIdea = escapeHtml(idea || '—');

  const text = [
    'NOUVELLE DEMANDE DE VOYAGE — AURORA',
    '',
    `Nom: ${name}`,
    `Email: ${email}`,
    `Destination rêvée: ${destination}`,
    `Mois idéal: ${month}`,
    `Voyageurs: ${travelers}`,
    `Idée: ${idea || '—'}`,
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Nouvelle demande de voyage — Aurora</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f0fa;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f2f0fa;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(30,20,80,0.10);">

          <tr>
            <td style="background-color:#4b2fa8;background-image:linear-gradient(110deg,#2aa99b 0%,#5b4be0 48%,#b3459c 100%);padding:34px 36px;">
              <p style="margin:0 0 22px;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;letter-spacing:-1px;color:#ffffff;">aurora<span style="color:#8ff7e2;">.</span></p>
              <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#bff6ec;">Nouvelle demande</p>
              <h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:27px;line-height:1.25;color:#ffffff;">Un nouveau rêve prend forme.</h1>
              <p style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#e8e3ff;">${safeName} souhaite partir vers <strong>${safeDestination}</strong>. Voici les détails de son projet.</p>
            </td>
          </tr>

          <tr>
            <td style="padding:30px 36px 10px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
                <tr><td style="padding-bottom:8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8b7bff;">Détails du voyage</td></tr>
                ${row('Nom', name)}
                ${row('Email', email)}
                ${row('Destination rêvée', destination)}
                ${row('Mois idéal', month)}
                ${row('Voyageurs', travelers)}
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:20px 36px 4px;">
              <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8b7bff;">Idée du voyageur</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
                <tr><td style="padding:16px 18px;background-color:#f7f5fd;border-left:3px solid #8b7bff;border-radius:0 10px 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#4a4768;">${safeIdea}</td></tr>
              </table>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:28px 36px 34px;">
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr><td align="center" style="border-radius:999px;background-color:#5b4be0;background-image:linear-gradient(110deg,#5b4be0,#b3459c);">
                  <a href="mailto:${safeEmail}?subject=Votre%20voyage%20%C3%A0%20${encodeURIComponent(destination)}" style="display:inline-block;padding:15px 32px;font-family:Arial,Helvetica,sans-serif;font-size:14px;font-weight:bold;text-decoration:none;color:#ffffff;">Répondre à ${safeName} &nbsp;→</a>
                </td></tr>
              </table>
              <p style="margin:18px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#8b88a6;">Répondez directement à cet email pour contacter le voyageur.</p>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 36px;background-color:#100e2a;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#9d9abf;">Envoyé avec <span style="color:#8ff7e2;">amour</span> par Aurora Travels · Fait pour les lieux qui restent.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: `Nouvelle demande de voyage — ${destination}`, text, html };
};

const buildAdminEmail = ({ name, subject, message }) => {
  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replaceAll('\n', '<br />');

  const text = `Bonjour ${name},\n\n${message}\n\nL'équipe Aurora Travels`;

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeSubject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f0fa;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f2f0fa;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(30,20,80,0.10);">

          <tr>
            <td style="background-color:#4b2fa8;background-image:linear-gradient(110deg,#2aa99b 0%,#5b4be0 48%,#b3459c 100%);padding:34px 36px;">
              <p style="margin:0 0 22px;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;letter-spacing:-1px;color:#ffffff;">aurora<span style="color:#8ff7e2;">.</span></p>
              <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#bff6ec;">Un message pour vous</p>
              <h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:27px;line-height:1.25;color:#ffffff;">${safeSubject}</h1>
            </td>
          </tr>

          <tr>
            <td style="padding:32px 36px;">
              <p style="margin:0 0 18px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.7;color:#191733;">Bonjour ${safeName},</p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
                <tr><td style="padding:20px 22px;background-color:#f7f5fd;border-left:3px solid #8b7bff;border-radius:0 10px 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.8;color:#3b3859;">${safeMessage}</td></tr>
              </table>
              <p style="margin:24px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.7;color:#191733;">À très bientôt,<br /><strong>L'équipe Aurora Travels</strong></p>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 36px;background-color:#100e2a;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#9d9abf;">Envoyé avec <span style="color:#8ff7e2;">amour</span> par Aurora Travels · Fait pour les lieux qui restent.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
};

const buildOtpEmail = ({ name, code, expiresMinutes = 10 }) => {
  const safeName = escapeHtml(name);
  const safeCode = escapeHtml(code);

  const text = [
    'VÉRIFICATION DE VOTRE EMAIL — AURORA',
    '',
    `Bonjour ${name},`,
    '',
    `Votre code de vérification est : ${code}`,
    `Il expire dans ${expiresMinutes} minutes.`,
    '',
    "Si vous n'êtes pas à l'origine de cette inscription, ignorez cet email.",
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Votre code de vérification — Aurora</title>
</head>
<body style="margin:0;padding:0;background-color:#f2f0fa;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f2f0fa;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#ffffff;border-radius:20px;overflow:hidden;box-shadow:0 12px 40px rgba(30,20,80,0.10);">

          <tr>
            <td style="background-color:#4b2fa8;background-image:linear-gradient(110deg,#2aa99b 0%,#5b4be0 48%,#b3459c 100%);padding:34px 36px;">
              <p style="margin:0 0 22px;font-family:Arial,Helvetica,sans-serif;font-size:22px;font-weight:bold;letter-spacing:-1px;color:#ffffff;">aurora<span style="color:#8ff7e2;">.</span></p>
              <p style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#bff6ec;">Vérification</p>
              <h1 style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:27px;line-height:1.25;color:#ffffff;">Confirmez votre email.</h1>
              <p style="margin:12px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#e8e3ff;">Bonjour ${safeName}, voici le code pour finaliser votre inscription.</p>
            </td>
          </tr>

          <tr>
            <td align="center" style="padding:34px 36px 10px;">
              <p style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:11px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#8b7bff;">Votre code</p>
              <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                <tr><td style="padding:18px 30px;border-radius:14px;background-color:#f7f5fd;border:1px solid #e6e1fb;font-family:Arial,Helvetica,sans-serif;font-size:34px;font-weight:bold;letter-spacing:10px;color:#191733;">${safeCode}</td></tr>
              </table>
              <p style="margin:18px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.7;color:#4a4768;">Ce code expire dans <strong>${expiresMinutes} minutes</strong>.</p>
            </td>
          </tr>

          <tr>
            <td style="padding:16px 36px 34px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width:100%;">
                <tr><td style="padding:16px 18px;background-color:#f7f5fd;border-left:3px solid #8b7bff;border-radius:0 10px 10px 0;font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:1.7;color:#6b688a;">Si vous n'êtes pas à l'origine de cette inscription, vous pouvez ignorer cet email en toute sécurité.</td></tr>
              </table>
            </td>
          </tr>

          <tr>
            <td style="padding:22px 36px;background-color:#100e2a;">
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:#9d9abf;">Envoyé avec <span style="color:#8ff7e2;">amour</span> par Aurora Travels · Fait pour les lieux qui restent.</p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject: 'Votre code de vérification Aurora', text, html };
};

module.exports = { buildTripPlannerEmail, buildAdminEmail, buildOtpEmail, escapeHtml };
