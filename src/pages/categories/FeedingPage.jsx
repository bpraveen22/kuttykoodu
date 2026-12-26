import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function FeedingPage() {
  return (
    <CategoryPageTemplate
      categoryId="feeding"
      title="Feeding & Nursing"
      subtitle="Feeding bottles, nursing pillows, catch bibs and daily feeding essentials"
      relatedBundleIndex={3}
    />
  );
}
