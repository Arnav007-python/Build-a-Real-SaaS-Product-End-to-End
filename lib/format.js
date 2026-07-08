export function money(cents) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD"
  }).format((Number(cents) || 0) / 100);
}

export function invoiceTotal(items) {
  return items.reduce((sum, item) => {
    return sum + Math.round(Number(item.quantity || 0) * Number(item.unitPrice || 0) * 100);
  }, 0);
}
