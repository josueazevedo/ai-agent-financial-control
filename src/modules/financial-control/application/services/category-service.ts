import { CategoryUseCases } from "../in/category-use-cases.ts";
import type {
  CategoryRepository,
  CategoryUpdate,
  NewCategory,
} from "../out/category-repository.ts";

export class CategoryService extends CategoryUseCases {
  private readonly repository: CategoryRepository;

  constructor(repository: CategoryRepository) {
    super();
    this.repository = repository;
  }

  create(category: NewCategory) {
    return this.repository.create(category);
  }

  findById(id: number) {
    return this.repository.findById(id);
  }

  findAll() {
    return this.repository.findAll();
  }

  update(id: number, category: CategoryUpdate) {
    return this.repository.update(id, category);
  }

  delete(id: number) {
    return this.repository.delete(id);
  }
}
