/** WhatsApp que recebe a lista de espera (DDI 55 + DDD 92). */
export const WHATSAPP_NUMERO = "5592981711993";

const MENSAGEM = "Oi! Quero entrar na lista de espera do Nico.";

export const LINK_LISTA_DE_ESPERA = `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(MENSAGEM)}`;
