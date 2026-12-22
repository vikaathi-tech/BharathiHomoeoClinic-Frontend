import React from 'react'
import { ClinicDocumentHeader, ClinicDocumentFooter } from './ClinicDocumentHeader'
import { billColumns, billDocumentItems, billMetadata, billMoney, billSummary } from '../billingFormatting.mjs'
export default function BillDocument({ bill }) {
  if (!bill) return null
  return <div className="bill-document">
    <ClinicDocumentHeader />
    <div className="document-meta mb-4">
      {billMetadata(bill).map(([label, value]) => <div key={label}><strong>{label}</strong><span>:</span><span>{value}</span></div>)}
    </div>
    <table className="table table-bordered"><thead><tr>{billColumns.map((label, index) => <th key={label} className={index === 2 ? 'text-center' : index > 2 ? 'text-end' : undefined}>{label}</th>)}</tr></thead><tbody>
      {billDocumentItems(bill).map((item, index) =>
        <tr key={index}><td>{index + 1}</td><td>{item.itemName}</td><td className="text-center">{item.quantity}</td><td className="text-end">{billMoney(item.unitPrice)}</td><td className="text-end fw-bold">{billMoney(item.quantity * item.unitPrice)}</td></tr>
      )}
    </tbody></table>
    <div className="billing-view-summary ms-auto mb-4">
      {billSummary(bill).map(([label, value]) => <div key={label}><span>{label}</span><strong>{value}</strong></div>)}
    </div>
    <p><strong>Thank you for your visit.</strong><br />Please retain this statement for your records.</p>
    <ClinicDocumentFooter />
  </div>
}
