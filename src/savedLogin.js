const key = 'clinic.savedLogin'

function openCredentialCache() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('clinic.credentials', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('login')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function credentialCache(mode, operation) {
  const db = await openCredentialCache()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction('login', mode)
      const request = operation(transaction.objectStore('login'))
      transaction.oncomplete = () => resolve(request.result)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

export function getSavedLogin() {
  try { return JSON.parse(localStorage.getItem(key)) || { username: '', savePassword: false } }
  catch { return { username: '', savePassword: false } }
}

export async function getSavedPassword(username) {
  const savedLogin = getSavedLogin()
  if (!username || !savedLogin.savePassword || savedLogin.username !== username) return ''

  try {
    const entry = await credentialCache('readonly', store => store.get(key))
    if (entry?.username === username) {
      const plaintext = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: entry.iv }, entry.encryptionKey, entry.ciphertext,
      )
      return new TextDecoder().decode(plaintext)
    }
  } catch { /* Browser credential autofill is still available. */ }

  try {
    const credential = await navigator.credentials?.get?.({ password: true, mediation: 'silent' })
    return credential?.type === 'password' && credential.id === username ? credential.password : ''
  } catch {
    return ''
  }
}

export async function saveLoginPreference(username, password, enabled) {
  if (!enabled) {
    localStorage.removeItem(key)
    try { await credentialCache('readwrite', store => store.delete(key)) } catch { /* Cache unavailable. */ }
    // This prevents automatic credential selection; passwords already saved by
    // the browser can only be removed through its password manager.
    try { await navigator.credentials?.preventSilentAccess?.() } catch { /* Optional browser API. */ }
    return
  }
  localStorage.setItem(key, JSON.stringify({ username, savePassword: true }))
  try {
    const encryptionKey = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv }, encryptionKey, new TextEncoder().encode(password),
    )
    const preference = getSavedLogin()
    if (preference.savePassword && preference.username === username) {
      await credentialCache('readwrite', store => store.put({ username, encryptionKey, iv, ciphertext }, key))
    }
    return
  } catch { /* Fall back to the browser's password manager. */ }

  if (window.PasswordCredential && navigator.credentials?.store) {
    try {
      await navigator.credentials.store(new window.PasswordCredential({ id: username, password, name: username }))
    } catch { /* Browser autofill/save controls remain available if saving is declined. */ }
  }
}
