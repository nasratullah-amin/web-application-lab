import { SecurityTest } from '@prisma/client';
import { securityTestRepository } from '../repositories/security-test.repository';
import { WSTG_CATEGORIES, WSTG_CATALOG } from '../wstg';

export class SecurityTestService {
  async listTests(category?: string): Promise<SecurityTest[]> {
    return securityTestRepository.listAll(category);
  }

  async getTest(id: string): Promise<SecurityTest | null> {
    return securityTestRepository.findById(id);
  }

  getCategories() {
    return Object.values(WSTG_CATEGORIES);
  }

  getCatalog() {
    return WSTG_CATALOG;
  }
}

export const securityTestService = new SecurityTestService();
