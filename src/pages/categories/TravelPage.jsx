import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function TravelPage() {
  return (
    <CategoryPageTemplate
      categoryId="travel"
      title="Travel & Outings"
      subtitle="Strollers, diaper bags, baby carriers and portable changing mats"
      relatedBundleIndex={0}
    />
  );
}
