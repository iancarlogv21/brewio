import { headers } from 'next/headers'
import QRCode from 'qrcode'
import { demoPin, isStaff } from '../../../lib/auth'
import PinLogin from '../../../components/pos/PinLogin'
import PrintButton from '../../../components/pos/PrintButton'

export const metadata = { title: 'Brewio — Order QR' }

export default async function QRPoster() {
  if (!(await isStaff())) return <PinLogin demoPin={demoPin()} />
  const h = await headers()
  const host = process.env.PUBLIC_URL?.replace(/\/$/, '') ?? `${h.get('x-forwarded-proto') ?? 'http'}://${h.get('host')}`
  const url = `${host}/menu`
  const svg = await QRCode.toString(url, { type: 'svg', margin: 0, color: { dark: '#1f1410', light: '#00000000' }, errorCorrectionLevel: 'M' })

  return (
    <main className="min-h-dvh bg-oat p-4 print:bg-white print:p-0">
      <div className="no-print mx-auto mb-4 flex max-w-md items-center justify-between">
        <a href="/pos" className="text-sm font-semibold text-roast">← Back to POS</a>
        <PrintButton />
      </div>
      <div className="mx-auto max-w-md overflow-hidden rounded-[32px] bg-espresso text-center text-white shadow-lift print:rounded-none print:shadow-none">
        <div className="grain px-8 pb-6 pt-10">
          <p className="font-display text-4xl font-semibold">Brewio</p>
          <p className="mt-6 font-display text-3xl font-semibold leading-tight">
            Skip the line.
            <br />
            <span className="italic text-honey">Order from your phone.</span>
          </p>
        </div>
        <div className="mx-8 rounded-3xl bg-foam p-6">
          <div className="mx-auto aspect-square w-full max-w-[260px]" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <ol className="space-y-2 px-8 py-8 text-left text-sm text-white/80">
          <li><b className="text-honey">1.</b> Scan with your camera</li>
          <li><b className="text-honey">2.</b> Pick your drink & customize it</li>
          <li><b className="text-honey">3.</b> We’ll call your number — pay at pickup</li>
        </ol>
        <p className="break-all px-8 pb-8 text-xs text-white/40">{url}</p>
      </div>
      <p className="no-print mx-auto mt-4 max-w-md text-center text-xs text-mocha">
        Customers must be able to reach this address. On shop Wi-Fi, open the POS from the computer’s network IP (e.g. 192.168.1.5:3000) before printing, or set PUBLIC_URL once deployed.
      </p>
    </main>
  )
}
