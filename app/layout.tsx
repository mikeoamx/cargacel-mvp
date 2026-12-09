import type { Metadata } from 'next'
import { Inter, Space_Grotesk } from 'next/font/google'
import './globals.css'

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
})

const spaceGrotesk = Space_Grotesk({
    subsets: ['latin'],
    variable: '--font-space-grotesk',
})

export const metadata: Metadata = {
    title: 'CargaCel MVP',
    description: 'Cobra gasolina con número de celular',
}

export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {
    return (
        <html lang="es-MX">
            <body className={`${inter.variable} ${spaceGrotesk.variable} font-sans antialiased`}>
                {children}
            </body>
        </html>
    )
}
