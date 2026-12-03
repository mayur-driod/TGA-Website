import { CustomQrGenerator } from "@/components/admin/CustomQrGenerator"

export default function QrGeneratorPage() {
  return (
    <section className="mx-auto w-full max-w-3xl space-y-5">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">QR code generator</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Create a branded QR code for any web link, including external signup forms.
        </p>
      </div>
      <CustomQrGenerator />
    </section>
  )
}
