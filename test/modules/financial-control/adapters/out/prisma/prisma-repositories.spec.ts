import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import type { PrismaClient } from "../../../../../../src/generated/prisma/client.ts";
import { PrismaCategoryRepository } from "../../../../../../src/modules/financial-control/adapters/out/prisma/prisma-category-repository.ts";
import { PrismaExpenseRepository } from "../../../../../../src/modules/financial-control/adapters/out/prisma/prisma-expense-repository.ts";
import { PrismaUserRepository } from "../../../../../../src/modules/financial-control/adapters/out/prisma/prisma-user-repository.ts";

describe("Prisma repositories", () => {
    const originalDatabaseUrl = process.env.DATABASE_URL;
    let directory: string | undefined;
    let prisma: PrismaClient | undefined;
    let users: PrismaUserRepository;
    let categories: PrismaCategoryRepository;
    let expenses: PrismaExpenseRepository;

    beforeAll(async () => {
        directory = mkdtempSync(join(tmpdir(), "financial-control-repositories-"));
        const quotedDatabaseUrl = `"${pathToFileURL(join(directory, "repositories.db")).href}"`;
        const env = { ...process.env, DATABASE_URL: quotedDatabaseUrl };
        const prismaCli = join(process.cwd(), "node_modules/prisma/build/index.js");
        execFileSync(process.execPath, [prismaCli, "migrate", "deploy"], { cwd: process.cwd(), env });
        execFileSync(process.execPath, [prismaCli, "db", "seed"], { cwd: process.cwd(), env });
        process.env.DATABASE_URL = quotedDatabaseUrl;
        ({ prisma } = await import("../../../../../../src/infrastructure/database/prisma-client.ts"));
        await prisma.$connect();
        users = new PrismaUserRepository(prisma);
        categories = new PrismaCategoryRepository(prisma);
        expenses = new PrismaExpenseRepository(prisma);
    });

    afterAll(async () => {
        await prisma?.$disconnect();
        if (originalDatabaseUrl === undefined) {
            delete process.env.DATABASE_URL;
        } else {
            process.env.DATABASE_URL = originalDatabaseUrl;
        }
        if (directory) {
            rmSync(directory, { recursive: true, force: true });
        }
    });

    it("creates users, supports shared chat IDs, and updates status", async () => {
        const ana = await users.create({ name: "Ana", username: "ana", chatId: "family-chat" });
        const bruno = await users.create({ name: "Bruno", chatId: "family-chat", status: "INATIVO" });

        expect(ana.status).toBe("ATIVO");
        expect(ana.username).toBe("ana");
        expect(bruno.status).toBe("INATIVO");
        expect(bruno.username).toBeNull();
        expect((await users.findAll()).map(({ id }) => id)).toEqual([ana.id, bruno.id]);
        expect((await users.findByChatId("family-chat")).map(({ name }) => name)).toEqual(["Ana", "Bruno"]);
        await expect(users.findByUsername("ana")).resolves.toMatchObject({ id: ana.id });
        await expect(users.findByUsername("missing-user")).resolves.toBeNull();

        await users.updateStatus(ana.id, "INATIVO");
        await users.updateChatId(ana.id, "ana-chat");
        expect(await users.findById(ana.id)).toMatchObject({ status: "INATIVO", chatId: "ana-chat" });
        expect((await users.findByChatId("family-chat")).map(({ name }) => name)).toEqual(["Bruno"]);
        expect((await users.findByChatId("ana-chat")).map(({ name }) => name)).toEqual(["Ana"]);
    });

    it("lists the seeded categories with the extraction IDs", async () => {
        expect((await categories.findAll()).map(({ id, name }) => [id, name])).toEqual([
            [1, "Alimentação"],
            [2, "Transporte"],
            [3, "Moradia"],
            [4, "Saúde"],
            [5, "Educação"],
            [6, "Lazer e Entretenimento"],
            [7, "Cuidados Pessoais"],
            [8, "Compras"],
            [9, "Contas e Serviços"],
            [10, "Assinaturas"],
            [11, "Impostos e Taxas"],
            [12, "Pets"],
            [13, "Viagens"],
            [14, "Presentes e Doações"],
            [15, "Investimentos"],
            [16, "Outros"],
        ]);
    });

    it("saves several expenses as exact cents with related IDs", async () => {
        const user = await users.create({ name: "Ana", chatId: "expense-chat" });
        const saved = await expenses.createMany(user.id, [
            { categoryId: 1, amount: "25.50", date: "2026-12-10", description: "Almoço", paymentMethod: "DINHEIRO" },
            { categoryId: 2, amount: 0.29, date: "2026-12-10", description: "Passagem", paymentMethod: "VALE_REFEICAO" },
        ]);
        const rows = await prisma!.expense.findMany({ where: { userId: user.id }, orderBy: { id: "asc" } });

        expect(saved).toBe(2);
        expect(rows.map(({ userId, categoryId, amountInCents, date, description, paymentMethod }) => ({
            userId,
            categoryId,
            amountInCents,
            date,
            description,
            paymentMethod,
        }))).toEqual([
            { userId: user.id, categoryId: 1, amountInCents: 2550n, date: "2026-12-10", description: "Almoço", paymentMethod: "DINHEIRO" },
            { userId: user.id, categoryId: 2, amountInCents: 29n, date: "2026-12-10", description: "Passagem", paymentMethod: "VALE_REFEICAO" },
        ]);
    });

    it("rejects expense amounts with sub-cent precision", async () => {
        const user = await users.create({ name: "Bia", chatId: "precision-chat" });

        await expect(expenses.createMany(user.id, [
            { categoryId: 1, amount: "1.001", date: "2026-12-10", description: "Invalid precision", paymentMethod: "DINHEIRO" },
        ])).rejects.toThrow("Expense amount must have at most two decimal places");
        await expect(prisma!.expense.count({ where: { userId: user.id } })).resolves.toBe(0);
    });

    it("rejects amounts outside the SQLite integer range", async () => {
        const user = await users.create({ name: "Bia", chatId: "range-chat" });

        await expect(expenses.createMany(user.id, [
            { categoryId: 1, amount: "92233720368547758.08", date: "2026-12-10", description: "Out of range", paymentMethod: "DINHEIRO" },
        ])).rejects.toThrow("Expense amount is outside the SQLite integer range");
        await expect(prisma!.expense.count({ where: { userId: user.id } })).resolves.toBe(0);
    });

    it("returns zero when there are no expenses to save", async () => {
        const user = await users.create({ name: "Bia", chatId: "empty-expenses-chat" });

        await expect(expenses.createMany(user.id, [])).resolves.toBe(0);
        await expect(prisma!.expense.count({ where: { userId: user.id } })).resolves.toBe(0);
    });

    it("rolls back the whole batch when a category does not exist", async () => {
        const user = await users.create({ name: "Bia", chatId: "rollback-chat" });

        await expect(expenses.createMany(user.id, [
            { categoryId: 1, amount: "10.00", date: "2026-12-10", description: "Café", paymentMethod: "DINHEIRO" },
            { categoryId: 999, amount: "15.00", date: "2026-12-10", description: "Lanche", paymentMethod: "DINHEIRO" },
        ])).rejects.toThrow();
        await expect(prisma!.expense.count({ where: { userId: user.id } })).resolves.toBe(0);
    });
});
