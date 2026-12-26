import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function HospitalPage() {
  return (
    <CategoryPageTemplate
      categoryId="hospital"
      title="Hospital Bag Essentials"
      subtitle="Delivery bag organizers, first-day coming home outfits, and mom recovery kits"
      relatedBundleIndex={0}
    />
  );
}
