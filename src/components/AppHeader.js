import React, { useEffect, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import {
  CContainer,
  CDropdown,
  CDropdownItem,
  CDropdownMenu,
  CDropdownToggle,
  CHeader,
  CHeaderNav,
  CHeaderToggler,
  useColorModes,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { toast } from 'react-toastify'
import {
  cilContrast,
  cilMenu,
  cilMoon,
  cilSun,
} from '@coreui/icons'

import { AppBreadcrumb } from './index'
import AppHeaderDropdown from './header/AppHeaderDropdown'
import { PostData } from '../ApiPost'
import { APP_THEME } from '../themePreference'

const AppHeader = () => {
  const headerRef = useRef()
  const { colorMode, setColorMode } = useColorModes('coreui-free-react-admin-template-theme')

  const dispatch = useDispatch()
  const sidebarShow = useSelector((state) => state.sidebarShow)

  useEffect(() => {
    const handleScroll = () => {
      headerRef.current &&
        headerRef.current.classList.toggle('shadow-sm', document.documentElement.scrollTop > 0)
    }

    document.addEventListener('scroll', handleScroll)
    return () => document.removeEventListener('scroll', handleScroll)
  }, [])

  const handleThemeChange = async (mode) => {
    setColorMode(mode)

    try {
      await PostData('Login', 'UpdateAppTheme', { AppTheme: APP_THEME[mode] })
    } catch (error) {
      console.error('Unable to save theme preference:', error)
      toast.error('Theme changed locally, but the preference could not be saved.')
    }
  }

  return (
    <CHeader position="sticky" className="app-header mb-4 p-0" ref={headerRef}>
      <CContainer className="app-header-container px-4" fluid>
        <CHeaderToggler
          className="app-header-menu"
          onClick={() => dispatch({ type: 'set', sidebarShow: !sidebarShow })}
          aria-label="Toggle navigation"
        >
          <CIcon icon={cilMenu} size="lg" />
        </CHeaderToggler>

        <div className="app-header-breadcrumb">
          <AppBreadcrumb />
        </div>

        <CHeaderNav className="app-header-actions ms-auto">
          <CDropdown variant="nav-item" placement="bottom-end">
            <CDropdownToggle className="app-header-icon-button" caret={false} aria-label="Select theme">
              {colorMode === 'dark' ? (
                <CIcon icon={cilMoon} size="lg" />
              ) : colorMode === 'auto' ? (
                <CIcon icon={cilContrast} size="lg" />
              ) : (
                <CIcon icon={cilSun} size="lg" />
              )}
            </CDropdownToggle>
            <CDropdownMenu>
              <CDropdownItem
                active={colorMode === 'light'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => handleThemeChange('light')}
              >
                <CIcon className="me-2" icon={cilSun} size="lg" /> Light
              </CDropdownItem>
              <CDropdownItem
                active={colorMode === 'dark'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => handleThemeChange('dark')}
              >
                <CIcon className="me-2" icon={cilMoon} size="lg" /> Dark
              </CDropdownItem>
              <CDropdownItem
                active={colorMode === 'auto'}
                className="d-flex align-items-center"
                as="button"
                type="button"
                onClick={() => handleThemeChange('auto')}
              >
                <CIcon className="me-2" icon={cilContrast} size="lg" /> Auto
              </CDropdownItem>
            </CDropdownMenu>
          </CDropdown>
          <div className="app-header-divider app-header-divider-actions" aria-hidden="true" />
          <AppHeaderDropdown />
        </CHeaderNav>
      </CContainer>
    </CHeader>
  )
}

export default AppHeader
