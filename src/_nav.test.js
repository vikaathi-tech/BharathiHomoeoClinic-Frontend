import navigation from './_nav'

test('medicine and stocks are under Admin and Pharmacy is a standalone item', () => {
  const admin = navigation.find(item => item.name === 'Admin')
  expect(admin.items.map(item => item.to)).toEqual(expect.arrayContaining(['/medicine', '/stocks']))
  expect(navigation.some(item => ['/medicine', '/stocks'].includes(item.to))).toBe(false)
  const pharmacy = navigation.find(item => item.name === 'Pharmacy')
  expect(pharmacy.to).toBe('/prescription-supplies')
  expect(pharmacy.items).toBeUndefined()
  expect(navigation.filter(item => item.name.includes('Pharmacy'))).toHaveLength(1)
  expect(navigation.slice(-2).map(item => item.name)).toEqual(['Billing', 'Admin'])
})
