export type CategoryRecord = {
  id: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export abstract class CategoryRepository {
  abstract findAll(): Promise<CategoryRecord[]>;
}
