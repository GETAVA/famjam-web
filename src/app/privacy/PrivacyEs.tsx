import { CONTACT_EMAIL, LegalPage } from "@/components/LegalPage";

/** Política de privacidad en español (traducción de la versión en inglés). */
export function PrivacyEs() {
  return (
    <LegalPage
      title="Política de privacidad"
      intro={
        <>
          <b>En pocas palabras:</b> FamJam es un espacio privado para tu familia. Lo que compartes solo lo ven los familiares
          que invitas. No vendemos tu información, no mostramos anuncios y no miramos las fotos, publicaciones ni mensajes de
          tu familia. Para mejorar FamJam contamos cómo se usa la app (por ejemplo, &ldquo;se compartió una foto en la
          noche&rdquo;), pero nunca lo que contenía.
        </>
      }
    >
      <section>
        <h2>Qué información recopilamos</h2>
        <ul>
          <li><b>Tu cuenta:</b> tu correo electrónico, para que puedas iniciar sesión.</li>
          <li>
            <b>Tu perfil familiar:</b> el nombre, la relación, la foto o el ícono que elijas. Tu familia puede verlos.
          </li>
          <li>
            <b>Unas preguntas sobre ti:</b> tu rango de edad, tu lugar en la familia, tu género (puedes elegir &ldquo;Prefiero
            no decir&rdquo;) y cómo supiste de FamJam. Esto nunca se muestra a tu familia.
          </li>
          <li>
            <b>Lo que comparte tu familia:</b> publicaciones, fotos, videos, comentarios, &ldquo;me encanta&rdquo;, mensajes
            del chat y los perfiles de niños que agregue un papá o una mamá.
          </li>
          <li>
            <b>Cómo se usa la app:</b> qué pantallas se abren, qué tipo de acción ocurrió (como una publicación o un mensaje),
            cuándo, cuánto duran las visitas, el tipo de dispositivo y si FamJam se abrió desde la pantalla de inicio.
          </li>
          <li>
            <b>Ubicación aproximada:</b> tu país, estado y ciudad, calculados a partir de tu conexión a internet, y tu zona
            horaria. Nunca usamos GPS ni pedimos tu dirección.
          </li>
          <li>
            <b>Notificaciones:</b> si las activas, el navegador de tu teléfono nos da una dirección para enviarlas y
            guardamos tus preferencias. Las notificaciones muestran quién hizo algo y un adelanto corto, como &ldquo;Rosa:
            ¡Nos vemos el domingo!&rdquo;. Puedes cambiarlas o desactivarlas cuando quieras en la pestaña Familia.
          </li>
          <li>
            <b>De dónde llegaste:</b> si llegaste por un enlace de FamJam en redes sociales (como TikTok o Facebook), guardamos
            esa etiqueta en tu cuenta para saber qué publicaciones traen familias nuevas.
          </li>
          <li>
            <b>Cookies:</b> solo las necesarias para mantener tu sesión iniciada, recordar qué familia estás viendo, tu idioma
            y de qué enlace llegaste. Sin cookies de publicidad ni de rastreo.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cómo la usamos</h2>
        <ul>
          <li>
            Para que FamJam funcione: mostrar las publicaciones y el chat de tu familia, enviar los correos para iniciar
            sesión y mantener tu cuenta segura.
          </li>
          <li>Para entender y mejorar FamJam con totales y tendencias; por ejemplo, cuántas familias publican cada semana.</li>
          <li>
            Para compartir números generales con socios e inversionistas, como &ldquo;el 60% de las familias incluye a un
            abuelo o abuela&rdquo;. Estos totales nunca te identifican a ti ni a tu familia.
          </li>
          <li>Para mantener FamJam seguro y cumplir con la ley.</li>
        </ul>
      </section>

      <section>
        <h2>Lo que nunca hacemos</h2>
        <ul>
          <li>Nunca vendemos tu información personal.</li>
          <li>Nunca mostramos anuncios ni compartimos tu información para publicidad.</li>
          <li>Nunca hacemos públicas las fotos, publicaciones ni mensajes de tu familia.</li>
          <li>No usamos las fotos, publicaciones ni mensajes de tu familia para entrenar inteligencia artificial.</li>
        </ul>
      </section>

      <section>
        <h2>Quién puede ver qué</h2>
        <ul>
          <li>
            <b>Tu familia:</b> todo lo que se comparte en una familia lo pueden ver los miembros de esa familia, y nadie más. Si
            estás en dos familias, cada una solo ve lo que se comparte en ella.
          </li>
          <li>
            <b>Nuestro equipo:</b> no revisamos el contenido de las familias. Solo podríamos verlo si nos pides ayuda, para
            investigar un reporte de abuso o cuando la ley lo exija.
          </li>
          <li>
            <b>Las empresas que nos ayudan a operar FamJam:</b> Supabase (base de datos y almacenamiento seguro de fotos),
            Vercel (alojamiento del sitio web) y Resend (correos para iniciar sesión). Solo procesan la información para
            darnos su servicio.
          </li>
          <li><b>Cuando la ley lo exige:</b> podríamos compartir información si una solicitud legal válida lo requiere.</li>
        </ul>
      </section>

      <section>
        <h2>Niños</h2>
        <p>
          Las cuentas de FamJam son para adultos de 18 años o más. Los papás pueden agregar perfiles para sus hijos (un nombre,
          una etiqueta opcional y una foto o un ícono) que solo esa familia puede ver. Los niños no tienen su propia cuenta y
          FamJam no está dirigido a menores de 13 años. Un papá o una mamá puede editar o quitar el perfil de su hijo en
          cualquier momento. Si nos enteramos de que un menor de 13 años creó una cuenta, la borraremos.
        </p>
      </section>

      <section>
        <h2>Cómo protegemos tu información</h2>
        <p>
          La información viaja cifrada hacia y desde FamJam. Las reglas de privacidad de nuestra base de datos aseguran que cada
          familia solo pueda ver sus propias publicaciones, fotos y chat. Ningún sistema es perfectamente seguro, así que te
          recomendamos guardar también tus propias copias de las fotos más importantes.
        </p>
      </section>

      <section>
        <h2>Tus opciones</h2>
        <ul>
          <li>Puedes cambiar tu nombre, foto e ícono, y borrar tus propias publicaciones, cuando quieras.</li>
          <li>Puedes salirte de una familia desde la pestaña Familia.</li>
          <li>Puedes borrar tu cuenta tú mismo desde la pestaña Familia (&ldquo;Borrar mi cuenta&rdquo;).</li>
          <li>
            Para ver una copia de tu información, corregirla o borrar tu cuenta, escríbenos a{" "}
            <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. Te responderemos en un máximo de 30 días. La información
            borrada se elimina de las copias de seguridad según su calendario normal.
          </li>
          <li>
            Según dónde vivas (por ejemplo, California), podrías tener derechos de privacidad adicionales. Los respetamos para
            todos, vivas donde vivas.
          </li>
        </ul>
      </section>

      <section>
        <h2>Cuánto tiempo guardamos la información</h2>
        <p>
          Guardamos tu información mientras tu cuenta esté abierta. Cuando borras tu cuenta, borramos tu perfil y lo que
          compartiste, salvo lo que debamos conservar para cumplir con la ley o resolver una disputa. Podemos conservar totales
          de uso que no identifican a nadie.
        </p>
      </section>

      <section>
        <h2>Cambios y contacto</h2>
        <p>
          Si hacemos cambios importantes a esta política, te avisaremos en la app antes de que entren en vigor. ¿Preguntas?
          Escríbenos a <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
        </p>
      </section>
    </LegalPage>
  );
}
