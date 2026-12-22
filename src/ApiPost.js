import { authenticatedRequest } from './authenticatedRequest'
import { apiValidationMessage } from './formValidation'
export async function PostData(Controller, Action, requestData) {

    const response = await authenticatedRequest(`${Controller}/${Action}`, { method: 'POST', body: JSON.stringify(requestData) })

    if (!response.ok) {
        let message = `Request failed (${response.status}).`;
        let validationErrors;
        try {
            const errorData = await response.json();
            validationErrors = errorData.errors;
            message = apiValidationMessage(errorData, message);
        } catch {
            // Use the status-based fallback when the API response is not JSON.
        }
        throw Object.assign(new Error(message), { validationErrors });
    }

    const data = await response.json();
    window.dispatchEvent(new Event('clinicDataChanged'));
    return data;

};




