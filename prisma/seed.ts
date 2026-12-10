import { prisma } from "../src/infrastructure/database/prisma-client.ts";

const categories = [
  { id: 1, name: "Alimentação" },
  { id: 2, name: "Transporte" },
  { id: 3, name: "Saúde" },
  { id: 4, name: "Educação" },
  { id: 5, name: "Lazer" },
  { id: 6, name: "Moradia" },
  { id: 7, name: "Cuidado Pessoal" },
  { id: 8, name: "Outros" },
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
