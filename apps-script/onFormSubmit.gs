function onFormSubmit(e) {
  var sheet = e.range.getSheet();
  var row = e.range.getRow();

  var STATUS_HEADER = 'Status do Envio';
  var SENT_AT_HEADER = 'Data/Hora do Envio';

  var statusCol = getOrCreateColumn(sheet, STATUS_HEADER);
  var sentAtCol = getOrCreateColumn(sheet, SENT_AT_HEADER);

  var normalized = {};
  for (var key in e.namedValues) {
    normalized[key.trim().toLowerCase()] = e.namedValues[key][0];
  }

  var name = normalized['nome do responsável'] || '';
  var email = normalized['seu melhor e-mail'] || '';

  if (!isValidEmail(email)) {
    sheet.getRange(row, statusCol).setValue('E-mail inválido');
    return;
  }

  try {
    sendBookEmail(email, name);
    sheet.getRange(row, statusCol).setValue('Enviado');
    sheet.getRange(row, sentAtCol).setValue(new Date());
  } catch (err) {
    sheet.getRange(row, statusCol).setValue('Erro: ' + err.message);
  }
}

function getOrCreateColumn(sheet, header) {
  var lastCol = sheet.getLastColumn();
  var headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  var idx = headers.indexOf(header);
  if (idx !== -1) return idx + 1;
  var newCol = lastCol + 1;
  sheet.getRange(1, newCol).setValue(header);
  return newCol;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[a-zA-Z]{2,}$/.test(email);
}

function sendBookEmail(email, name) {
  // Project Settings > Script Properties: RESEND_API_KEY e DRIVE_FILE_ID
  var props = PropertiesService.getScriptProperties();
  var apiKey = props.getProperty('RESEND_API_KEY');
  if (!apiKey) throw new Error('RESEND_API_KEY não configurada nas Script Properties');

  var file = DriveApp.getFileById(props.getProperty('DRIVE_FILE_ID'));
  var greeting = name ? name.split(' ')[0] : 'tudo bem';

  var payload = {
    from: 'Amanda e o Mistério do Jabuti <livro@SEU-DOMINIO-VERIFICADO.com>',
    to: [email],
    subject: 'Seu e-book "Amanda e o Mistério do Jabuti" chegou! 🐢🔍',
    text: 'Olá, ' + greeting + '!\n\n' +
      'Obrigado por baixar "Amanda e o Mistério do Jabuti". O livro está anexado a este e-mail em PDF.\n\n' +
      'Boa leitura!\nEquipe Amanda e o Mistério do Jabuti',
    attachments: [{
      filename: 'amanda-e-o-misterio-do-jabuti.pdf',
      content: Utilities.base64Encode(file.getAs(MimeType.PDF).getBytes()),
    }],
  };

  var res = UrlFetchApp.fetch('https://api.resend.com/emails', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + apiKey },
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() >= 300) {
    throw new Error('Resend ' + res.getResponseCode() + ': ' + res.getContentText());
  }
}

// Rode na mão pelo editor pra validar chave, domínio e anexo antes de soltar o form.
function testEnvio() {
  sendBookEmail(Session.getActiveUser().getEmail(), 'Teste Silva');
}
