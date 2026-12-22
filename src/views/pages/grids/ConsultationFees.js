import React from 'react'
import { useFetchData } from '../../../Api'
import EntityCrudTable from './EntityCrudTable'

const ConsultationFees = () => {
  const { datalist: staff } = useFetchData('Staff', 'GetAll')
  const doctors = staff.filter((item) => item.isDoctor)

  return <EntityCrudTable
    controller="ConsultationFee"
    title="ConsultationFee"
    idKey="feeId"
    fields={[
      {
        key: 'doctorId', label: 'Doctor', type: 'number',
        options: doctors.map((doctor) => ({
          value: doctor.staffId,
          label: `${doctor.firstName} ${doctor.lastName} - ${doctor.specializationName}`,
        })),
      },
      { key: 'fees', label: 'Consultation Fee', type: 'number' },
    ]}
    columns={[
      { key: 'doctorName', label: 'Doctor', value: (item) => item.doctorName },
      { key: 'fees', label: 'Fees', value: (item) => item.fees },
    ]}
  />
}

export default ConsultationFees
