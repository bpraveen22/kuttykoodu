import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function GiftSetsPage() {
  return (
    <CategoryPageTemplate
      categoryId="gift-sets"
      title="Gift Sets & Hampers"
      subtitle="Curated baby shower gifts, newborn welcome hampers and keepsake boxes"
      relatedBundleIndex={1}
    />
  );
}
