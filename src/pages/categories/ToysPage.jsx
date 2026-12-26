import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function ToysPage() {
  return (
    <CategoryPageTemplate
      categoryId="toys"
      title="Toys & Learning"
      subtitle="Fun and learning for every little stage"
      relatedBundleIndex={5}
    />
  );
}
