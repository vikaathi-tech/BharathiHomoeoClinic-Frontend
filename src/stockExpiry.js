export const EXPIRING_STOCKS_ROUTE = '/stocks?expiry=60'

const dateKey = (date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const stocksExpiringWithin60Days = (stocks, now = new Date()) => {
  const end = new Date(now)
  end.setDate(end.getDate() + 60)
  const today = dateKey(now)
  const cutoff = dateKey(end)
  return stocks.filter(({ expiryDate }) => expiryDate && expiryDate >= today && expiryDate <= cutoff)
}
