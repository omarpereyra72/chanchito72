/**
 * chanchito72 · SALDOS
 * ─────────────────────────────────────────────────────────────
 * Agrega al Apps Script de FINANZAS_DASHBOARD dos acciones para la app:
 *   GET ?action=getSaldos                       → lista de cuentas + total en pesos
 *   GET ?action=updateSaldo&fila=N&entidad=X&saldo=Y → cambia el saldo de una cuenta
 *
 * INSTALACIÓN
 * 1) En el editor de Apps Script: Archivos ＋ → Script → nombre "Saldos_chanchito72"
 *    y pegar este archivo completo.
 * 2) En la función doGet(e) existente, agregar como PRIMERA línea:
 *        const c72 = c72Route_(e); if (c72) return c72;
 * 3) Implementar → Gestionar implementaciones → editar (lápiz) la implementación
 *    actual → Versión: "Nueva versión" → Implementar.
 *    (Así la URL /exec no cambia y chanchito72 sigue funcionando.)
 *
 * La hoja "Saldos" tiene bloques que empiezan con una fila de encabezado
 * "Entidad | Tipo | Saldo en <moneda>". La moneda de cada fila sale de ese
 * encabezado: pesos → ARS, dólares → USD, euros → EUR. El total solo suma ARS.
 */

const C72_SALDOS_HOJA = 'Saldos';

function c72Route_(e) {
  const a = e && e.parameter && e.parameter.action;
  if (a === 'getSaldos')   return c72Json_(c72Saldos_());
  if (a === 'updateSaldo') return c72Json_(c72UpdateSaldo_(e.parameter));
  return null;
}

function c72Json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

function c72Moneda_(encabezado) {
  const h = String(encabezado).toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (h.indexOf('peso') >= 0) return 'ARS';
  if (h.indexOf('dolar') >= 0 || h.indexOf('usd') >= 0) return 'USD';
  if (h.indexOf('euro') >= 0 || h.indexOf('eur') >= 0) return 'EUR';
  return 'OTRA';
}

function c72Saldos_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(C72_SALDOS_HOJA);
  if (!sh) return { ok: false, error: 'No existe la hoja ' + C72_SALDOS_HOJA };
  const last = sh.getLastRow();
  if (last < 1) return { ok: true, saldos: [], totalARS: 0 };
  const vals = sh.getRange(1, 1, last, 3).getValues();
  const saldos = [];
  let moneda = null;
  vals.forEach(function (r, i) {
    const ent = String(r[0]).trim();
    if (ent.toLowerCase() === 'entidad') { moneda = c72Moneda_(r[2]); return; }
    if (!ent || !moneda) return;
    saldos.push({
      fila: i + 1,
      entidad: ent,
      tipo: String(r[1]).trim(),
      saldo: Number(r[2]) || 0,
      moneda: moneda
    });
  });
  const totalARS = saldos
    .filter(function (x) { return x.moneda === 'ARS'; })
    .reduce(function (s, x) { return s + x.saldo; }, 0);
  return { ok: true, saldos: saldos, totalARS: Math.round(totalARS * 100) / 100 };
}

function c72UpdateSaldo_(p) {
  const fila = Number(p.fila);
  const saldo = Number(p.saldo);
  if (!fila || !isFinite(saldo)) return { ok: false, error: 'Datos inválidos' };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const actual = c72Saldos_();
    if (!actual.ok) return actual;
    const cur = actual.saldos.filter(function (x) { return x.fila === fila; })[0];
    if (!cur) return { ok: false, error: 'Cuenta no encontrada' };
    // control: la fila tiene que seguir siendo la misma entidad
    if (String(p.entidad || '') !== cur.entidad) {
      return { ok: false, error: 'La planilla cambió, recargá la lista' };
    }
    SpreadsheetApp.getActive().getSheetByName(C72_SALDOS_HOJA)
      .getRange(fila, 3).setValue(Math.round(saldo * 100) / 100);
    SpreadsheetApp.flush();
    const r = c72Saldos_();
    r.anterior = cur.saldo;
    return r;
  } finally {
    lock.releaseLock();
  }
}
