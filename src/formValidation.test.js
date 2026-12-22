import { installNativeFormFeedback } from './formValidation'

test('native validation names and marks the invalid control until it is corrected', () => {
  const form = document.createElement('form')
  form.innerHTML = '<label for="validation-email">Email</label><input id="validation-email" type="email" required>'
  document.body.appendChild(form)
  const input = form.elements[0]
  const dispose = installNativeFormFeedback()
  try {
    expect(form.checkValidity()).toBe(false)
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe('Email is required.')
    input.value = 'clinic@example.com'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(form.querySelector('.field-validation-message')).toBeNull()
  } finally {
    dispose()
    form.remove()
  }
})
