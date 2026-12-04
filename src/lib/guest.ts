/*
 * Guest mode: the visitor tried the museum without a profile, so nothing is kept.
 * While it is on, the museum store does not write to localStorage and no progress is sent to the server.
 */
const KEY = 'musee-futurs-oublies'
let guest = false

export const isGuestMode = (): boolean => guest

export function setGuestMode(on: boolean): void {
  guest = on
  if (on) {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* storage unavailable: nothing to clear */
    }
  }
}

/** localStorage that silently refuses to write while in guest mode. */
export const museumStorage = (): Storage => ({
  get length() {
    return localStorage.length
  },
  clear: () => localStorage.clear(),
  key: (i) => localStorage.key(i),
  getItem: (k) => (guest ? null : localStorage.getItem(k)),
  setItem: (k, v) => {
    if (!guest) localStorage.setItem(k, v)
  },
  removeItem: (k) => localStorage.removeItem(k),
})
