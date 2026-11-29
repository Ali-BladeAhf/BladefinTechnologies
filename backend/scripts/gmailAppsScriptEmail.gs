/**
 * Google Apps Script — HTTPS email bridge for Railway.
 *
 * Railway blocks outbound Gmail SMTP (ports 465/587), so staff invites never leave
 * the API. This script sends mail through GmailApp from Google's network instead.
 *
 * Setup (once, ~2 minutes):
 * 1. Open https://script.google.com while signed in as hr@bladefintechnologies.com
 * 2. New project → paste this file → Save
 * 3. Deploy → New deployment → Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4. Copy the Web App URL
 * 5. On Railway (bladefin-api) set:
 *      EMAIL_WEBHOOK_URL=<that url>
 *      EMAIL_WEBHOOK_SECRET=<long random string>
 *    and put the SAME secret in SECRET below.
 * 6. Redeploy API, then Create staff again.
 */

var SECRET = 'CHANGE_ME_TO_A_LONG_RANDOM_STRING'

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}')
    if (!data.secret || data.secret !== SECRET) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, message: 'Unauthorized' }),
      ).setMimeType(ContentService.MimeType.JSON)
    }
    if (!data.to || !data.subject) {
      return ContentService.createTextOutput(
        JSON.stringify({ ok: false, message: 'to and subject required' }),
      ).setMimeType(ContentService.MimeType.JSON)
    }

    GmailApp.sendEmail(String(data.to), String(data.subject), String(data.text || ''), {
      htmlBody: data.html || undefined,
      name: data.fromName || 'Bladefin Technologies',
      replyTo: data.replyTo || undefined,
      cc: data.cc || undefined,
    })

    return ContentService.createTextOutput(
      JSON.stringify({ ok: true }),
    ).setMimeType(ContentService.MimeType.JSON)
  } catch (err) {
    return ContentService.createTextOutput(
      JSON.stringify({ ok: false, message: String(err) }),
    ).setMimeType(ContentService.MimeType.JSON)
  }
}
