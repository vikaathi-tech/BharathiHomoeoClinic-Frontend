import useQueueGridRefresh from '../../../components/useQueueGridRefresh'
import React, { useEffect, useRef, useState } from 'react'
import CIcon from '@coreui/icons-react'
import { cilInfo, cilWarning } from '@coreui/icons'
import {
  CButton,
} from '@coreui/react'
import { toast } from 'react-toastify'
import { useFetchData } from '../../../Api'
import { PostData } from '../../../ApiPost'
import { medicineBatchWarning } from '../../../medicineBatchWarnings'
import PaginatedTable, { GridLoader } from './PaginatedTable'
import PrescriptionView, { downloadPrescription, printPrescription } from '../forms/PrescriptionView'

const medicineLabel = (medicine) => `${medicine.medicineName}-${medicine.potency}`

const PharmacySupplies = () => {
  const { datalist, isLoading, fetchError, fetchItems } = useFetchData('PharmacySupply', 'GetPrescriptions')
  const { datalist: catalog } = useFetchData('Medicine', 'GetAll')
  const { datalist: batches, fetchItems: fetchBatches } = useFetchData('PharmacySupply', 'AvailableBatches')
  useQueueGridRefresh('pharmacy', fetchItems)
  const [details, setDetails] = useState(null)
  const [movingKey, setMovingKey] = useState(null)
  const [batchWarning, setBatchWarning] = useState(null)
  const batchDialog = useRef(null)

  useEffect(() => {
    if (batchWarning) batchDialog.current.showModal()
  }, [batchWarning])

  const dismissBatchWarning = () => {
    batchDialog.current.close()
    setBatchWarning(null)
  }

  const [selectedIndexes, setSelectedIndexes] = useState([])
  const openPrescription = (prescription) => {
    setSelectedIndexes([])
    setDetails(prescription)
    if (prescription.canMoveToBilling) void fetchBatches()
  }
  const selectMedicine = (index, checked, medicine) => {
    setSelectedIndexes((current) => checked ? [...current, index] : current.filter((value) => value !== index))
    if (checked) {
      const warning = medicineBatchWarning(medicine, catalog, batches)
      if (warning) setBatchWarning(warning)
    }
  }
  const prescriptions = datalist

  const moveToBilling = async (prescription) => {
    if (movingKey) return
    setMovingKey(prescription.key)
    try {
      await PostData('PharmacySupply', 'MoveToBilling', { prescriptionId: prescription.prescriptionId, selectedMedicineIndexes: selectedIndexes, ...(prescription.prescriptionId ? {} : { sourcePharmacySupplyId: prescription.medicines[0]?.pharmacySupplyId }), pharmacySupplyIds: prescription.medicines.filter((_, index) => selectedIndexes.includes(index)).map((item) => item.pharmacySupplyId) })
      toast.success(`${prescription.patientName} moved to billing.`)
      setDetails(null)
      await fetchItems()
    } catch (moveError) {
      toast.error(moveError.message || 'Unable to move pharmacy supplies to billing.')
    } finally {
      setMovingKey(null)
    }
  }

  if (isLoading) return <GridLoader />
  if (fetchError) return <div className="text-danger">{fetchError}</div>

  const columns = [
    { key: 'patientName', label: 'Patient Name', _props: { scope: 'col' } },
    { key: 'doctorName', label: 'Prescribed By', _props: { scope: 'col' } },
    { key: 'medicineName', label: 'Medicine', _props: { scope: 'col' } },
    { key: 'date', label: 'Prescription Date', _props: { scope: 'col' } },
    { key: 'actions', label: 'Actions', _props: { scope: 'col' } },
  ]
  const items = prescriptions.map((prescription) => {
    const allMedicines = [...prescription.medicines, ...(prescription.homoeoMedicines || [])]
    const medicineList = allMedicines.map(medicineLabel).join('\n')
    return {
      patientName: prescription.patientName,
      doctorName: prescription.doctorName,
      medicineName: (
        <div className="d-flex align-items-center gap-2">
          <span>{allMedicines.length} medicine{allMedicines.length === 1 ? '' : 's'}</span>
          <CButton color="info" variant="ghost" size="sm" title={medicineList} aria-label={`View medicines for ${prescription.patientName}`} onClick={() => openPrescription(prescription)}>
            <CIcon icon={cilInfo} />
          </CButton>
        </div>
      ),
      date: new Date(prescription.date).toLocaleString(),
      _sortValues: { date: new Date(prescription.date).getTime() },
      actions: (
        <div className="d-flex flex-wrap gap-2 align-items-center">
          <CButton color="primary" variant="outline" size="sm" onClick={() => printPrescription(prescription)}>Print</CButton>
          <CButton color="dark" variant="outline" size="sm" onClick={() => downloadPrescription(prescription)}>Download</CButton>
          {prescription.canMoveToBilling && (
            <CButton color="success" size="sm" disabled={movingKey === prescription.key} onClick={() => openPrescription(prescription)}>
              View Prescription
            </CButton>
          )}
        </div>
      ),
    }
  })

  return (
    <>
      <PaginatedTable columns={columns} items={items} gridTitle="Pharmacy" />

      <PrescriptionView
        visible={Boolean(details)}
        onClose={() => !movingKey && setDetails(null)}
        prescription={details}
        selectedIndexes={selectedIndexes}
        onSelectionChange={details?.canMoveToBilling ? selectMedicine : undefined}
        onMoveToBilling={details?.canMoveToBilling ? () => moveToBilling(details) : undefined}
        isMoving={Boolean(movingKey)}
      />

      {batchWarning && (
        <dialog
          ref={batchDialog}
          className="pharmacy-batch-dialog"
          aria-labelledby="pharmacy-batch-title"
          aria-describedby="pharmacy-batch-message"
          onCancel={(event) => {
            event.preventDefault()
            dismissBatchWarning()
          }}
        >
          <header className="pharmacy-batch-dialog__heading">
            <span className="pharmacy-batch-dialog__icon" aria-hidden="true"><CIcon icon={cilWarning} /></span>
            <h2 id="pharmacy-batch-title">Medicine batch expiry</h2>
          </header>
          <div className="pharmacy-batch-dialog__body">
            <p id="pharmacy-batch-message">{batchWarning}</p>
          </div>
          <div className="pharmacy-batch-dialog__actions">
            <CButton className="pharmacy-batch-dialog__confirm" onClick={dismissBatchWarning}>OK</CButton>
          </div>
        </dialog>
      )}
    </>
  )
}

export default PharmacySupplies
