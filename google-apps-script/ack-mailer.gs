/**
 * POSHC acknowledgement mailer (Google Apps Script).
 *
 * Runs as the poshc@futures.family mailbox and emails parents a copy of their
 * Parent Acknowledgement. The website calls it; nobody types a password into the site.
 *
 * Setup (signed in as poshc@futures.family): see the README section "Emailed copy".
 * Script property needed: SECRET (the same long random password as MAILER_SECRET in Netlify).
 */
function doPost(e) {
  try {
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    var d = JSON.parse(e.postData.contents);
    if (!secret || d.secret !== secret) return reply_({ ok: false, error: 'unauthorized' });
    if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(String(d.to || ''))) return reply_({ ok: false, error: 'bad address' });

    var options = {
      to: d.to,
      subject: String(d.subject || 'Your copy of the POSHC Parent Acknowledgement').slice(0, 200),
      htmlBody: String(d.html || ''),
      name: 'POSHC',
      replyTo: 'poshc@futures.family'
    };
    if (d.signaturePng) {
      options.attachments = [Utilities.newBlob(Utilities.base64Decode(d.signaturePng), 'image/png', 'signature.png')];
    }
    MailApp.sendEmail(options);
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: String(err) });
  }
}

function reply_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
