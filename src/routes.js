import React from 'react'

const Dashboard = React.lazy(() => import('./views/dashboard/Dashboard'))
const Reception = React.lazy(() => import('./views/pages/forms/Reception'))
const Vitals = React.lazy(() => import('./views/pages/grids/Vitals'))
const Tokens = React.lazy(() => import('./views/pages/grids/Tokens'))
const Appointment = React.lazy(() => import('./views/pages/grids/Appointment'))
const AppointmentSlots = React.lazy(() => import('./views/pages/forms/AppointmentSlots'))
const Stocks = React.lazy(() => import('./views/pages/grids/Stocks'))
const Staff = React.lazy(() => import('./views/pages/grids/Staff'))
const Patients = React.lazy(() => import('./views/pages/grids/Patient'))
const Medicine = React.lazy(() => import('./views/pages/grids/Medicine'))
const Billing = React.lazy(() => import('./views/pages/grids/Billing'))
const Case = React.lazy(() => import('./views/pages/forms/CaseDetails'))
const Designation = React.lazy(() => import('./views/pages/grids/Designation'))
const Specialisation = React.lazy(() => import('./views/pages/grids/Specialisation'))
const Users = React.lazy(() => import('./views/pages/grids/Users'))
const Roles = React.lazy(() => import('./views/pages/grids/Roles'))
const Procedures = React.lazy(() => import('./views/pages/grids/Procedures'))
const PrescriptionSupplies = React.lazy(() => import('./views/pages/grids/PrescriptionSupplies'))
const CaseHistoryPatients = React.lazy(() => import('./views/pages/grids/CaseHistoryPatients'))
const CaseDetailsView = React.lazy(() => import('./views/pages/forms/CaseDetailsView'))
const CaseDetailsEdit = React.lazy(() => import('./views/pages/forms/CaseDetailsEdit'))
const ConsultationFees = React.lazy(() => import('./views/pages/grids/ConsultationFees'))
const DoctorPortal = React.lazy(() => import('./views/pages/forms/DoctorPortal'))
const Room = React.lazy(() => import('./views/pages/grids/Room'))

const routes = [
  { path: '/dashboard', name: 'Dashboard', element: Dashboard, permission: 'DASHBOARD.ACCESS' },
  { path: '/reception', name: 'Reception', element: Reception, permission: 'RECEPTION.ACCESS' },
  { path: '/vitals', name: 'Vitals', element: Vitals, permission: 'VITALS.ACCESS' },
  { path: '/tokens', name: 'Tokens', element: Tokens, permission: 'CONSULTATION.ACCESS' },
  { path: '/doctor-portal', name: 'Doctor Portal', element: DoctorPortal, permission: 'CONSULTATION.ACCESS' },
  { path: '/appointment', name: 'Appointment', element: Appointment, permission: 'APPOINTMENT.ACCESS' },
  { path: '/appointment-slots', name: 'Appointment Slot', element: AppointmentSlots, permission: 'ADMIN.ACCESS' },
  { path: '/stocks', name: 'Stocks', element: Stocks, permission: 'PHARMACY.STOCKS' },
  { path: '/staff', name: 'Staff', element: Staff, permission: 'ADMIN.ACCESS' },
  { path: '/patients', name: 'Patients', element: Patients, permission: 'PATIENT.ACCESS' },
  { path: '/medicine', name: 'Medicine', element: Medicine, permission: 'PHARMACY.MEDICINE' },
  { path: '/billing', name: 'Billing', element: Billing, permission: 'BILLING.ACCESS' },
  { path: '/caseDetails/:id', name: 'CaseDetails', element: Case, permission: 'CONSULTATION.ACCESS' },
  { path: '/caseDetails/:id/edit', name: 'Edit Case History', element: CaseDetailsEdit, permission: 'CASE_HISTORY.ACCESS' },
  { path: '/designation', name: 'Designation', element: Designation, permission: 'ADMIN.ACCESS' },
  { path: '/specialisation', name: 'Specialisation', element: Specialisation, permission: 'ADMIN.ACCESS' },
  { path: '/user', name: 'Users', element: Users, permission: 'ADMIN.ACCESS' },
  { path: '/role', name: 'Roles', element: Roles, permission: 'ADMIN.ACCESS' },
  { path: '/procedures', name: 'Procedures', element: Procedures, permission: 'ADMIN.ACCESS' },
  { path: '/consultation-fees', name: 'Fees', element: ConsultationFees, permission: 'ADMIN.ACCESS' },
  { path: '/rooms', name: 'Room Management', element: Room, permission: 'ADMIN.ACCESS' },
  { path: '/prescription-supplies', name: 'Pharmacy', element: PrescriptionSupplies, permission: 'PHARMACY.SUPPLIES' },
  { path: '/case-history', name: 'Case History', element: CaseHistoryPatients, permission: 'CASE_HISTORY.ACCESS' },
  { path: '/case-history/:id', name: 'View Case History', element: CaseDetailsView, permission: 'CASE_HISTORY.ACCESS' },
]

export default routes
