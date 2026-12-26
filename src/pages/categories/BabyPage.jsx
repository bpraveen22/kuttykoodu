import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function BabyPage() {
  return (
    <CategoryPageTemplate
      categoryId="baby"
      title="Baby Clothing"
      subtitle="Bodysuits, sleepsuits, knit rompers, and matching outfits for everyday dressing"
      relatedBundleIndex={2}
    />
  );
}
