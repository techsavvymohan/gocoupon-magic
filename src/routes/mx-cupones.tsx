import { createFileRoute } from "@tanstack/react-router";
import { MarketDealsHub } from "@/components/site/MarketDealsHub";
import { createSeoHead } from "@/lib/seo";

const faqs = [
  {
    q: "¿Qué tiendas de México tienen ofertas en GoCoupon?",
    a: "Incluimos enlaces verificados para SharkNinja México, Lenovo, AliExpress y software internacional compatible con pagos en MXN.",
  },
  {
    q: "¿Cómo aplico un cupón o descuento en México?",
    a: "Haz clic en el botón de la oferta para abrir la tienda oficial con el enlace de seguimiento activo y copia el código si se muestra uno.",
  },
];

export const Route = createFileRoute("/mx-cupones")({
  head: () =>
    createSeoHead({
      title: "Cupones México y Códigos de Descuento (2026) | GoCoupon",
      description:
        "Encuentra cupones activos en México, ofertas de SharkNinja MX, tecnología y descuentos verificados con envío y pago en MXN.",
      path: "/mx-cupones",
      keywords: "cupones mexico, sharkninja mexico cupones, codigos de descuento mexico 2026",
    }),
  component: MxCuponesPage,
});

function MxCuponesPage() {
  return (
    <MarketDealsHub
      storeName="Cupones México"
      routePath="/mx-cupones"
      category="México"
      eyebrow="México Ofertas"
      title="Cupones México y Descuentos Verificados (2026)"
      description="Descubre descuentos vigentes en México incluyendo SharkNinja MX, Lenovo, AliExpress y herramientas digitales en MXN."
      bullets={[
        "Ofertas compatibles con envíos y facturación en México (MXN)",
        "Enlaces oficiales verificados para SharkNinja México y socios globales",
        "Promociones activas sin códigos vencidos",
      ]}
      countryFilter="MX"
      fallbackStoreUrl="https://gocoupon.io/sharkninja-mx-coupons"
      savingHacks={[
        { title: "Verifica envío en México", description: "Todas las ofertas mostradas aquí son compatibles con compras y envíos en México." },
        { title: "Ofertas automáticas", description: "Muchas promociones se activan directamente al entrar por el enlace oficial." },
      ]}
      storePolicies={[
        { label: "Región", value: "México (MXN)", description: "Compatible con tarjetas mexicanas, PayPal y MSI" },
        { label: "Devoluciones", value: "15–30 Días", description: "Según políticas de cada tienda oficial en México" },
      ]}
      faqs={faqs}
    />
  );
}
