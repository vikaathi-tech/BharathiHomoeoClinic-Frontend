import React from 'react'
import CIcon from '@coreui/icons-react'
import {
  cilSpeedometer,
  cilCalendarCheck,
  cilNoteAdd,
  cilRoom,
  cilMedicalCross,
  cilStorage,
  cilLibraryBuilding,
  cilCalculator
} from '@coreui/icons'
import { CNavGroup, CNavItem } from '@coreui/react'

const _nav = [
  {
    component: CNavItem,
    name: 'Dashboard',
    to: '/dashboard',
    icon: <CIcon icon={cilSpeedometer} customClassName="nav-icon" />
  },
  {
    component: CNavItem,
    name: 'Reception',
    to: '/reception',
    icon: <CIcon icon={cilRoom} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Vitals',
    to: '/vitals',
    icon: <CIcon icon={cilNoteAdd} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Consultation',
    to: '/tokens',
    activePaths: ['/caseDetails/:id'],
    icon: <CIcon icon={cilMedicalCross} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Case History',
    to: '/case-history',
    icon: <CIcon icon={cilNoteAdd} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Appointment',
    to: '/appointment',
    icon: <CIcon icon={cilCalendarCheck} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Pharmacy',
    to: '/prescription-supplies',
    icon: <CIcon icon={cilStorage} customClassName="nav-icon" />,
  },
  {
    component: CNavItem,
    name: 'Billing',
    to: '/billing',
    icon: <CIcon icon={cilCalculator} customClassName="nav-icon" />,
  },
  {
    component: CNavGroup,
    name: 'Admin',
    className: 'sidebar-admin-group',
    to: '/grids',
    icon: <CIcon icon={cilLibraryBuilding} customClassName="nav-icon" />,
    items: [
      {
        component: CNavItem,
        name: 'Appointment Slot',
        to: '/appointment-slots',
      },
      {
        component: CNavItem,
        name: 'Medicine',
        to: '/medicine',
      },
      {
        component: CNavItem,
        name: 'Stocks',
        to: '/stocks',
      },
      {
        component: CNavItem,
        name: 'Users',
        to: '/user',
      },
      {
        component: CNavItem,
        name: 'Staff',
        to: '/staff',
      },
      {
        component: CNavItem,
        name: 'Designation',
        to: '/designation',
      },
      {
        component: CNavItem,
        name: 'Specialisation',
        to: '/specialisation',
      },
      {
        component: CNavItem,
        name: 'Role',
        to: '/role',
      },
      {
        component: CNavItem,
        name: 'Procedures',
        to: '/procedures',
      },
      {
        component: CNavItem,
        name: 'Fees',
        to: '/consultation-fees',
      },
      {
        component: CNavItem,
        name: 'Room Management',
        to: '/rooms',
      }
    ],
  },

]

export default _nav
