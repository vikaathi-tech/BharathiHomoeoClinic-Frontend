export const LOW_STOCK_ROUTE = '/stocks?quantity=low'

export const lowStockItems = (stocks) => stocks.filter((item) => Number(item.quantity) <= 10)
