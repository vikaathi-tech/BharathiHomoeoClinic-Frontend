import React, { useEffect, useRef, useState } from 'react'
import config from '../../../Config.json';
import { useNavigate } from "react-router-dom";
import { toast } from 'react-toastify'
import {
  CAlert,
  CButton,
  CForm,
  CFormInput,
  CFormCheck,
  CInputGroup,
  CInputGroupText,
  CSpinner,
} from '@coreui/react'
import CIcon from '@coreui/icons-react'
import { cilLockLocked, cilUser } from '@coreui/icons'
import { applyAppTheme } from '../../../themePreference'
import ClinicLogo from '../../../components/ClinicLogo'
import { getSavedLogin, getSavedPassword, saveLoginPreference } from '../../../savedLogin'


const Login = () => {
  const [username, setUsername] = useState(() => getSavedLogin().username || '');
  const passwordInput = useRef(null);
  const [savePassword, setSavePassword] = useState(() => Boolean(getSavedLogin().savePassword));
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const navigate = useNavigate();
  const BASE_URL = config.API_URL;
  const req_url = `${BASE_URL}/Login/Login`

  useEffect(() => {
    if (!savePassword) return
    let active = true
    let filledPassword
    const input = passwordInput.current
    void getSavedPassword(username).then((savedPassword) => {
      if (active && input && !input.value && savedPassword) {
        input.value = savedPassword
        filledPassword = savedPassword
      }
    })
    return () => {
      active = false
      if (filledPassword && input?.value === filledPassword) input.value = ''
    }
  }, [username, savePassword])

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    const formData = new FormData(e.currentTarget);
    const submittedUsername = formData.get('username');
    const password = formData.get('password');
    setError("");
    setIsSubmitting(true);
    try {
      const response = await fetch(req_url, {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          UserName: submittedUsername,
          Password: password
        })
      });

      const responseBody = await response.text();
      let data = {};

      if (responseBody) {
        try {
          data = JSON.parse(responseBody);
        } catch {
          data = { detail: responseBody };
        }
      }

      if (!response.ok) {
        if (data.code === "DATABASE_CONNECTION_FAILED") {
          setError(data.errorMsg || "Database connection failed. Please try again later.");
        } else {
          const apiError = data.errorMsg || data.detail || data.message || data.title;
          setError(apiError || `Login request failed (HTTP ${response.status}).`);
        }
        return;
      }

      else if (data.errorMsg) {
        setError(data.errorMsg);
        return;
      }

      else {        
        setError("");
        localStorage.setItem("accessToken", data.accessToken);
        localStorage.setItem("refreshToken", data.refreshToken.token);
        localStorage.setItem("refreshTokenExpiry", data.refreshToken.expiryDate);
        applyAppTheme(data.appTheme ?? data.AppTheme ?? 0);
        await saveLoginPreference(submittedUsername, password, savePassword);
        window.dispatchEvent(new Event("authChanged"));
        toast.success("Welcome back!")
        navigate("/dashboard");
        //window.location.replace('/');
      }
    }
    catch (error) {
      setError(error instanceof TypeError
        ? "Unable to reach the login server. Check your connection and try again."
        : error.message || "Unable to sign in.");
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <main className="clinic-login">
      <section className="clinic-login__glass-card">
        <h1 className="clinic-login__clinic-name">
          <ClinicLogo className="clinic-login__emblem" />
        </h1>
        <div className="clinic-login__pulse-divider" aria-hidden="true"><span>⌁</span></div>
        <h2 className="clinic-login__welcome-title">Welcome back</h2>

        {error && <CAlert color="danger" className="clinic-login__alert">{error}</CAlert>}

        <CForm onSubmit={handleSubmit} autoComplete="on">
          <label className="visually-hidden" htmlFor="login-username">Username</label>
          <CInputGroup className="clinic-login__input-group">
            <CInputGroupText><CIcon icon={cilUser} /></CInputGroupText>
            <CFormInput id="login-username" name="username" placeholder="Username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </CInputGroup>

          <label className="visually-hidden" htmlFor="login-password">Password</label>
          <CInputGroup className="clinic-login__input-group clinic-login__input-group--last">
            <CInputGroupText><CIcon icon={cilLockLocked} /></CInputGroupText>
            <CFormInput ref={passwordInput} id="login-password" name="password" type={showPassword ? 'text' : 'password'} placeholder="Password" autoComplete="current-password" required />
            <CButton type="button" className="clinic-login__password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
                {showPassword && <path d="m3 3 18 18" />}
              </svg>
            </CButton>
          </CInputGroup>

          <CFormCheck id="save-password" className="clinic-login__save-password" label="Save password" checked={savePassword} onChange={event => {
            const checked = event.target.checked;
            setSavePassword(checked);
            if (!checked) void saveLoginPreference('', '', false);
          }} />
          <small className="clinic-login__password-help">Save securely with your browser’s password manager on this device.</small>

          <CButton className="clinic-login__submit" type="submit" disabled={isSubmitting}>
            {isSubmitting ? <><CSpinner size="sm" /> Signing in...</> : 'Sign in'}
          </CButton>
        </CForm>
      </section>
    </main>
  )
}

export default Login
