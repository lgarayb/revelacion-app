import { getPaquetes } from '@/lib/db'; // Tu función de MongoDB
import LandingClient from '@/components/client/LandingClient';
import Navbar from '@/components/Navbar'; // Asumiendo que tienes estos
import Footer from '@/components/Footer';

// ⚡ MAGIA ISR: Revalida la base de datos cada 60 segundos
export const revalidate = 60;

export default async function HomePage() {
  // 1. Llamada a base de datos en el servidor (Cero errores de async)
  const todosLosPaquetes = await getPaquetes() || [];
  
  // 2. Schema SEO (Se queda en el servidor para que Google lo lea perfecto)
  const businessSchema = {
    "@context": "https://schema.org",
    "@type": "EntertainmentBusiness",
    "name": "Revelación de Género CDMX",
    "image": "https://res.cloudinary.com/tu-nube/image/upload/v1/hero-revelacion",
    "description": "Expertos en montajes de pirotecnia fría, polvo holi y humo de colores para fiestas de revelación de sexo a domicilio en CDMX.",
    "url": "https://www.revelacion-app.vercel.app",
    "telephone": "+525500000000",
    "priceRange": "$$$",
    "address": {
      "@type": "PostalAddress",
      "addressLocality": "Ciudad de México",
      "addressRegion": "CDMX",
      "addressCountry": "MX"
    }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessSchema) }} />
      <Navbar />
      {/* 3. Inyectamos la data al mega-componente animado */}
      <LandingClient paquetes={JSON.parse(JSON.stringify(todosLosPaquetes))} />
      <Footer />
    </>
  );
}