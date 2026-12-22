import React, { Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { CContainer, CSpinner } from '@coreui/react'

// routes config
import routes from '../routes'
import { useAuthorization } from '../AuthorizationContext'

const AppContent = () => {
  const { hasPermission, isLoading } = useAuthorization()
  if (isLoading) return <CSpinner color="primary" />
  return (
    <CContainer className="px-4" lg>
      <Suspense fallback={<CSpinner color="primary" />}>
        <Routes>
          {routes.map((route, idx) => {
            return (
              route.element && hasPermission(route.permission) && (
                <Route
                  key={idx}
                  path={route.path}
                  name={route.name}
                  element={<route.element />}
                />
              )
            )
          })}
          <Route path="/" element={<Navigate to={routes.find((route) => hasPermission(route.permission))?.path || '/login'} replace />} />
          <Route path="*" element={<div className="alert alert-danger">You do not have permission to access this page.</div>} />
        </Routes>
      </Suspense>
    </CContainer>
  )
}

export default React.memo(AppContent)
