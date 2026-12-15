"use client";

import { useSyncExternalStore } from "react";

/**
 * O minuto atual (minutos desde a meia-noite), ou `null` no servidor.
 *
 * Mesmo desenho do `useHoje`: o relógio do servidor divergiria do cliente na
 * hidratação. A diferença é que a hora muda com a tela aberta, então este
 * assina um timer — de 30 s, para a linha do "agora" nunca ficar um minuto
 * inteiro atrasada. O snapshot é um número, então só re-renderiza quando o
 * minuto vira.
 */
const assinar = (avisar) => {
  const timer = setInterval(avisar, 30_000);
  return () => clearInterval(timer);
};

const snapshotCliente = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};
const snapshotServidor = () => null;

export function useAgora() {
  return useSyncExternalStore(assinar, snapshotCliente, snapshotServidor);
}
