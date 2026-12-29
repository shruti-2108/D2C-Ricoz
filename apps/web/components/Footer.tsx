// Statutory fields render only when configured (G-05, G-08). Nothing is invented.
export default function Footer() {
  const fssai = process.env.NEXT_PUBLIC_FSSAI_LICENSE;
  const address = process.env.NEXT_PUBLIC_REGISTERED_ADDRESS;
  const email = process.env.NEXT_PUBLIC_SUPPORT_EMAIL;
  return (
    <footer className="bg-forest text-paper">
      <div className="mx-auto max-w-6xl px-5 py-12 text-sm">
        <p className="font-serif text-2xl">RICOZ</p>
        <div className="mt-4 space-y-1 text-paper/75">
          {fssai && <p>FSSAI License No. {fssai}</p>}
          {address && <p>{address}</p>}
          {email && <p>{email}</p>}
          <p className="pt-3 text-xs">Dietary supplement. Not for medicinal use. Keep out of reach of children.</p>
        </div>
      </div>
    </footer>
  );
}
