import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function NewbornPage() {
  return (
    <CategoryPageTemplate
      categoryId="newborn"
      title="Newborn Essentials"
      subtitle="Ultra-soft cotton swaddles, scratch-free mittens, and first-month essentials"
      relatedBundleIndex={1}
    />
  );
}
