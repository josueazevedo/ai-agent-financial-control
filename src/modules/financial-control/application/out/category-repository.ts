export type CategoryRecord = {
  id: number;
  name: string;
  createdAt: Date;
  updatedAt: Date;
};

export type NewCategory = { name: string };
export type CategoryUpdate = Partial<NewCategory>;

export abstract class CategoryRepository {
  abstract create(category: NewCategory): Promise<CategoryRecord>;
  abstract findById(id: number): Promise<CategoryRecord | null>;
  abstract findAll(): Promise<CategoryRecord[]>;
  abstract update(id: number, category: CategoryUpdate): Promise<CategoryRecord>;
  abstract delete(id: number): Promise<void>;
}
