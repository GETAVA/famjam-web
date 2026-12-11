import Link from "next/link";
import { CONTACT_EMAIL, LegalPage } from "@/components/LegalPage";

/** Términos de uso en español (traducción de la versión en inglés). */
export function TermsEs() {
  return (
    <LegalPage
      title="Términos de uso"
      intro={
        <>
          <b>En pocas palabras:</b> FamJam es para compartir en familia. Lo que publicas es tuyo. Sé amable, invita solo a
          personas que conoces y no compartas nada ilegal. FamJam es nuevo y sigue cambiando, así que guarda tus propias copias
          de las fotos más importantes.
        </>
      }
    >
      <section>
        <h2>1. Cómo usar FamJam</h2>
        <p>
          Al crear una cuenta o usar FamJam, aceptas estos términos y nuestra{" "}
          <Link href="/privacy">Política de privacidad</Link>. Debes tener 18 años o más para tener una cuenta, usar tu
          correo electrónico real y no compartir tu cuenta con nadie.
        </p>
      </section>

      <section>
        <h2>2. Familias</h2>
        <ul>
          <li>
            Quien crea una familia es su administrador. Los administradores pueden invitar personas, crear un nuevo enlace de
            invitación y quitar miembros.
          </li>
          <li>
            Invita solo a personas que conoces. Cualquiera que tenga el enlace de invitación de tu familia puede pedir unirse,
            así que compártelo en privado.
          </li>
          <li>Todo lo que se comparte en una familia lo pueden ver todos los miembros de esa familia.</li>
          <li>
            Las cuentas gratis pueden estar en hasta 2 familias y 2 grupos de amigos. Las familias y los grupos gratis pueden
            tener hasta 15 miembros (contando los perfiles de niños en las familias).
          </li>
          <li>
            Los grupos de amigos funcionan igual que las familias. Los títulos divertidos que se ponen entre sí (como
            &ldquo;Siempre llega tarde&rdquo;) son para pasarla bien; cualquiera puede cambiar su propio título.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Tu contenido</h2>
        <p>
          Las fotos, videos, publicaciones y mensajes que compartes son tuyos. Le das permiso a FamJam para guardarlos y
          mostrarlos a los miembros de la familia con la que los compartiste, solo para que la app funcione. Eres responsable
          de lo que compartes, incluido asegurarte de tener permiso para compartir fotos de otras personas. Los papás son
          responsables de los perfiles de niños que agregan.
        </p>
      </section>

      <section>
        <h2>4. Reglas</h2>
        <p>No uses FamJam para:</p>
        <ul>
          <li>
            compartir algo ilegal, o algo que sexualice o ponga en peligro a un niño (lo reportamos a las autoridades);
          </li>
          <li>acosar, amenazar o molestar a alguien;</li>
          <li>hacerte pasar por otra persona;</li>
          <li>enviar spam o intentar entrar a cuentas, familias o a nuestros sistemas.</li>
        </ul>
        <p className="mt-2">Podemos quitar contenido o suspender cuentas que no cumplan estas reglas.</p>
      </section>

      <section>
        <h2>5. Una app nueva</h2>
        <p>
          FamJam está en una etapa piloto. Las funciones pueden cambiar, aparecer o desaparecer a medida que aprendemos lo que
          necesitan las familias. FamJam es gratis durante el piloto. Si agregamos planes de pago, mostraremos el precio
          claramente y tú decidirás si quieres pagar; nunca te cobraremos sin que lo aceptes primero.
        </p>
      </section>

      <section>
        <h2>6. Cerrar tu cuenta</h2>
        <p>
          Puedes dejar de usar FamJam cuando quieras y pedirnos que borremos tu cuenta escribiendo a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Podemos suspender o cerrar cuentas que no cumplan estos
          términos.
        </p>
      </section>

      <section>
        <h2>7. La letra pequeña</h2>
        <p>
          FamJam se ofrece &ldquo;tal como está&rdquo;. Trabajamos duro para que funcione y para cuidar tus recuerdos, pero no
          podemos prometer que siempre estará disponible o sin errores, así que guarda tus propias copias de las fotos y videos
          importantes. En la medida que la ley lo permita, FamJam no es responsable de pérdidas indirectas o inesperadas, y
          nuestra responsabilidad total contigo se limita a la cantidad mayor entre $100 o lo que nos hayas pagado en los
          últimos 12 meses. Estos términos se rigen por las leyes del Estado de Texas.
        </p>
      </section>

      <section>
        <h2>8. Cambios y contacto</h2>
        <p>
          Si cambiamos estos términos de forma importante, te avisaremos en la app antes de que el cambio entre en vigor.
          ¿Preguntas? Escríbenos a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
