import type {
  CategoryRecord,
  CategoryUpdate,
  NewCategory,
} from "../out/category-repository.ts";

export abstract class CategoryUseCases {
  abstract create(category: NewCategory): Promise<CategoryRecord>;
  abstract findById(id: number): Promise<CategoryRecord | null>;
  abstract findAll(): Promise<CategoryRecord[]>;
  abstract update(id: number, category: CategoryUpdate): Promise<CategoryRecord>;
  abstract delete(id: number): Promise<void>;
}
