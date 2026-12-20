const currencies = new Set(['CAD', 'USD', 'EUR', 'GBP']);
const timestamp = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;

function instant(value, field) {
  if (typeof value !== 'string' || !timestamp.test(value)) {
    throw new Error(`${field} must be a UTC timestamp with seconds`);
  }
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date.toISOString().replace('.000Z', 'Z') !== value) {
    throw new Error(`${field} is not a valid calendar timestamp`);
  }
  return date.getTime();
}

function minorUnits(value) {
  if (typeof value !== 'string' || !/^(0|[1-9]\d{0,14})(\.\d{1,2})?$/.test(value)) {
    throw new Error('amount must be a positive decimal string with at most two decimal places');
  }
  const [whole, fraction = ''] = value.split('.');
  const units = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'));
  if (units === 0n) throw new Error('amount must be positive');
  return units;
}

export function formatAmount(units) {
  const sign = units < 0n ? '-' : '';
  const absolute = units < 0n ? -units : units;
  return `${sign}${absolute / 100n}.${String(absolute % 100n).padStart(2, '0')}`;
}

export function reconcile(records, start, end) {
  const from = instant(start, 'start');
  const until = instant(end, 'end');
  if (from >= until) throw new Error('end must be after start');
  if (!Array.isArray(records)) throw new Error('records must be an array');
  const ids = new Set();
  const events = records.map((record, index) => {
    try {
      if (!record || typeof record !== 'object' || Array.isArray(record)) throw new Error('expected an object');
      const { id, type, currency, amount, at, paymentId } = record;
      if (typeof id !== 'string' || !id.trim() || id !== id.trim()) throw new Error('invalid id');
      if (ids.has(id)) throw new Error(`duplicate id ${id}`);
      ids.add(id);
      if (!currencies.has(currency)) throw new Error('unsupported currency');
      if (type !== 'payment' && type !== 'refund') throw new Error('type must be payment or refund');
      if (type === 'refund' && (typeof paymentId !== 'string' || !paymentId)) throw new Error('refund needs paymentId');
      if (type === 'payment' && paymentId !== undefined) throw new Error('payment cannot have paymentId');
      return { id, type, currency, units: minorUnits(amount), time: instant(at, 'at'), paymentId, index };
    } catch (error) {
      throw new Error(`record ${index + 1}: ${error.message}`);
    }
  }).sort((a, b) => a.time - b.time || Number(a.type === 'refund') - Number(b.type === 'refund') || a.index - b.index);
  const payments = new Map();
  const totals = new Map();
  for (const event of events) {
    if (event.time >= until) continue;
    if (event.type === 'payment') {
      payments.set(event.id, { currency: event.currency, remaining: event.units });
    } else {
      const payment = payments.get(event.paymentId);
      if (!payment) throw new Error(`refund ${event.id}: payment not found before refund`);
      if (payment.currency !== event.currency) throw new Error(`refund ${event.id}: currency mismatch`);
      if (payment.remaining < event.units) throw new Error(`refund ${event.id}: exceeds remaining payment`);
      payment.remaining -= event.units;
    }
    if (event.time < from) continue;
    if (!totals.has(event.currency)) totals.set(event.currency, { received: 0n, refunded: 0n, count: 0 });
    const total = totals.get(event.currency);
    total[event.type === 'payment' ? 'received' : 'refunded'] += event.units;
    total.count++;
  }
  return [...totals.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([currency, total]) => ({
    currency, received: formatAmount(total.received), refunded: formatAmount(total.refunded),
    net: formatAmount(total.received - total.refunded), count: total.count,
  }));
}
