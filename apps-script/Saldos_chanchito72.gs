/**
 * chanchito72 · SALDOS — referencia de lo instalado en el Apps Script
 * ─────────────────────────────────────────────────────────────
 * YA INSTALADO (implementación versión 27, 7 dic 2026) en Código.gs del
 * proyecto del dashboard FINANZAS PERSONALES. Rollback: versión 26.
 *
 * Acciones (vía /api/proxy → Apps Script):
 *   GET ?action=getSaldos
 *       → { ok, saldos:[{fila, entidad, tipo, saldo, moneda}], totalARS }
 *   GET ?action=updateSaldo&fila=N&entidad=X&saldo=Y
 *       → cambia solo la columna C de esa fila (verifica que la entidad
 *         coincida) y devuelve lo mismo que getSaldos + "anterior".
 *
 * Reutiliza getSaldos(), findSheet_(), jsonOutput_() y NOMBRES_SALDOS que
 * ya existen en Código.gs. Este es el código agregado:
 */

// ── dentro de handleApiRequest_(action, params), antes de "Acción desconocida" ──
//    // chanchito72 · saldos de cuentas (hoja Saldos)
//    if (action === 'getSaldos') {
//      return jsonOutput_(c72SaldosResp_());
//    }
//    if (action === 'updateSaldo') {
//      // cambia solo el saldo (columna C) de una cuenta existente
//      const fila = Number(params.fila);
//      const saldo = Number(params.saldo);
//      if (!fila || params.saldo === undefined || params.saldo === '' || isNaN(saldo)) {
//        return jsonOutput_({ ok: false, error: 'Datos inválidos' });
//      }
//      const lock = LockService.getScriptLock();
//      lock.waitLock(10000);
//      try {
//        const cur = getSaldos().filter(function (s) { return s.fila === fila; })[0];
//        if (!cur) return jsonOutput_({ ok: false, error: 'Cuenta no encontrada' });
//        if (String(params.entidad || '') !== cur.entidad) {
//          return jsonOutput_({ ok: false, error: 'La planilla cambió, recargá la lista' });
//        }
//        findSheet_(NOMBRES_SALDOS).getRange(fila, 3).setValue(Math.round(saldo * 100) / 100);
//        SpreadsheetApp.flush();
//        const r = c72SaldosResp_();
//        r.anterior = cur.saldo;
//        return jsonOutput_(r);
//      } finally {
//        lock.releaseLock();
//      }
//    }

// ── función nueva (nivel superior) ──
/** chanchito72: lista de saldos + total solo en pesos (ARS) */
function c72SaldosResp_() {
  const saldos = getSaldos();
  const total = saldos
    .filter(function (s) { return s.moneda === 'ARS'; })
    .reduce(function (a, s) { return a + (Number(s.saldo) || 0); }, 0);
  return { ok: true, saldos: saldos, totalARS: Math.round(total * 100) / 100 };
}
