import { defineConfig } from "vitest/config";

// Os testes rodam num fuso a oeste de Greenwich, como o das usuárias. É o que
// faz as armadilhas 7 e 8 do CLAUDE.md aparecerem: em UTC, ler uma data com o
// getter local ou com o UTC dá o mesmo dia, e o teste passaria sem provar
// nada. Vale para os workers porque eles herdam o ambiente deste processo.
process.env.TZ = "America/Sao_Paulo";

export default defineConfig({
  test: {
    include: ["src/**/*.test.js"],
    environment: "node",
    // Os testes de isolamento falam com um banco de verdade pela rede.
    testTimeout: 30_000,
    hookTimeout: 60_000,
  },
});
