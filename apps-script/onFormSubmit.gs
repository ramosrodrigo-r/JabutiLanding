// Script Properties necessárias: RESEND_API_KEY, DRIVE_FILE_ID, RESEND_AUDIENCE_ID
var OPTIN_QUESTION = 'quero receber novidades sobre futuros projetos culturais, educativos e sociais';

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
    return; // sem e-book entregue, não faz sentido cadastrar na lista
  }

  // Opt-in é opcional: só entra na Audience quem marcou. Falha aqui não invalida a entrega.
  if ((normalized[OPTIN_QUESTION] || '').trim().toLowerCase() === 'sim') {
    try {
      addToAudience(email, name);
    } catch (err) {
      sheet.getRange(row, statusCol).setValue('Enviado (falha ao cadastrar na lista: ' + err.message + ')');
    }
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

function resendFetch(path, body) {
  var apiKey = PropertiesService.getScriptProperties().getProperty('RESEND_API_KEY');
  if (!apiKey) throw new Error('RESEND_API_KEY não configurada nas Script Properties');

  var res = UrlFetchApp.fetch('https://api.resend.com' + path, {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + apiKey },
    payload: JSON.stringify(body),
    muteHttpExceptions: true,
  });

  if (res.getResponseCode() >= 300) {
    throw new Error('Resend ' + res.getResponseCode() + ': ' + res.getContentText());
  }
  return JSON.parse(res.getContentText());
}

function sendBookEmail(email, name) {
  var file = DriveApp.getFileById(PropertiesService.getScriptProperties().getProperty('DRIVE_FILE_ID'));
  var greeting = name ? name.split(' ')[0] : 'tudo bem';

  resendFetch('/emails', {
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
  });
}

function addToAudience(email, name) {
  var audienceId = PropertiesService.getScriptProperties().getProperty('RESEND_AUDIENCE_ID');
  if (!audienceId) throw new Error('RESEND_AUDIENCE_ID não configurada nas Script Properties');

  var parts = name ? name.trim().split(/\s+/) : [];
  resendFetch('/audiences/' + audienceId + '/contacts', {
    email: email,
    first_name: parts[0] || '',
    last_name: parts.slice(1).join(' '),
    unsubscribed: false,
  });
}

// Rode na mão pelo editor pra validar chave, domínio, anexo e Audience antes de soltar o form.
function testEnvio() {
  var email = Session.getActiveUser().getEmail();
  sendBookEmail(email, 'Teste Silva');
  addToAudience(email, 'Teste Silva');
}
