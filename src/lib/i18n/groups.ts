// Wording for friend groups: replaces "family" text when the current space is a friend group.
import type { Dict } from "./en";

type DeepPartial<T> = { [K in keyof T]?: T[K] extends (...a: never[]) => unknown ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K] };

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export const GROUP_EN: DeepPartial<Dict> = {
  errors: {
    familyFull: "This group is full on the free plan. Ask the group admin to make room.",
    familyLimit: "Free accounts can be part of 2 friend groups. Become an Unlimited member to join more.",
  },
  nav: { family: "Group" },
  titles: { family: "Group" },
  home: {
    members: (n: number) => plural(n, "member", "members"),
    switchFamily: "Switch group",
    addPhotoSub: "So everyone can spot you at a glance.",
    sharePrompt: "Share with the group…",
    emptyBody: "Share the first photo, then invite your friends to see it.",
  },
  composer: { share: "Share with the group" },
  chat: { title: "Group chat", label: "Message the group", empty: "No messages yet. Say hi to the group!" },
  memories: {
    sub: "Your group's jar of moments",
    counts: (photos: number, videos: number, people: number) =>
      `${plural(photos, "photo", "photos")}${videos ? ` and ${plural(videos, "video", "videos")}` : ""} from ${plural(people, "friend", "friends")}`,
    emptyBody:
      "Every photo and video your group shares lands here, sorted by month. Each month gets its own collage you can share, and past years come back as “On this day” memories.",
  },
  games: {
    title: "Group games",
    moreSoonBody: "Group trivia (questions about each other) and a daily word puzzle with a group scoreboard.",
  },
  family: {
    ready: "Your group is ready! Now invite your friends.",
    members: "Members",
    familyAdmin: "group admin",
    inviteTitle: "Invite friends by text",
    inviteMessage: (sender: string, family: string, link: string) =>
      `${sender} invited you to ${family} on FamJam, our private group for photos and chat. Tap to join: ${link}`,
  },
  notif: { joined: (name: string) => `${name} joined the group 🎉 Say hi in the chat!` },
  leave: {
    body: "You'll stop seeing this group's posts, photos and chat. You can come back later if someone sends you a new invite link.",
    keepBody: "Your posts, photos and messages stay, so the group doesn't lose those memories. They'll still show your name.",
    adminTitle: "You're the group admin",
    lastAdultTitle: "You're the last one here",
    lastAdultBody:
      "If you leave, nobody will be able to see this group. You can delete the whole group instead. This removes every post, photo and message for good.",
  },
  join: {
    intro: "A private space for your group's photos, videos and chat. Only members can see it.",
    nameLabel: "Your name, the way your friends say it",
    namePh: "Jess",
  },
};

export const GROUP_ES: DeepPartial<Dict> = {
  errors: {
    familyFull: "Este grupo está lleno en el plan gratis. Pídele al administrador del grupo que haga espacio.",
    familyLimit: "Las cuentas gratis pueden estar en 2 grupos de amigos. Hazte miembro Ilimitado para unirte a más.",
  },
  nav: { family: "Grupo" },
  titles: { family: "Grupo" },
  home: {
    members: (n: number) => plural(n, "miembro", "miembros"),
    switchFamily: "Cambiar de grupo",
    addPhotoSub: "Para que todos te reconozcan rápido.",
    sharePrompt: "Comparte con el grupo…",
    emptyBody: "Comparte la primera foto y luego invita a tus amigos a verla.",
  },
  composer: { share: "Compartir con el grupo" },
  chat: { title: "Chat del grupo", label: "Escríbele al grupo", empty: "Todavía no hay mensajes. ¡Saluda al grupo!" },
  memories: {
    sub: "El frasco de momentos de tu grupo",
    counts: (photos: number, videos: number, people: number) =>
      `${plural(photos, "foto", "fotos")}${videos ? ` y ${plural(videos, "video", "videos")}` : ""} de ${plural(people, "amigo", "amigos")}`,
    emptyBody:
      "Cada foto y video que comparta tu grupo llega aquí, ordenado por mes. Cada mes tiene su propio collage para compartir, y los años pasados regresan como recuerdos de “Un día como hoy”.",
  },
  games: {
    title: "Juegos del grupo",
    moreSoonBody: "Trivia del grupo (preguntas sobre ustedes) y un juego diario de palabras con marcador del grupo.",
  },
  family: {
    ready: "¡Tu grupo está listo! Ahora invita a tus amigos.",
    members: "Miembros",
    familyAdmin: "administrador del grupo",
    inviteTitle: "Invita a tus amigos por mensaje",
    inviteMessage: (sender: string, family: string, link: string) =>
      `${sender} te invitó a ${family} en FamJam, nuestro grupo privado para fotos y chat. Toca para unirte: ${link}`,
  },
  notif: { joined: (name: string) => `${name} se unió al grupo 🎉 ¡Salúdalo en el chat!` },
  leave: {
    body: "Ya no verás las publicaciones, fotos ni el chat de este grupo. Puedes regresar después si alguien te manda un nuevo enlace de invitación.",
    keepBody: "Tus publicaciones, fotos y mensajes se quedan para que el grupo no pierda esos recuerdos. Seguirán mostrando tu nombre.",
    adminTitle: "Eres el administrador del grupo",
    lastAdultTitle: "Eres el último aquí",
    lastAdultBody:
      "Si sales, nadie podrá ver este grupo. En lugar de eso puedes borrar todo el grupo. Esto elimina para siempre todas las publicaciones, fotos y mensajes.",
  },
  join: {
    intro: "Un espacio privado para las fotos, videos y el chat de tu grupo. Solo los miembros pueden verlo.",
    nameLabel: "Tu nombre, como te dicen tus amigos",
    namePh: "Ana",
  },
};
