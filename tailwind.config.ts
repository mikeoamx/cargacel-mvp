import type { Config } from 'tailwindcss'

const config: Config = {
    content: ['./app/**/*.{js,ts,jsx,tsx,mdx}'],
    theme: {
        extend: {
            colors: {
                cobalto: { DEFAULT: '#1240e0', oscuro: '#0c2fae' },
                tinta: '#0b0d12',
                gris: '#4a5266',
                linea: '#dfe3ee',
                zona: '#eef2ff',
                ok: { DEFAULT: '#0f7a3a', suave: '#e7f6ec' },
                mal: { DEFAULT: '#b42318', suave: '#fdecea' },
                espera: { DEFAULT: '#8a5300', suave: '#fff6e5' },
            },
            fontFamily: {
                sans: ['var(--font-inter)', 'system-ui', 'sans-serif'],
                display: ['var(--font-space-grotesk)', 'system-ui', 'sans-serif'],
            },
        },
    },
    plugins: [],
}
export default config
