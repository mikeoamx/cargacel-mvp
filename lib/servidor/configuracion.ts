import { randomBytes } from 'crypto'

export const modoDemo = () => process.env.DEMO_MODE === 'true'
export const tangemActivo = () => process.env.TANGEM_DEMO === 'true'
export const segundosParaQr = () => (modoDemo() ? 10 : 45)
export const walletConnectProjectId = () => process.env.WALLETCONNECT_PROJECT_ID ?? ''

const g = globalThis as typeof globalThis & { __cargakeySecreto?: string }

/** Secreto del webhook. En desarrollo se genera uno por arranque si no está configurado. */
export function secretoWebhook(): string {
    if (process.env.CODI_WEBHOOK_SECRET) return process.env.CODI_WEBHOOK_SECRET
    if (process.env.NODE_ENV === 'production') throw new Error('CODI_WEBHOOK_SECRET no está configurado')
    return (g.__cargakeySecreto ??= randomBytes(32).toString('hex'))
}
