import React from 'react';
import { CategoryPageTemplate } from './CategoryPageTemplate';

export function NurseryPage() {
  return (
    <CategoryPageTemplate
      categoryId="nursery"
      title="Cosy Nursery"
      subtitle="Fitted crib sheets, knitted blankets, night lights and storage baskets"
      relatedBundleIndex={1}
    />
  );
}
