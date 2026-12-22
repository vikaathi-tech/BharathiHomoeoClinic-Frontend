import React, { useState } from 'react'
import EntityCrudTable from './EntityCrudTable'

const Medicine = () => {
 const [category, setCategory] = useState('isMedicine')
 return <>
 <div role="tablist" aria-label="Medicine categories" className="nav nav-tabs mb-3">
 {[["isMedicine", "Medicines"], ["isPatent", "Patents"], ["isPlacebo", "Placebo"]].map(([key, label]) => <button key={key} role="tab" aria-selected={category === key} className={category === key ? 'nav-link active' : 'nav-link'} onClick={() => setCategory(key)}>{label}</button>)}
 </div>
 <EntityCrudTable
 key={category}
 groupKey={(item) => JSON.stringify([
   item.medicineName.trim().toLowerCase(),
   category === 'isMedicine' ? (item.potency ?? '').trim() : (item.type ?? '').trim().toLowerCase(),
 ])}
 groupColumns={['name', 'potency', 'type']}
 sortGroupEntries={(left, right) =>
   Number(!left.expiryDate) - Number(!right.expiryDate) ||
   (left.expiryDate || '').localeCompare(right.expiryDate || '')}
 filterItems={(item) => item[category] === true || (category === 'isMedicine' && item.isMedicine === undefined && !item.isPatent && !item.isPlacebo)}
 payloadDefaults={{ isMedicine: category === 'isMedicine', isPatent: category === 'isPatent', isPlacebo: category === 'isPlacebo' }}
  controller="Medicine"
  defaultSort={{ key: 'name', direction: 'asc' }}
  title="Medicine"
  idKey="medicineId"
  columns={[
    { key: 'name', label: 'Medicine', value: (item) => item.medicineName },
    ...(category === 'isMedicine' ? [{ key: 'potency', label: 'Potency', value: (item) => item.potency }] : []),
    ...(category !== 'isMedicine' ? [{ key: 'type', label: 'Type', value: (item) => item.type }] : []),
    ...(category !== 'isMedicine' ? [{ key: 'price', label: 'Price', value: (item) => item.price }] : []),
    { key: 'purchaseDate', label: 'Purchase Date', value: (item) => item.purchaseDate },
    { key: 'expiryDate', label: 'Expiry Date', value: (item) => item.expiryDate },
    { key: 'purchasedFrom', label: 'Purchased From', value: (item) => item.purchasedFrom },
    { key: 'agent', label: 'Agent', value: (item) => item.agent },
  ]}
  fields={[
    { key: 'medicineName', label: 'Medicine Name', width: 6 },
    ...(category === 'isMedicine' ? [{ key: 'potency', label: 'Potency', type: 'text', width: 3, required: false }] : []),
    ...(category !== 'isMedicine' ? [{ key: 'type', label: 'Type', type: 'select', width: 3, options: ['Powder', 'Pills', 'Liquid', 'Tablet', 'Syrup', 'Ointment', 'Oil'].map((value) => ({ value, label: value })) }] : []),
    ...(category !== 'isMedicine' ? [{ key: 'price', label: 'Price', type: 'number', width: 3 }] : []),
    { key: 'purchaseDate', label: 'Purchase Date', type: 'date', width: 6, required: false },
    { key: 'expiryDate', label: 'Expiry Date', type: 'date', width: 6, required: false },
    { key: 'purchasedFrom', label: 'Purchased From', width: 6, required: false },
    { key: 'agent', label: 'Agent', width: 6, required: false },
  ]}
/>
 </>
}

export default Medicine
