// The password the person just chose (or typed) is needed for ONE more request: confirming the emailed
// code (the server asks for it so a code alone can never finish somebody else's signup).
// It is kept only in memory: not in localStorage, not in the browser history, not in Redux.
// A page refresh forgets it, and the verification page then simply asks for the password again.
let pendingPassword = ''

export const setPendingPassword = (password) => { pendingPassword = password }
export const getPendingPassword = () => pendingPassword
export const clearPendingPassword = () => { pendingPassword = '' }
