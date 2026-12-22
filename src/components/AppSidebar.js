import React, { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'

import {
  CCloseButton,
  CSidebar,
  CSidebarBrand,
  CSidebarFooter,
  CSidebarHeader,
  CSidebarToggler,
} from '@coreui/react'

import { AppSidebarNav } from './AppSidebarNav'
import ClinicLogo, { clinicMark } from './ClinicLogo'

// sidebar nav config
import navigation from '../_nav'
import routes from '../routes'
import { useAuthorization } from '../AuthorizationContext'

const AppSidebar = () => {
  const dispatch = useDispatch()
  const unfoldable = useSelector((state) => state.sidebarUnfoldable)
  const sidebarShow = useSelector((state) => state.sidebarShow)
  const [theme, setTheme] = useState(() => document.documentElement.dataset.coreuiTheme || 'light')
  const { hasPermission } = useAuthorization()
  useEffect(() => {
    const syncTheme = () => setTheme(document.documentElement.dataset.coreuiTheme || 'light')
    document.documentElement.addEventListener('ColorSchemeChange', syncTheme)
    syncTheme()
    return () => document.documentElement.removeEventListener('ColorSchemeChange', syncTheme)
  }, [])
  const filterItems = (items) => items.reduce((allowed, item) => {
    const children = item.items ? filterItems(item.items) : null
    const permission = routes.find((route) => route.path === item.to)?.permission
    if ((children && children.length) || (!item.items && hasPermission(permission))) {
      allowed.push(children ? { ...item, items: children } : item)
    }
    return allowed
  }, [])
  return (
    <CSidebar
      className="app-sidebar border-end"
      colorScheme={theme}
      position="fixed"
      unfoldable={unfoldable}
      visible={sidebarShow}
      onVisibleChange={(visible) => {
        dispatch({ type: 'set', sidebarShow: visible })
      }}
    >
      <CSidebarHeader className="app-sidebar-header border-bottom">
        <CSidebarBrand className="app-sidebar-brand" to="/">
          <ClinicLogo className="app-sidebar-brand-full" dark={theme === 'dark'} />
          <img className="app-sidebar-brand-narrow" src={clinicMark} alt="Dr Bharathi’s Homeo Care" />
        </CSidebarBrand>
        <CCloseButton
          className="d-lg-none"
          theme={theme}
          onClick={() => dispatch({ type: 'set', sidebarShow: false })}
        />
      </CSidebarHeader>
      <AppSidebarNav items={filterItems(navigation)} />
      <CSidebarFooter className="border-top d-none d-lg-flex">
        <CSidebarToggler
          onClick={() => dispatch({ type: 'set', sidebarUnfoldable: !unfoldable })}
        />
      </CSidebarFooter>
    </CSidebar>
  )
}

export default React.memo(AppSidebar)
