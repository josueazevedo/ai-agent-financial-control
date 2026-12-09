import { v7 as uuidv7 } from "uuid";
export class ConversationId {
    public readonly value: string;

    constructor(value: string, username: string) {
        this.value = value;
    }

    public static create(value: string, username: string): ConversationId {
        return new ConversationId(value, username);
    }

    public static initialize(username: string): ConversationId {
        const value = uuidv7();
        return new ConversationId(value, username);
    }
}