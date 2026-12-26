import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function BathCarePage() {
  return (
    <CategoryPageTemplate
      categoryId="bath-care"
      title="Bath & Skin Care"
      subtitle="Hooded bath towels, infant tubs, organic wash, wipes and gentle massage oil"
      relatedBundleIndex={1}
    />
  );
}
