export function formatINR(value, prefix = '₹') {
  const num = Math.round(Number(value) || 0)
  return `${prefix}${num.toLocaleString('en-IN')}`
}
