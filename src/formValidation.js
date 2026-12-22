export function apiValidationMessage(payload, fallback) {
  return payload?.detail || payload?.message || (payload?.errors
    ? 'Check the form values and try again.'
    : payload?.title || fallback)
}

export function fieldValidationMessage(input, label) {
  if (input.validity.valueMissing) return input.tagName === 'SELECT' ? `Select ${label}.` : `${label} is required.`
  if (input.validity.typeMismatch && input.type === 'email') return `Enter a valid email address for ${label}.`
  if (input.validity.badInput && input.type === 'number') return `Enter a number for ${label}.`
  return `${label}: ${input.validationMessage}`
}

export function installNativeFormFeedback() {
  const feedback = new WeakMap()
  let nextId = 0
  const clear = (input) => {
    const entry = feedback.get(input)
    if (!entry) return
    entry.message.remove()
    for (const [name, value] of entry.attributes) {
      if (value === null) input.removeAttribute(name)
      else input.setAttribute(name, value)
    }
    feedback.delete(input)
  }
  const show = ({ target: input }) => {
    if (!input.form) return
    clear(input)
    const label = input.getAttribute('aria-label') || input.labels?.[0]?.textContent.trim()
      || input.placeholder || 'This field'
    const message = document.createElement('div')
    message.id = `native-field-error-${++nextId}`
    message.className = 'field-validation-message'
    message.setAttribute('role', 'alert')
    message.textContent = fieldValidationMessage(input, label)
    const container = input.closest('.modern-date-field, .input-group, .form-floating, .form-check') || input
    container.after(message)
    const attributes = ['aria-invalid', 'aria-describedby', 'data-native-invalid']
      .map((name) => [name, input.getAttribute(name)])
    feedback.set(input, { message, attributes })
    input.setAttribute('aria-invalid', 'true')
    input.setAttribute('data-native-invalid', '')
    input.setAttribute('aria-describedby', [input.getAttribute('aria-describedby'), message.id].filter(Boolean).join(' '))
  }
  const onChange = ({ target }) => clear(target)
  document.addEventListener('invalid', show, true)
  document.addEventListener('input', onChange, true)
  document.addEventListener('change', onChange, true)
  return () => {
    document.removeEventListener('invalid', show, true)
    document.removeEventListener('input', onChange, true)
    document.removeEventListener('change', onChange, true)
    document.querySelectorAll('[data-native-invalid]').forEach(clear)
  }
}
