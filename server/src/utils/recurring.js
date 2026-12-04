import Recurring from '../models/Recurring.js';
import Transaction from '../models/Transaction.js';

export function advance(date, frequency) {
  const d = new Date(date);
  if (frequency === 'daily') d.setUTCDate(d.getUTCDate() + 1);
  else if (frequency === 'weekly') d.setUTCDate(d.getUTCDate() + 7);
  else {
    const day = d.getUTCDate();
    d.setUTCDate(1);
    d.setUTCMonth(d.getUTCMonth() + 1);
    const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
    d.setUTCDate(Math.min(day, last));
  }
  return d;
}

// Creates a transaction for every repeat that came due since we last checked.
export async function processRecurring(userId) {
  const now = new Date();
  const due = await Recurring.find({ user: userId, active: true, nextDate: { $lte: now } });
  let created = 0;
  for (const r of due) {
    let guard = 0;
    while (r.nextDate <= now && guard++ < 400) {
      await Transaction.create({
        user: userId, type: r.type, amount: r.amount, category: r.category,
        title: r.title, method: r.method, date: r.nextDate, recurring: r._id,
      });
      r.nextDate = advance(r.nextDate, r.frequency);
      created++;
    }
    await r.save();
  }
  return created;
}
