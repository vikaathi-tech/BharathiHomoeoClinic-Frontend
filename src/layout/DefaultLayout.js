import React from 'react'
import { AppContent, AppSidebar, AppFooter, AppHeader } from '../components/index'
import { AuthorizationProvider } from '../AuthorizationContext'
import ConsultationQueueNotifications from '../components/ConsultationQueueNotifications'
import WorkflowQueueNotifications from '../components/WorkflowQueueNotifications'

const DefaultLayout = () => {
  return (
    <AuthorizationProvider><div>
      <ConsultationQueueNotifications />
      <WorkflowQueueNotifications />
      <AppSidebar />
      <div className="wrapper d-flex flex-column min-vh-100">
        <AppHeader />
        <div className="body flex-grow-1">
          <AppContent />
        </div>
        <AppFooter />
      </div>
    </div></AuthorizationProvider>
  )
}

export default DefaultLayout


