import { jest } from "@jest/globals";
import { AIMessage, HumanMessage, SystemMessage, type BaseMessage } from "@langchain/core/messages";
import { IntentSchema } from "../../../../../../src/infrastructure/langgraph/prompts/identifyIntent.ts";
import type { ModelConfig } from "../../../../../../src/infrastructure/llm-client/config.ts";
import { Message } from "../../../../../../src/modules/agent/domain/entities/message.ts";

const chatOpenAI = jest.fn();
const invoke = jest.fn<(request: { messages: BaseMessage[] }) => Promise<{
    messages: BaseMessage[];
    structuredResponse?: unknown;
}>>();
const createAgent = jest.fn(() => ({ invoke }));
const responseFormat = { type: "structured-format" };
const providerStrategy = jest.fn(() => responseFormat);

jest.unstable_mockModule("@langchain/openai", () => ({ ChatOpenAI: chatOpenAI }));
jest.unstable_mockModule("langchain", () => ({
    createAgent,
    providerStrategy,
    HumanMessage,
    SystemMessage,
}));

const { OpenRouterClient } = await import("../../../../../../src/modules/agent/adapters/out/open-router/open-router-client.ts");

describe("OpenRouterClient", () => {
    const config: ModelConfig = {
        apiKey: "test-api-key",
        httpReferer: "https://example.test",
        xTitle: "Financial assistant",
        provider: { sort: { by: "throughput", partition: "none" } },
        models: ["test/primary-model", "test/fallback-model"],
        temperature: 0.35,
    };
    const systemPrompt = "Classifique a intenção financeira.";
    const textPrompt = {
        systemPrompt,
        message: Message.createUserMessage("123", "ana", [{ fileType: "text", data: "Farmácia 32 reais" }]),
    };
    let client: InstanceType<typeof OpenRouterClient>;

    beforeEach(() => {
        jest.clearAllMocks();
        invoke.mockReset();
        client = new OpenRouterClient(config);
    });

    it("configures the model with OpenRouter's endpoint, attribution and routing options", () => {
        expect(chatOpenAI).toHaveBeenCalledWith({
            apiKey: "test-api-key",
            modelName: "test/primary-model",
            temperature: 0.35,
            configuration: {
                baseURL: "https://openrouter.ai/api/v1",
                defaultHeaders: { "HTTP-Referer": "https://example.test", "X-Title": "Financial assistant" },
            },
            modelKwargs: {
                models: ["test/primary-model", "test/fallback-model"],
                provider: { sort: { by: "throughput", partition: "none" } },
            },
        });
    });

    it("passes a structured schema and returns the last assistant message and structured data", async () => {
        const structuredResponse = { intent: "new_expense" };
        invoke.mockResolvedValueOnce({
            messages: [new AIMessage("Resposta intermediária"), new AIMessage("Despesa identificada.")],
            structuredResponse,
        });

        const result = await client.generateResponse({ ...textPrompt, structuredOutput: IntentSchema });

        expect(providerStrategy).toHaveBeenCalledWith(IntentSchema);
        expect(createAgent).toHaveBeenCalledWith({ model: chatOpenAI.mock.instances[0], tools: [], responseFormat });
        const [{ messages: [system, user] }] = invoke.mock.calls[0];
        expect(system).toBeInstanceOf(SystemMessage);
        expect(system.content).toBe(systemPrompt);
        expect(user).toBeInstanceOf(HumanMessage);
        expect(user.content).toEqual([{ type: "text", text: "Farmácia 32 reais" }]);
        expect(result).toMatchObject({
            success: true,
            structuredOutput: structuredResponse,
            message: {
                user: "assistant",
                role: "assistant",
                content: [{ fileType: "text", data: "Despesa identificada.", mimeType: "text/plain" }],
            },
        });
    });

    it("maps multimodal requests and encodes binary image responses as base64", async () => {
        invoke.mockResolvedValueOnce({
            messages: [new AIMessage({
                contentBlocks: [
                    { type: "text", text: "Aqui está a imagem" },
                    { type: "image", data: Buffer.from([1, 2, 3]), mimeType: "image/jpeg" },
                    { type: "image", data: "BAUG", mimeType: "image/png" },
                    { type: "reasoning", reasoning: "Internal reasoning" },
                ],
            })],
        });
        const message = Message.createUserMessage("123", "ana", [
            { fileType: "text", data: "Nota fiscal" },
            { fileType: "image", data: "AQID", mimeType: "image/jpeg" },
            { fileType: "audio", data: "d2F2", mimeType: "audio/wav" },
            { fileType: "audio", data: "bXAz", mimeType: "audio/mpeg" },
            { data: "ignored" },
        ]);

        const result = await client.generateResponse({ message, systemPrompt });

        expect(createAgent).toHaveBeenCalledWith({ model: chatOpenAI.mock.instances[0], tools: [] });
        expect(providerStrategy).not.toHaveBeenCalled();
        expect(invoke.mock.calls[0][0].messages[1].content).toEqual([
            { type: "text", text: "Nota fiscal" },
            { type: "image_url", image_url: { url: "data:image/jpeg;base64,AQID" } },
            { type: "input_audio", input_audio: { data: "d2F2", format: "wav" } },
            { type: "input_audio", input_audio: { data: "bXAz", format: "mp3" } },
        ]);
        expect(result).toMatchObject({
            success: true,
            structuredOutput: null,
            message: {
                role: "assistant",
                content: [
                    { fileType: "text", data: "Aqui está a imagem", mimeType: "text/plain" },
                    { fileType: "image", data: "AQID", mimeType: "image/jpeg" },
                    { fileType: "image", data: "BAUG", mimeType: "image/png" },
                ],
            },
        });
    });

    it.each([
        { name: "returns no message", respond: async () => ({ messages: [] }) },
        { name: "rejects the request", respond: async () => { throw new Error("agent failed"); } },
    ])("returns an assistant fallback if the agent $name", async ({ respond }) => {
        invoke.mockImplementationOnce(respond);

        await expect(client.generateResponse(textPrompt)).resolves.toMatchObject({
            success: false,
            message: {
                role: "assistant",
                content: [{
                    fileType: "text",
                    data: "Tivemos um problema ao processar, por favor tente novamente.",
                    mimeType: "text/plain",
                }],
            },
        });
    });
});
