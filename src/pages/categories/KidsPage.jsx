import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function KidsPage() {
  return (
    <CategoryPageTemplate
      categoryId="kids"
      title="Kids Clothing"
      subtitle="Comfortable cotton co-ords, dungarees, and playwear for active toddlers"
      relatedBundleIndex={4}
    />
  );
}
