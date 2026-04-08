function ok(data) {
  return { success: data };
}

function err(code, message) {
  return { error: { code, message } };
}

module.exports = { ok, err };
