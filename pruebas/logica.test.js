/* node --test pruebas/ */
const test = require('node:test'), eq = require('node:assert').deepStrictEqual, ok = require('node:assert').ok;
const L = require('../js/logica.js');
const S = (o = {}) => Object.assign({ cars: [{ id: 'c', type: 'turismo', name: 'A', mat: '2020-05-10' }], log: [], plans: [] }, o);
const e = (id, type, date, o) => Object.assign({ id, car: 'c', type, date }, o);

test('fechas: fin de mes y bisiestos', () => {
  eq(L.Fechas.meses(1, '2026-01-31'), '2026-02-28'); eq(L.Fechas.meses(12, '2024-02-29'), '2025-02-28');
  eq(L.Fechas.meses(-1, '2026-01-15'), '2025-12-15'); eq(L.Fechas.valida('2026-02-30'), false); eq(L.relativo(-3), 'hace 3 días');
});
test('números en formato español', () => {
  eq(L.numero('1.234,56'), 1234.56); eq(L.numero('12.500'), 12500); eq(L.numero('35.125', false), 35.125);
  eq(L.numero(''), null); ok(Number.isNaN(L.numero('abc'))); ok(Number.isNaN(L.numero('-3'))); eq(L.fmtNum(1234567.5, 2), '1.234.567,50');
});
test('ITV de turismo: 4 años sin ITV, bienal hasta 10, anual después', () => {
  eq(L.primeraITV('turismo', '2020-05-10'), '2024-05-10');
  eq(L.proximaITV('turismo', '2020-05-10', '2024-05-10'), '2026-05-10');
  eq(L.proximaITV('turismo', '2020-05-10', '2022-01-01'), '2024-05-10');
  eq(L.proximaITV('turismo', '2010-05-10', '2026-06-01'), '2027-06-01');
  eq(L.proximaITV('turismo', '2016-05-10', '2026-05-10'), '2027-05-10');
});
test('ITV: hasta un mes antes conserva la fecha; antes, no', () => {
  eq(L.proximaITV('turismo', '2010-05-10', '2026-04-20', '2026-05-10'), '2027-05-10');
  eq(L.proximaITV('turismo', '2010-05-10', '2026-04-01', '2026-05-10'), '2027-04-01');
  eq(L.proximaITV('turismo', '2020-05-10', '2024-04-20', '2024-05-10'), '2026-05-10');
});
test('ITV de moto y furgoneta', () => {
  eq(L.proximaITV('moto', '2005-01-01', '2026-01-01'), '2028-01-01');
  eq(L.proximaITV('furgoneta', '2023-01-01', '2025-01-01'), '2027-01-01');
  eq(L.proximaITV('furgoneta', '2018-01-01', '2026-01-01'), '2027-01-01');
  eq(L.proximaITV('furgoneta', '2010-01-01', '2026-01-01'), '2026-07-01');
  eq(L.proximaITV('otro', '2010-01-01', '2026-01-01'), '');
});
test('avisos: el último apunte manda y los estados son correctos', () => {
  const s = S({ log: [e('1', 'itv', '2024-05-01', { next: '2026-05-10' }), e('2', 'seguro', '2025-02-01', { next: '2026-01-31', company: 'X' })] });
  const a = L.avisos(s, '2026-04-15'); eq(a.map(x => [x.kind, x.st]), [['seguro', 'venc'], ['itv', 'pronto']]);
  s.cars[0].old = 1; eq(L.avisos(s, '2026-04-15'), []);
});
test('avisos: sin datos pide completar; con matrícula reciente calcula la primera ITV', () => {
  eq(L.avisos(S(), '2026-01-01').map(x => x.st), ['falta', 'falta']);
  eq(L.avisos(S(), '2023-01-01')[0].date, '2024-05-10');
});
test('mantenimiento por km y por fecha, y borrar el apunte lo deshace', () => {
  const p = { id: 'p', car: 'c', name: 'Aceite', months: 12, km: 15000, lastDate: '2025-01-01', lastKm: 10000 };
  const s = S({ plans: [p], log: [e('1', 'km', '2025-01-01', { km: 10000 }), e('2', 'km', '2025-07-20', { km: 24500 })] });
  let a = L.avisos(s, '2025-07-20').find(x => x.kind === 'plan'); eq([a.date, a.km, a.kmLeft, a.st], ['2026-01-01', 25000, 500, 'pronto']); ok(a.est > '2025-07-20' && a.est < '2025-08-05');
  s.log.push(e('3', 'taller', '2025-07-21', { plans: ['p'] }));
  a = L.avisos(s, '2025-07-21').find(x => x.kind === 'plan'); eq([a.date, a.km, a.st], ['2026-07-21', 39500, 'ok']);
  s.log.pop(); eq(L.avisos(s, '2025-07-21').find(x => x.kind === 'plan').km, 25000);
});
test('aviso de una vez desaparece al hacerlo', () => {
  const s = S({ plans: [{ id: 'p', car: 'c', name: 'Batería', once: true, date: '2026-01-10' }] });
  ok(L.avisos(s, '2026-01-01').some(x => x.kind === 'plan')); s.log.push(e('1', 'taller', '2026-01-02', { plans: ['p'] })); ok(!L.avisos(s, '2026-01-03').some(x => x.kind === 'plan'));
});
test('lecturas que no cuadran', () => {
  const log = [e('1', 'km', '2026-01-01', { km: 1000 }), e('2', 'km', '2026-03-01', { km: 3000 })];
  ok(L.kmNoCuadra(log, 'c', '2026-02-01', 900)); ok(L.kmNoCuadra(log, 'c', '2026-02-01', 3500)); eq(L.kmNoCuadra(log, 'c', '2026-02-01', 2000), ''); eq(L.kmNoCuadra(log, 'c', '2026-02-01', 900, '1'), '');
});
test('coste por km y categorías', () => {
  const log = [e('1', 'km', '2026-01-01', { km: 0 }), e('2', 'gasto', '2026-01-05', { cost: 100, cat: 'Peajes' }), e('3', 'taller', '2026-02-01', { km: 1000, cost: 100 })];
  eq(L.costeKm(log, 'c'), .2); eq(L.porCategoria(log.slice(1)), [['Peajes', 100], ['Taller', 100]]); eq(L.porMes(log.slice(1)).slice(0, 2), [100, 100]);
});
test('calendario y CSV bien formados', () => {
  const t = L.ics([{ uid: 'x', date: '2026-12-31', title: 'ITV, coche; ñ'.repeat(8), text: 'a\nb' }], new Date(0));
  ok(t.split('\r\n').every(l => Buffer.byteLength(l) <= 75)); ok(t.includes('DTEND;VALUE=DATE:20270101')); ok(t.includes('DTSTAMP:19700101T000000Z')); ok(t.includes('ITV\\, coche\\; '));
  const c = L.csv(S({ log: [e('1', 'gasto', '2026-01-01', { cost: 1234.5, note: '=SUM(A1);"x"', cat: 'Otros' })] })); ok(c.includes('1234,50')); ok(c.includes(`"'=SUM(A1);""x"""`));
});
test('panel: resumen del mecánico, progreso y últimos 12 meses', () => {
  const log = [e('1', 'taller', '2025-03-01', { km: 1000, cost: 100, place: 'Paco' }), e('2', 'taller', '2026-02-01', { km: 9000, cost: 300, place: 'Paco' }), e('3', 'km', '2026-03-01', { km: 9500 })];
  const r = L.resumenTaller(log, 'c', '2026-03-03'); eq([r.n, r.total, r.media, r.dias, r.kmDesde, r.anio, r.lugar], [2, 400, 200, 30, 500, 300, 'Paco']);
  const u = L.ultimos12(log, 'c', '2026-03-31'); eq([u.length, u[0].ym, u[11].ym, u[10].v], [12, '2025-04', '2026-03', 300]);
  const a = L.avisos(S({ log, plans: [{ id: 'p', car: 'c', name: 'X', km: 1000, lastKm: 9000, lastDate: '2026-02-01' }] }), '2026-03-01').find(x => x.kind === 'plan'); eq(a.pct, .5);
});
test('cita con hora en el calendario', () => {
  const t = L.ics([{ uid: 'x', date: '2026-12-31', time: '23:30', title: 'Cita' }]); ok(t.includes('DTSTART:20261231T233000')); ok(t.includes('DTEND:20270101T003000'));
});
test('recomendadas según el vehículo; sin apuntar no avisan', () => {
  const k = c => L.recomendadas({ plans: [] }, Object.assign({ id: 'c' }, c)).map(x => x.rec.k);
  ok(k({ type: 'turismo', fuel: 'gasolina' }).includes('bujias')); ok(!k({ type: 'turismo', fuel: 'diesel' }).includes('bujias')); ok(!k({ type: 'turismo', fuel: 'electrico' }).includes('aceite'));
  ok(k({ type: 'moto', fuel: 'gasolina' }).includes('cadena')); ok(!k({ type: 'moto', fuel: 'gasolina' }).includes('correa')); ok(!k({ type: 'turismo', fuel: 'gasolina' }).includes('cadena'));
  const p = { id: 'craceite', car: 'c', rec: 'aceite', name: 'Aceite y filtro', km: 20000, months: 0 }, s = S({ plans: [p], log: [e('1', 'km', '2026-01-01', { km: 100 })] });
  ok(!L.avisos(s, '2026-01-02').some(a => a.kind === 'plan')); s.log.push(e('2', 'taller', '2026-01-02', { km: 500, plans: ['craceite'] }));
  eq(L.avisos(s, '2026-01-02').find(a => a.kind === 'plan').km, 20500); p.off = 1; ok(!L.avisos(s, '2026-01-02').some(a => a.kind === 'plan'));
});
test('seguro sin vencimiento: no avisa ni arrastra el anterior', () => {
  ok(!L.avisos(S({ log: [e('1', 'seguro', '2024-01-01', { next: '2025-01-01' }), e('2', 'seguro', '2025-01-01')] }), '2026-01-01').some(a => a.kind === 'seguro'));
});
test('gráfica: todas las lecturas, también del mismo día, y ejes redondos', () => {
  const P = L.serieKm([e('1', 'km', '2026-01-01', { km: 100 }), e('2', 'taller', '2026-01-01', { km: 200 }), e('3', 'km', '2026-02-01', { km: 900 }), e('4', 'gasto', '2026-02-02')], 'c');
  eq(P.map(p => p.v), [100, 200, 900]); ok(P[0].t < P[1].t && P[1].t < P[2].t);
  eq(L.escala(36000, 62570), [30000, 40000, 50000, 60000, 70000]); const u = L.escala(5000, 5000); ok(u[0] <= 5000 && u[u.length - 1] >= 5000 && u.length > 1); eq(L.escala(0, 0)[0], 0);
});
test('texto de cada cuánto', () => { eq(L.cadaCuanto(12, 15000), 'cada 15.000 km o 1 año'); eq(L.cadaCuanto(1, 0), 'cada mes'); eq(L.cadaCuanto(24, 0), 'cada 2 años'); });
