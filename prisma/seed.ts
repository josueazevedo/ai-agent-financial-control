import { existsSync } from "node:fs";

const sourceClient = new URL("../src/infrastructure/database/prisma-client.ts", import.meta.url);
const builtClient = new URL("../dist/infrastructure/database/prisma-client.js", import.meta.url);
const { prisma } = await import(existsSync(sourceClient) ? sourceClient.href : builtClient.href);

const categories = [
  { id: 1, name: "Alimentação" },
  { id: 2, name: "Transporte" },
  { id: 3, name: "Moradia" },
  { id: 4, name: "Saúde" },
  { id: 5, name: "Educação" },
  { id: 6, name: "Lazer e Entretenimento" },
  { id: 7, name: "Cuidados Pessoais" },
  { id: 8, name: "Compras" },
  { id: 9, name: "Contas e Serviços" },
  { id: 10, name: "Assinaturas" },
  { id: 11, name: "Impostos e Taxas" },
  { id: 12, name: "Pets" },
  { id: 13, name: "Viagens" },
  { id: 14, name: "Presentes e Doações" },
  { id: 15, name: "Investimentos" },
  { id: 16, name: "Outros" },
];

try {
  await prisma.$transaction(
    categories.map((category) =>
      prisma.category.upsert({
        where: { id: category.id },
        update: { name: category.name },
        create: category,
      }),
    ),
  );
} finally {
  await prisma.$disconnect();
}
